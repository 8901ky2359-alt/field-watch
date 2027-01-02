// お客さんのアンケート。答えるのにコードは要らない。見るには閲覧コード、連絡先は編集コードが必要。
import { HttpError } from './http.js';

// webapp/lib/survey.ts の選択肢と合わせる
const WOODS = ['rings', 'hinoki', 'clt'];
const USES = ['yoga', 'stretch', 'interior', 'gift', 'other', 'shop', 'none'];
const APPEALS = ['rings', 'engrave', 'akita', 'gift', 'none'];
const RIVALS = ['flower', 'food', 'name', 'daily', 'none'];
const WANTS = ['5', '4', '3', '2', '1'];
const PRICES = ['0', '5000', '10000', '15000', '20000', '30000'];
const INTENTS = ['yes', 'depends', 'no'];
const ENGRAVES = ['yes', 'depends', 'no'];
const SOURCES = ['salon', 'sns', 'teacher', 'site'];
const SHOP = /^salon-[\p{L}\p{N}ー]{1,20}$/u; // サロンごとのリンク（例：salon-はな）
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

const list = (v, allowed) => { const u = Array.isArray(v) ? [...new Set(v)] : []; return u.length && u.every((x) => allowed.includes(x)) ? u : bad(); };

/** 今の質問 */
function current(body) {
  if (!WOODS.includes(body.wood) || !RIVALS.includes(body.rival) || !WANTS.includes(body.want)) bad();
  return { wood: body.wood, appeals: list(body.appeals, APPEALS), uses: list(body.uses, USES), rival: body.rival, want: body.want, reason: text(body.reason, 300), word: text(body.word, 12), via: body.via === 'line' ? 'line' : '' };
}

/** 前のページを開いたままの人の答え（値段の印象・刻印・買いたいか） */
function before(body) {
  const uses = list(body.uses, USES);
  if (!WOODS.includes(body.wood) || !PRICES.includes(body.guess ?? body.price) || !INTENTS.includes(body.intent)) bad();
  // guess は「いくらだと思うか」。price は、前のページで聞いていた「いくらまでなら買うか」
  const engrave = body.engrave ?? ''; // 前のページを開いたままの人は送ってこない
  if (engrave !== '' && !ENGRAVES.includes(engrave)) bad();
  const word = text(body.word, 12);
  return { wood: body.wood, uses, ...(body.guess === undefined ? { price: body.price } : { guess: body.guess }), intent: body.intent, engrave, word: engrave === 'yes' || engrave === 'depends' ? word : '', name: '', contact: '' };
}

export async function addAnswer(db, body, ip) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) bad();
  if (body.website) return { ok: true }; // 人には見えない欄。埋めてくるのは自動投稿だけ
  if (!/^[\w-]{16,64}$/.test(body.id ?? '')) bad();
  const data = body.want === undefined ? before(body) : { ...current(body), name: '', contact: '' };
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
    db.prepare('INSERT OR IGNORE INTO portal_survey (id, at, source, data) VALUES (?, ?, ?, ?)').bind(body.id, new Date(now).toISOString(), SOURCES.includes(body.source) || SHOP.test(body.source) ? body.source : '', JSON.stringify(data)),
  ]);
  return { ok: true };
}

/** 送ったあとに「案内を受け取る」を押した先。答えた本人の端末だけが id を知っている */
export async function pickNews(db, id, body) {
  if (body?.via !== 'line' && body?.via !== 'insta') bad();
  await db.prepare("UPDATE portal_survey SET data = json_set(data, '$.via', ?) WHERE id = ?").bind(body.via, id).run();
  return { ok: true };
}

export async function listAnswers(db, withContact) {
  const { results } = await db.prepare('SELECT * FROM portal_survey ORDER BY at DESC, id').all();
  return results.map((r) => {
    const { name, contact, word = '', reason = '', ...rest } = JSON.parse(r.data); // 刻む文字やひとことには、名前が入ることがある
    return { id: r.id, at: r.at, source: r.source, ...rest, hasContact: !!contact, ...(withContact ? { name, contact, word, reason } : {}) };
  });
}

export async function deleteAnswer(db, id) {
  const { meta } = await db.prepare('DELETE FROM portal_survey WHERE id = ?').bind(id).run();
  if (!meta.changes) throw new HttpError(404, 'not_found', 'この回答はもう消えています');
}
