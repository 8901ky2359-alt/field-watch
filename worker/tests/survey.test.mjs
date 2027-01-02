// アンケートの受付と、連絡先が編集コードを持つ人にしか見えないことを確かめる。README.md「テスト」を参照。
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const edit = { 'x-edit-code': process.env.EDIT_CODE || 'local-test-code', 'x-editor': 'test' }, view = { 'x-view-code': process.env.VIEW_CODE || 'local-view-code' };
const api = async (path, method = 'GET', body, headers = {}) => { const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.1.1', ...headers }, body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const answer = (d = {}) => ({ id: crypto.randomUUID(), wood: 'rings', uses: ['yoga'], guess: '10000', intent: 'yes', source: 'salon', notify: true, engrave: 'yes', word: '花子の木', name: '試験 花子', contact: 'a@example.com', ...d });
const fresh = (d = {}) => ({ id: crypto.randomUUID(), wood: 'rings', appeals: ['rings', 'engrave'], uses: ['gift'], rival: 'flower', want: '5', reason: '花子より', word: '花子の木', source: 'salon-はな', notify: true, name: '試験 花子', contact: 'b@example.com', ...d });
const all = async (h = edit) => (await api('/api/survey', 'GET', undefined, h)).body.answers;

test('コードなしで答えられ、送り直しても1件', async () => {
  const a = answer();
  assert.equal((await api('/api/survey', 'POST', a)).status, 201);
  assert.equal((await api('/api/survey', 'POST', a)).status, 201);
  const got = (await all()).filter((x) => x.id === a.id);
  assert.equal(got.length, 1);
  assert.equal(got[0].contact, 'a@example.com'); assert.equal(got[0].source, 'salon'); assert.equal(got[0].word, '花子の木');
});

test('コードなしでは見られず、閲覧コードでは連絡先が出ない', async () => {
  assert.equal((await api('/api/survey')).status, 401);
  const text = JSON.stringify(await all(view));
  assert.ok(text.includes('"hasContact":true')); assert.ok(!text.includes('a@example.com') && !text.includes('花子'));
  const history = await api('/api/history', 'GET', undefined, edit), state = await api('/api/state', 'GET', undefined, edit);
  assert.ok(!JSON.stringify([history, state]).includes('a@example.com'));
});

test('刻印の答えがなくても受け付け、要らない人の文字は残さない', async () => {
  const a = answer({ engrave: undefined, word: undefined }), b = answer({ engrave: 'no' });
  assert.equal((await api('/api/survey', 'POST', a)).status, 201); await api('/api/survey', 'POST', b);
  const list = await all();
  assert.equal(list.find((x) => x.id === a.id).engrave, ''); assert.equal(list.find((x) => x.id === b.id).word, '');
});

test('前のページを開いたままの人の答えも、別の意味として受け付ける', async () => {
  const a = answer({ guess: undefined, price: '5000' }); assert.equal((await api('/api/survey', 'POST', a)).status, 201);
  const got = (await all()).find((x) => x.id === a.id); assert.equal(got.price, '5000'); assert.equal(got.guess, undefined);
});

test('案内を希望しない人の連絡先は残さない', async () => {
  const a = answer({ notify: false, source: 'unknown' });
  await api('/api/survey', 'POST', a);
  const got = (await all()).find((x) => x.id === a.id);
  assert.deepEqual([got.contact, got.name, got.hasContact, got.source], ['', '', false, '']);
});

test('不正な答えと自動投稿を残さない', async () => {
  const before = (await all()).length;
  for (const d of [{ wood: 'oak' }, { uses: [] }, { uses: ['x'] }, { guess: 10000 }, { guess: undefined }, { intent: '' }, { engrave: 'x' }, { word: 'x'.repeat(13) }, { id: 'short' }, { contact: '' }, { contact: 'x'.repeat(101) }, { name: 5 }]) assert.equal((await api('/api/survey', 'POST', answer(d))).status, 422, JSON.stringify(d));
  for (const b of [null, [], 'x']) assert.ok((await api('/api/survey', 'POST', b)).status >= 400);
  assert.equal((await api('/api/survey', 'POST', answer({ name: 'x'.repeat(5000) }))).status, 413);
  await api('/api/survey', 'POST', answer({ website: 'http://spam' }));
  assert.equal((await all()).length, before);
});

test('消せるのは編集コードを持つ人だけで、連絡先ごと消える', async () => {
  const a = answer(); await api('/api/survey', 'POST', a);
  assert.equal((await api(`/api/survey/${a.id}`, 'DELETE', undefined, view)).status, 401);
  assert.equal((await api(`/api/survey/${a.id}`, 'DELETE', undefined, edit)).status, 200);
  assert.equal((await api(`/api/survey/${a.id}`, 'DELETE', undefined, edit)).status, 404);
  assert.ok(!(await all()).some((x) => x.id === a.id));
});

test('同じ接続から続きすぎたら止める', async () => {
  const codes = []; for (let i = 0; i < 25; i++) codes.push((await api('/api/survey', 'POST', answer(), { 'cf-connecting-ip': '10.0.1.2' })).status);
  assert.ok(codes.includes(429)); assert.equal(codes.filter((c) => c === 201).length, 20);
  assert.equal((await api('/api/state', 'GET', undefined, { ...view, 'cf-connecting-ip': '10.0.1.2' })).status, 200);
});

test('7つの質問の答えを受け付け、ひとことと連絡先は編集コードの人だけが見られる', async () => {
  const ip = { 'cf-connecting-ip': '10.0.1.3' }, a = fresh(), b = fresh({ notify: false, contact: undefined, via: 'line', reason: undefined });
  for (const x of [a, b]) assert.equal((await api('/api/survey', 'POST', x, ip)).status, 201);
  const mine = (await all()).find((x) => x.id === a.id), seen = (await all(view)).find((x) => x.id === a.id), line = (await all()).find((x) => x.id === b.id);
  assert.deepEqual([mine.want, mine.rival, mine.appeals, mine.reason, mine.contact, mine.source], ['5', 'flower', ['rings', 'engrave'], '花子より', 'b@example.com', 'salon-はな']);
  assert.ok(seen.hasContact && !JSON.stringify(seen).includes('花子'));
  assert.deepEqual([line.via, line.hasContact], ['line', false]);
});

test('7つの質問の不正な答えを残さない', async () => {
  const ip = { 'cf-connecting-ip': '10.0.1.4' };
  for (const d of [{ want: '6' }, { want: 5 }, { rival: 'x' }, { appeals: [] }, { appeals: ['x'] }, { uses: ['x'] }, { reason: 'x'.repeat(301) }, { reason: {} }, { contact: '' }]) assert.equal((await api('/api/survey', 'POST', fresh(d), ip)).status, 422, JSON.stringify(d));
  for (const source of ['salon-<b>', 'salon-', 'salon-' + 'あ'.repeat(21), ['salon']]) { const a = fresh({ source }); await api('/api/survey', 'POST', a, ip); assert.equal((await all()).find((x) => x.id === a.id).source, ''); }
});

test('送ったあとに押した案内の受け取り先だけを、あとから足せる', async () => {
  const ip = { 'cf-connecting-ip': '10.0.1.5' }, a = fresh({ notify: false, contact: undefined });
  await api('/api/survey', 'POST', a, ip);
  assert.equal((await api(`/api/survey/${a.id}/news`, 'POST', { via: 'insta', want: '1', contact: 'x@example.com' }, ip)).status, 200);
  const got = (await all()).find((x) => x.id === a.id); assert.deepEqual([got.via, got.want, got.contact, got.reason], ['insta', '5', '', '花子より']);
  for (const b of [{ via: 'x' }, {}, null]) assert.equal((await api(`/api/survey/${a.id}/news`, 'POST', b, ip)).status >= 400, true);
  const n = (await all()).length; await api(`/api/survey/${crypto.randomUUID()}/news`, 'POST', { via: 'line' }, ip); assert.equal((await all()).length, n);
});

test('入口の同じ欄に編集用のパスワードを入れた人は、編集できる人と分かる', async () => {
  const state = async (headers) => (await (await fetch(`${BASE}/api/state`, { headers })).json()).canEdit;
  assert.equal(await state(view), false);
  assert.equal(await state({ 'x-view-code': edit['x-edit-code'] }), true);
});
