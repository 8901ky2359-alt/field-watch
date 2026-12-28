// 偽のStripeを 8799 番で動かし、支払い画面を作る処理を確かめる。README.md「テスト」を参照。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const h = { 'content-type': 'application/json', 'x-edit-code': process.env.EDIT_CODE || 'local-test-code', 'x-editor': 'test', 'cf-connecting-ip': '10.0.0.9' };
const api = async (path, method = 'GET', body, headers = h) => { const r = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const seen = [];
let fail = 0;
const fake = http.createServer(async (q, r) => {
  let text = ''; for await (const c of q) text += c;
  seen.push({ method: q.method, url: q.url, auth: q.headers.authorization, key: q.headers['idempotency-key'], form: Object.fromEntries(new URLSearchParams(text)) });
  r.setHeader('content-type', 'application/json');
  if (fail) { r.statusCode = fail; return r.end('{"error":{"type":"x","message":"secret detail"}}'); }
  r.end(q.method === 'POST' ? '{"id":"cs_test_abc12345","url":"https://checkout.stripe.com/c/pay/cs_test_abc12345"}'
    : JSON.stringify({ payment_status: q.url.includes('unpaid') ? 'unpaid' : 'paid', amount_total: 24000, customer_details: { name: '秘密 太郎' } }));
});
const product = async (d = {}) => (await api('/api/items', 'POST', { kind: 'product', data: { name: '年輪ブロック', currency: 'JPY', price: 12000, status: '試作中', ...d } })).body.item;
const order = (p, d = {}) => ({ productId: p.id, quantity: 2, price: p.data.price, attempt: 'attempt-0001', ...d });

test.before(() => new Promise((ok) => fake.listen(8799, ok)));
test.after(() => fake.close());

test('データベースの金額で支払い画面を作る', async () => {
  assert.equal((await api('/api/checkout')).body.mode, 'test');
  const p = await product();
  const r = await api('/api/checkout', 'POST', order(p));
  assert.deepEqual([r.status, r.body.url], [200, 'https://checkout.stripe.com/c/pay/cs_test_abc12345']);
  const { form, auth, key, url } = seen.at(-1);
  assert.deepEqual([url, auth, key], ['/v1/checkout/sessions', 'Bearer sk_test_local', 'attempt-0001']);
  assert.equal(form['line_items[0][price_data][unit_amount]'], '12000');
  assert.equal(form['line_items[0][price_data][currency]'], 'jpy');
  assert.equal(form['line_items[0][quantity]'], '2');
  assert.equal(form['shipping_address_collection[allowed_countries][0]'], 'JP');
  assert.equal(form.success_url, `${BASE}/thanks/?id={CHECKOUT_SESSION_ID}`);
});

test('買えない注文は、Stripeに送らずに断る', async () => {
  const p = await product(), n = seen.length;
  assert.equal((await api('/api/checkout', 'POST', order(p), { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.8' })).status, 401);
  assert.equal((await api('/api/checkout', 'POST', order(p, { price: 1 }))).body.error, 'price_changed');
  for (const quantity of [0, -1, 1.5, 6, '2', null]) assert.equal((await api('/api/checkout', 'POST', order(p, { quantity }))).status, 422);
  assert.equal((await api('/api/checkout', 'POST', order(p, { attempt: 'x' }))).status, 422);
  assert.equal((await api('/api/checkout', 'POST', order(p, { productId: 'none' }))).status, 404);
  for (const d of [{ price: null }, { currency: 'USD' }, { price: 99.5 }, { price: 10 }]) { const x = await product(d); assert.equal((await api('/api/checkout', 'POST', order(x))).status, 422); }
  const stopped = await product({ status: '停止' });
  assert.equal((await api('/api/checkout', 'POST', order(stopped))).status, 404);
  assert.equal(seen.length, n);
});

test('結果は支払い済みかと金額だけを返す', async () => {
  assert.deepEqual((await api('/api/checkout?id=cs_test_abc12345')).body, { paid: true, amount: 24000 });
  assert.equal((await api('/api/checkout?id=cs_test_unpaid123')).body.paid, false);
  for (const id of ['', 'cs_live_abc12345', '../customers', 'cs_test_a/../../x']) assert.equal((await api(`/api/checkout?id=${encodeURIComponent(id)}`)).status, 422);
  fail = 401; const p = await product(); const r = await api('/api/checkout', 'POST', order(p)); fail = 0;
  assert.equal(r.status, 502);
  assert.ok(!JSON.stringify(r.body).includes('secret'));
});

test('本番用のキーでは動かない', async () => {
  const { payMode, createCheckout } = await import('../lib/pay.js');
  assert.deepEqual(['', 'sk_test_a1', 'rk_test_a1', 'sk_live_a1', 'pk_test_a1'].map((k) => payMode({ STRIPE_SECRET_KEY: k })), ['off', 'test', 'test', 'live', 'live']);
  await assert.rejects(createCheckout({ STRIPE_SECRET_KEY: 'sk_live_a1' }, '', {}), { code: 'pay_live_blocked' });
  await assert.rejects(createCheckout({}, '', {}), { code: 'pay_not_configured' });
});
