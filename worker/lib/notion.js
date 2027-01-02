// アンケートの答えを Notion の表へ写す。元の答えは必ず D1 に残すので、Notion が止まっていても失われない。
// NOTION_TOKEN（シークレット）が無い間は、何もしない。
import { HttpError } from './http.js';

// 名前は Notion の表の選択肢と合わせる
const WOOD = { rings: '秋田杉の年輪', hinoki: '檜', clt: 'CLT（重ねた板）' };
const APPEAL = { rings: '年輪の模様', engrave: '言葉を刻める', akita: '秋田の木', gift: '贈り物にできる', none: '特にない' };
const USE = { yoga: 'ヨガ', interior: '部屋に飾る', gift: '大切な人に贈る', shop: 'お店やサロンに置く', none: '思いつかない', stretch: 'ストレッチ', other: 'その他' };
const RIVAL = { flower: '花', food: 'お酒や食べ物', name: '名入れのペンやグラス', daily: 'タオルなどの日用品', none: '思いつかない' };
const WANT = { 5: '絶対欲しい', 4: 'たぶん欲しい', 3: 'どちらともいえない', 2: 'たぶんいらない', 1: 'いらない' };
const VIA = { line: 'LINE', insta: 'Instagram' };
const SOURCE = { salon: 'サロン', sns: 'SNS', teacher: 'ヨガの先生', site: '販売ページ' };
const STUCK_MS = 5 * 60 * 1000;
const BATCH = 15; // 1回の処理で外へつなげる回数に上限があるため

const on = (env) => !!(env.NOTION_TOKEN && env.NOTION_SURVEY);
const pick = (v) => ({ select: v ? { name: v } : null });
const picks = (list, names) => ({ multi_select: (list ?? []).map((k) => names[k]).filter(Boolean).map((name) => ({ name })) });
const text = (s) => (s ? [{ text: { content: String(s).slice(0, 1900) } }] : []);

async function notion(env, method, path, body) {
  // 差し替えはローカルの自動テスト用だけ
  const base = /^http:\/\/localhost:\d+$/.test(env.NOTION_API || '') ? env.NOTION_API : 'https://api.notion.com';
  const res = await fetch(`${base}/v1/${path}`, {
    method, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${env.NOTION_TOKEN.trim()}`, 'notion-version': '2025-09-03', 'content-type': 'application/json' },
  });
  const out = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(`notion ${res.status} ${out?.code ?? ''}`), { status: res.status });
  return out;
}

const properties = (row, d) => ({
  刻みたい言葉: { title: text(d.word || '（なし）') },
  届いた日時: { date: { start: row.at } },
  欲しい気持ち: pick(WANT[d.want]), 好きな木: pick(WOOD[d.wood]), 迷うもの: pick(RIVAL[d.rival]), 案内: pick(VIA[d.via]),
  惹かれたところ: picks(d.appeals, APPEAL), 使い道: picks(d.uses, USE),
  '理由・ひとこと': { rich_text: text(d.reason) },
  どこから: { rich_text: text(row.source.startsWith('salon-') ? `サロン「${row.source.slice(6)}」` : SOURCE[row.source]) },
  番号: { rich_text: text(row.id) },
});

/** まだ送っていない答えと、あとから「案内」を押した人の分を送る。失敗した分は、次に呼ばれたときに送り直す */
export async function syncNotion(env) {
  if (!on(env)) return;
  const db = env.DB, old = Date.now() - STUCK_MS;
  const { results } = await db.prepare(`SELECT s.*, n.page FROM portal_survey s LEFT JOIN portal_notion n ON n.id = s.id
    WHERE n.id IS NULL OR (n.page = '' AND n.at < ?) OR (n.page <> '' AND n.via <> COALESCE(json_extract(s.data, '$.via'), '')) ORDER BY s.at LIMIT ${BATCH}`).bind(old).all();
  for (const row of results) {
    const d = JSON.parse(row.data), via = d.via ?? '';
    try {
      if (row.page) await notion(env, 'PATCH', `pages/${row.page}`, { properties: { 案内: pick(VIA[via]) } });
      else {
        // 同時に呼ばれても二重に作らないよう、先に印をつけられた方だけが送る
        const { meta } = await db.prepare("INSERT INTO portal_notion (id, at) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at WHERE page = '' AND at < ?").bind(row.id, Date.now(), old).run();
        if (!meta.changes) continue;
        row.page = (await notion(env, 'POST', 'pages', { parent: { type: 'data_source_id', data_source_id: env.NOTION_SURVEY }, properties: properties(row, d) })).id;
      }
      await db.prepare('UPDATE portal_notion SET page = ?, via = ? WHERE id = ?').bind(row.page, via, row.id).run();
    } catch (e) {
      console.error(e.message);
      await db.prepare("DELETE FROM portal_notion WHERE id = ? AND page = ''").bind(row.id).run();
      if (e.status !== 404 && e.status !== 400) return; // 鍵の間違いや混雑なら、残りも同じ結果になる
    }
  }
}

/** サイトで答えを消すときは、Notion に写した分も消す */
export async function trashNotion(env, id) {
  const row = on(env) && await env.DB.prepare('SELECT page FROM portal_notion WHERE id = ?').bind(id).first();
  if (row?.page) await notion(env, 'PATCH', `pages/${row.page}`, { in_trash: true }).catch((e) => {
    if (e.status === 404) return; // Notion で先に消されている
    console.error(e.message);
    throw new HttpError(502, 'notion_failed', 'Notionの答えを消せませんでした。少し待ってからやり直してください');
  });
  await env.DB.prepare('DELETE FROM portal_notion WHERE id = ?').bind(id).run();
}
