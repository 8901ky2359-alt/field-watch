// お客さんのアンケート。答えるのにコードは要らない。見るには閲覧コード、連絡先は編集コードが必要。
import { HttpError } from './http.js';

// webapp/lib/survey.ts の選択肢と合わせる
const WOODS = ['rings', 'hinoki', 'clt'];
const USES = ['yoga', 'stretch', 'interior', 'gift', 'other'];
const PRICES = ['0', '5000', '10000', '15000', '20000', '30000'];
const INTENTS = ['yes', 'depends', 'no'];
const ENGRAVES = ['yes', 'depends', 'no'];
const SOURCES = ['salon', 'sns', 'teacher'];
const WINDOW_MS = 10 * 60 * 1000;
const PER_CONNECTION = 20; // サロンのWi-Fiなど、同じ接続から続けて答えることがある
const MAX_TOTAL = 5000;

const bad = () => { throw new HttpError(422, 'invalid', '答えを確認して、もう一度送ってください'); };
const text = (v, max) => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') bad();
  const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return s.length > max ? bad() : s;
};

export async function addAnswer(db, body, ip) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) bad();
  if (body.website) return { ok: true }; // 人には見えない欄。埋めてくるのは自動投稿だけ
  if (!/^[\w-]{16,64}$/.test(body.id ?? '')) bad();
  const uses = Array.isArray(body.uses) ? [...new Set(body.uses)] : [];
  if (!WOODS.includes(body.wood) || !PRICES.includes(body.guess ?? body.price) || !INTENTS.includes(body.intent) || !uses.length || !uses.every((u) => USES.includes(u))) bad();
  // guess は「いくらだと思うか」。price は、前のページで聞いていた「いくらまでなら買うか」
  const engrave = body.engrave ?? ''; // 前のページを開いたままの人は送ってこない
  if (engrave !== '' && !ENGRAVES.includes(engrave)) bad();
  const word = text(body.word, 12);
  const data = { wood: body.wood, uses, ...(body.guess === undefined ? { price: body.price } : { guess: body.guess }), intent: body.intent, engrave, word: engrave === 'yes' || engrave === 'depends' ? word : '', name: '', contact: '' };
  if (body.notify === true) {
    data.name = text(body.name, 50); data.contact = text(body.contact, 100);
    if (data.contact.length < 3) throw new HttpError(422, 'contact_required', 'ご案内を受け取る連絡先を入れてください');
  }

  // 接続元はそのまま残さず、10分で消える数字にして回数だけ数える
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|survey`)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const now = Date.now();
  if (await db.prepare('SELECT 1 FROM portal_survey WHERE id = ?').bind(body.id).first()) return { ok: true };
  const recent = await db.prepare('SELECT COUNT(*) AS n FROM portal_auth_failures WHERE ip_hash = ? AND at > ?').bind(hash, now - WINDOW_MS).first();
  if (recent.n >= PER_CONNECTION) throw new HttpError(429, 'busy', '続けてたくさん届いたため、10分ほど待ってから送ってください');
  const total = await db.prepare('SELECT COUNT(*) AS n FROM portal_survey').first();
  if (total.n >= MAX_TOTAL) throw new HttpError(503, 'closed', 'たくさんの回答をいただいたため、受付を止めています');
  await db.batch([
    db.prepare('DELETE FROM portal_auth_failures WHERE at < ?').bind(now - WINDOW_MS),
    db.prepare('INSERT INTO portal_auth_failures (ip_hash, at) VALUES (?, ?)').bind(hash, now),
    db.prepare('INSERT OR IGNORE INTO portal_survey (id, at, source, data) VALUES (?, ?, ?, ?)').bind(body.id, new Date(now).toISOString(), SOURCES.includes(body.source) ? body.source : '', JSON.stringify(data)),
  ]);
  return { ok: true };
}

export async function listAnswers(db, withContact) {
  const { results } = await db.prepare('SELECT * FROM portal_survey ORDER BY at DESC, id').all();
  return results.map((r) => {
    const { name, contact, word = '', ...rest } = JSON.parse(r.data); // 刻む文字は、本人の名前のことが多い
    return { id: r.id, at: r.at, source: r.source, ...rest, hasContact: !!contact, ...(withContact ? { name, contact, word } : {}) };
  });
}

export async function deleteAnswer(db, id) {
  const { meta } = await db.prepare('DELETE FROM portal_survey WHERE id = ?').bind(id).run();
  if (!meta.changes) throw new HttpError(404, 'not_found', 'この回答はもう消えています');
}
