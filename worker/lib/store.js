import schema from '../../schema.sql';
import { HttpError } from './http.js';
import { diff, titleOf, validate } from './kinds.js';

let ready = null;
export function ensureSchema(db) {
  if (!ready) {
    const statements = schema.replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
    ready = db.batch(statements.map((s) => db.prepare(s))).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

const toItem = (r) => ({
  id: r.id, kind: r.kind, data: JSON.parse(r.data), version: r.version,
  createdAt: r.created_at, updatedAt: r.updated_at, updatedBy: r.updated_by,
});

function checked(kind, input) {
  const { data, errors } = validate(kind, input);
  if (errors) throw new HttpError(422, 'invalid', '入力内容を確認してください', { fields: errors });
  return data;
}

// 直前の文が1行変更したときだけ履歴を残す（同じバッチ＝同じトランザクション内）
const HISTORY = `INSERT INTO portal_history (item_id, kind, action, title, changes, by, at)
  SELECT ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1`;

export async function listItems(db) {
  const { results } = await db.prepare('SELECT * FROM portal_items WHERE deleted = 0 ORDER BY created_at, id').all();
  return results.map(toItem);
}

async function getItem(db, id) {
  const row = await db.prepare('SELECT * FROM portal_items WHERE id = ? AND deleted = 0').bind(id).first();
  if (!row) throw new HttpError(404, 'not_found', 'このデータは削除されたか、見つかりません');
  return toItem(row);
}

export async function createItem(db, kind, input, by) {
  const data = checked(kind, input);
  const id = `${kind}-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await db.batch([
    db.prepare('INSERT INTO portal_items (id, kind, data, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)').bind(id, kind, JSON.stringify(data), now, now, by),
    db.prepare(HISTORY).bind(id, kind, 'create', titleOf(data), '[]', by, now),
  ]);
  return getItem(db, id);
}

async function write(db, item, version, by, action, data) {
  if (!Number.isInteger(version)) throw new HttpError(400, 'version_required', '更新元の版番号がありません');
  const now = new Date().toISOString();
  const changes = action === 'delete' ? Object.entries(data).map(([field, from]) => ({ field, from, to: null })) : diff(item.data, data);
  if (action === 'update' && !changes.length && version === item.version) return;
  const [res] = await db.batch([
    db.prepare('UPDATE portal_items SET data = ?, deleted = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE id = ? AND version = ? AND deleted = 0')
      .bind(JSON.stringify(data), action === 'delete' ? 1 : 0, now, by, item.id, version),
    db.prepare(HISTORY).bind(item.id, item.kind, action, titleOf(data), JSON.stringify(changes), by, now),
  ]);
  if (res.meta.changes !== 1) throw new HttpError(409, 'conflict', 'ほかの人が先に更新しました。最新の内容を確認してください');
}

export async function updateItem(db, id, input, version, by) {
  const item = await getItem(db, id);
  await write(db, item, version, by, 'update', checked(item.kind, input));
  return getItem(db, id);
}

export async function deleteItem(db, id, version, by) {
  const item = await getItem(db, id);
  await write(db, item, version, by, 'delete', item.data);
}

export async function listHistory(db, itemId, before) {
  const { results } = await db.prepare(
    `SELECT * FROM portal_history WHERE (?1 = '' OR item_id = ?1) AND id < ?2 ORDER BY id DESC LIMIT 50`
  ).bind(itemId || '', before || Number.MAX_SAFE_INTEGER).all();
  return results.map((r) => ({ id: r.id, itemId: r.item_id, kind: r.kind, action: r.action, title: r.title, changes: JSON.parse(r.changes), by: r.by, at: r.at }));
}

/** 初期データの読み込み。既にある id（削除済みを含む）は上書きしないので、何度実行しても安全。 */
export async function importItems(db, items, by) {
  if (!Array.isArray(items) || !items.length || items.length > 1000) throw new HttpError(400, 'bad_import', 'BLOCKYのデータファイルではないようです');
  const seen = new Set();
  const rows = items.map((it, i) => {
    if (!it || typeof it.id !== 'string' || !/^[\w-]{1,80}$/.test(it.id) || seen.has(it.id)) throw new HttpError(422, 'invalid', `${i + 1}件目のIDが正しくありません`);
    seen.add(it.id);
    const { data, errors } = validate(it.kind, it.data);
    if (errors) throw new HttpError(422, 'invalid', `${i + 1}件目（${it.id}）に誤りがあります: ${Object.entries(errors).map((e) => e.join(' ')).join('、')}`);
    return { id: it.id, kind: it.kind, data };
  });
  const now = new Date().toISOString();
  const res = await db.prepare(
    `INSERT OR IGNORE INTO portal_items (id, kind, data, created_at, updated_at, updated_by)
     SELECT json_extract(value, '$.id'), json_extract(value, '$.kind'), json_extract(value, '$.data'), ?2, ?2, ?3 FROM json_each(?1)`
  ).bind(JSON.stringify(rows), now, by).run();
  const added = res.meta.changes;
  if (added) {
    await db.prepare('INSERT INTO portal_history (item_id, kind, action, title, by, at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind('import', 'import', 'import', `データを読み込み（${added}件）`, by, now).run();
  }
  return { added, skipped: rows.length - added };
}
