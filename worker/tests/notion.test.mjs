// 偽のNotionを 8796 番で動かし、アンケートの答えが写ることを確かめる。README.md「テスト」を参照。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const staff = { 'x-edit-code': process.env.EDIT_CODE || 'local-test-code', 'x-editor': 'test' };
const seen = []; let fail = 0;
const fake = http.createServer(async (q, r) => {
  let t = ''; for await (const c of q) t += c;
  const body = JSON.parse(t); seen.push({ method: q.method, url: q.url, auth: q.headers.authorization, body });
  r.setHeader('content-type', 'application/json');
  if (fail) { r.statusCode = fail; return r.end('{"code":"x"}'); }
  r.end(JSON.stringify({ id: q.method === 'POST' ? `page-${body.properties.番号.rich_text[0].text.content}` : 'x' }));
});
test.before(() => new Promise((ok) => fake.listen(8796, ok)));
test.after(() => fake.close());
let n = 0;
const send = async (d = {}) => {
  const id = crypto.randomUUID();
  const r = await fetch(`${BASE}/api/survey`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `10.7.0.${++n}` }, body: JSON.stringify({ id, wood: 'rings', appeals: ['engrave'], uses: ['yoga', 'gift'], rival: 'flower', want: '5', word: 'おかえり', reason: '母に', source: 'salon-はな', ...d }) });
  assert.equal(r.status, 201); return id;
};
const mine = (id) => seen.filter((s) => s.url.includes(id) || s.body.properties?.番号?.rich_text[0].text.content === id);
const until = async (f) => { for (let i = 0; i < 60; i++) { if (f()) return; await new Promise((ok) => setTimeout(ok, 50)); } assert.fail('届かない'); };

test('答えが届き、案内を押すと追記され、消すとNotionからも消える', async () => {
  const id = await send();
  await until(() => mine(id).length === 1);
  const { method, url, auth, body } = mine(id)[0], p = body.properties;
  assert.deepEqual([method, url, auth, body.parent.type], ['POST', '/v1/pages', 'Bearer ntn_local', 'data_source_id']);
  assert.deepEqual([p.刻みたい言葉.title[0].text.content, p.欲しい気持ち.select.name, p.使い道.multi_select.map((x) => x.name), p.案内.select], ['おかえり', '絶対欲しい', ['ヨガ', '大切な人に贈る'], null]);
  assert.equal(p.どこから.rich_text[0].text.content, 'サロン「はな」');
  await new Promise((ok) => setTimeout(ok, 200));
  await fetch(`${BASE}/api/survey/${id}/news`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"via":"line"}' });
  await until(() => mine(id).length === 2);
  assert.deepEqual([mine(id)[1].method, mine(id)[1].body.properties.案内.select.name], ['PATCH', 'LINE']);
  await new Promise((ok) => setTimeout(ok, 200));
  fail = 500;
  assert.equal((await fetch(`${BASE}/api/survey/${id}`, { method: 'DELETE', headers: staff })).status, 502);
  fail = 0;
  assert.equal((await fetch(`${BASE}/api/survey/${id}`, { method: 'DELETE', headers: staff })).status, 200);
  assert.equal(mine(id).at(-1).body.in_trash, true);
});

test('Notionが止まっていても答えは受け取り、次の機会に1回だけ送る', async () => {
  fail = 503;
  const a = await send();
  await until(() => mine(a).length === 1);
  await new Promise((ok) => setTimeout(ok, 200));
  fail = 0; const tries = seen.length;
  const b = await Promise.all([send(), send(), send()]);
  await until(() => b.every((x) => mine(x).length) && mine(a).length === 2);
  await new Promise((ok) => setTimeout(ok, 400));
  for (const x of b) assert.equal(mine(x).length, 1);
  assert.equal(seen.length, tries + 4);
});
