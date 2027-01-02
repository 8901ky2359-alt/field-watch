import { HttpError } from './http.js';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 10;
const MIN_CODE_LENGTH = 8;

async function sha(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}
async function same(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
function header(request, name) {
  try { return decodeURIComponent(request.headers.get(name) || ''); } catch { return ''; }
}

export const editConfigured = (env) => String(env.EDIT_CODE || '').length >= MIN_CODE_LENGTH;

/** 閲覧の確認を通ったあとで、編集用のパスワードを持つ人かどうかを見分ける。入口の画面では、どちらのパスワードも同じ欄から届く */
export const hasEditCode = async (request, env) => editConfigured(env) && same(header(request, 'x-edit-code') || header(request, 'x-view-code'), env.EDIT_CODE);

/** codes のどれかに一致すれば通す。総当たり対策として失敗回数を接続元ごとに制限する。 */
async function check(request, env, given, codes) {
  if (!given) throw new HttpError(401, 'code_required', 'パスワードを入力してください');
  const ip = [...await sha(`${request.headers.get('cf-connecting-ip') || 'local'}|blocky`)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const now = Date.now();
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM portal_auth_failures WHERE ip_hash = ? AND at > ?').bind(ip, now - WINDOW_MS).first();
  if (row.n >= MAX_FAILURES) throw new HttpError(429, 'locked', '間違いが続いたため、10分ほど待ってから試してください');
  for (const code of codes) if (code && await same(given, code)) return;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM portal_auth_failures WHERE at < ?').bind(now - WINDOW_MS),
    env.DB.prepare('INSERT INTO portal_auth_failures (ip_hash, at) VALUES (?, ?)').bind(ip, now),
  ]);
  throw new HttpError(401, 'bad_code', 'パスワードが違います');
}

export async function requireEditor(request, env) {
  if (!editConfigured(env)) throw new HttpError(503, 'edit_not_configured', `編集用のパスワード（EDIT_CODE、${MIN_CODE_LENGTH}文字以上）がサーバーに設定されていません`);
  await check(request, env, header(request, 'x-edit-code'), [env.EDIT_CODE]);
  const name = header(request, 'x-editor').trim().slice(0, 50);
  if (!name) throw new HttpError(400, 'name_required', '編集者の名前を入力してください');
  return name;
}

/** 閲覧にもコードを求める。設定漏れの環境（プレビュー等）で中身が見えないよう、未設定なら閉じる。 */
export async function requireViewer(request, env) {
  if (String(env.VIEW_CODE || '').length < MIN_CODE_LENGTH) throw new HttpError(503, 'view_not_configured', `閲覧用のパスワード（VIEW_CODE、${MIN_CODE_LENGTH}文字以上）がサーバーに設定されていないため、表示できません`);
  const edit = header(request, 'x-edit-code');
  await check(request, env, edit || header(request, 'x-view-code'), [env.VIEW_CODE, editConfigured(env) ? env.EDIT_CODE : '']);
}
