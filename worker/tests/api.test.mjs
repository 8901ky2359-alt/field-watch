// 使い方: README.md「テスト」を参照。空のローカルDBで起動したサーバーに対して実行する。
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const CODE = process.env.EDIT_CODE || 'local-test-code';
const h = (code = CODE, name = 'テスト') => ({ 'content-type': 'application/json', 'x-edit-code': encodeURIComponent(code), 'x-editor': encodeURIComponent(name), 'cf-connecting-ip': '10.0.0.1' });
const api = async (path, method = 'GET', body, headers = h()) => {
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const VIEW = process.env.VIEW_CODE || 'local-view-code';
const task = (d = {}) => ({ kind: 'task', data: { title: '確認', status: '未着手', priority: '高', due: '2027-01-10', ...d } });

test('コードなしでは編集できない', async () => {
  assert.equal((await api('/api/items', 'POST', task(), {})).status, 401);
  assert.equal((await api('/api/auth', 'POST')).status, 200);
  assert.equal((await api('/api/auth', 'POST', undefined, h(CODE, ''))).body.error, 'name_required');
});

test('閲覧にもコードが必要', async () => {
  for (const path of ['/api/state', '/api/history']) {
    assert.equal((await api(path, 'GET', undefined, {})).status, 401);
    assert.equal((await api(path, 'GET', undefined, { 'x-view-code': VIEW })).status, 200);
  }
});

test('追加・更新・競合・履歴・削除', async () => {
  const { status, body: { item } } = await api('/api/items', 'POST', task());
  assert.equal(status, 201);
  const up = await api(`/api/items/${item.id}`, 'PUT', { data: { ...item.data, status: '完了' }, version: 1 });
  assert.equal(up.body.item.version, 2);
  assert.equal(up.body.item.updatedBy, 'テスト');
  assert.equal((await api(`/api/items/${item.id}`, 'PUT', { data: { ...item.data, title: '古い画面から' }, version: 1 })).status, 409);
  assert.equal((await api(`/api/items/${item.id}?version=1`, 'DELETE')).status, 409);
  let hist = (await api(`/api/history?item=${item.id}`)).body.history;
  assert.deepEqual(hist.map((x) => x.action), ['update', 'create']);
  assert.deepEqual(hist[0].changes, [{ field: 'status', from: '未着手', to: '完了' }]);
  // 同時に保存しても成功するのは1件だけ
  const race = await Promise.all([1, 2, 3, 4].map((n) => api(`/api/items/${item.id}`, 'PUT', { data: { ...item.data, title: `同時${n}` }, version: 2 })));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409, 409, 409]);
  assert.equal((await api(`/api/items/${item.id}?version=3`, 'DELETE')).status, 200);
  assert.ok(!(await api('/api/state')).body.items.some((i) => i.id === item.id));
  hist = (await api(`/api/history?item=${item.id}`)).body.history;
  assert.deepEqual(hist.map((x) => x.action), ['delete', 'update', 'update', 'create']);
});

test('不正な入力を断る', async () => {
  for (const d of [{ title: ' ' }, { status: '謎' }, { due: '2027-02-30' }, { title: 'あ'.repeat(201) }, { note: 5 }]) {
    const r = await api('/api/items', 'POST', task(d));
    assert.equal(r.status, 422, JSON.stringify(d));
    assert.ok(Object.keys(r.body.fields).length);
  }
  for (const b of ['{', 'null', { kind: 'constructor', data: {} }, { kind: 'x', data: {} }]) assert.ok([400, 422].includes((await api('/api/items', 'POST', b)).status));
  assert.equal((await api('/api/items', 'POST', { kind: 'decision', data: { title: 'a', status: '決定済み' } })).status, 422);
  assert.equal((await api('/api/items', 'POST', { kind: 'scenario', data: { name: 'a', values: { fx: -1 } } })).status, 422);
  assert.equal((await api('/api/items', 'POST', { kind: 'product', data: { name: 'a', photos: ['projects/other.jpg'] } })).status, 422);
  assert.equal((await api('/api/items', 'POST', { kind: 'section', data: { title: 'a', page: 'road', tasks: ['<b>'] } })).status, 422);
  assert.equal((await api('/api/items', 'POST', { kind: 'section', data: { title: 'a', page: 'road', tasks: 'x' } })).status, 422);
});

test('写真の保存と、旧アプリの写真が見えないこと', async () => {
  const jpg = { ...h(), 'content-type': 'image/jpeg' };
  const { status, body } = await api('/api/image', 'POST', new Uint8Array([255, 216, 255, 1]), jpg);
  assert.equal(status, 201);
  const img = await fetch(`${BASE}/api/image?key=${body.key}`);
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.equal((await img.arrayBuffer()).byteLength, 4);
  assert.equal((await api('/api/image?key=projects/a.jpg')).status, 404);
  assert.equal((await api('/api/image', 'POST', '<svg/>', { ...h(), 'content-type': 'image/svg+xml' })).status, 415);
});

test('読み込みは何度実行しても重複しない', async () => {
  const id = `import-${Date.now()}`;
  const items = [{ id, kind: 'task', data: task().data }];
  assert.deepEqual((await api('/api/import', 'POST', { items })).body, { added: 1, updated: 0, skipped: 0 });
  assert.deepEqual((await api('/api/import', 'POST', { items })).body, { added: 0, updated: 0, skipped: 1 });
  assert.equal((await api('/api/import', 'POST', { items: [{ id: 'x', kind: 'task', data: {} }] })).status, 422);
});

test('読み込みは、人が変えた欄を残して更新する', async () => {
  const id = `merge-${Date.now()}`;
  const v0 = task({ due: '2027-01-31', note: '最初' }).data, v1 = { ...v0, due: '2027-01-20' };
  const v2 = { ...v1, title: '新しい題名', due: '2027-02-01', status: '確認待ち', note: '新しいメモ' };
  const load = (data, from) => api('/api/import', 'POST', { items: [{ id, kind: 'task', data, ...(from && { from }) }] });
  const get = async () => (await api('/api/state')).body.items.find((i) => i.id === id);
  await load(v0);
  assert.equal((await load(v2)).body.updated, 0); // from がなければ変えない
  const item = await get();
  await api(`/api/items/${id}`, 'PUT', { data: { ...item.data, status: '完了', note: '人のメモ' }, version: item.version });
  assert.deepEqual((await load(v2, [v1, v0])).body, { added: 0, updated: 1, skipped: 0 });
  const { data, version } = await get();
  assert.deepEqual([data.title, data.due, data.status, data.note], ['新しい題名', '2027-02-01', '完了', '人のメモ']);
  assert.deepEqual((await load(v2, [v1, v0])).body, { added: 0, updated: 0, skipped: 1 }); // 2回目は何も変えない
  assert.equal((await api(`/api/history?item=${id}`)).body.history[0].changes.length, 2);
  await api(`/api/items/${id}?version=${version}`, 'DELETE');
  await load(v2, [v1, v0]);
  assert.equal(await get(), undefined); // 削除したものは戻さない
  assert.equal((await load(v2, [{ title: '' }])).status, 422);
});

test('前の名前は、読み出すときに外す', async () => {
  const note = '海外で思い出すのはBLOCKY、と言われたい。BLOCKY（ブロッキー）のこと';
  const { body: { item } } = await api('/api/items', 'POST', task({ title: 'BLOCKY DUOの写真', note }));
  assert.equal(item.data.title, 'DUOの写真');
  assert.equal(item.data.note, '海外で思い出すのはこのブランド、と言われたい。このブランドのこと');
  assert.ok(!/BLOCKY|ブロッキー/.test(JSON.stringify([(await api('/api/state')).body, (await api('/api/history')).body])));
  assert.equal((await api(`/api/items/${item.id}`, 'PUT', { data: { ...item.data, status: '完了' }, version: 1 })).status, 200);
});

test('コードの間違いが続くと一時的に止める', async () => {
  const codes = [];
  // 閲覧コードでは編集できない（1回目の間違いとして数える）
  codes.push((await api('/api/items', 'POST', task(), h(VIEW))).status);
  for (let i = 0; i < 10; i++) codes.push((await api('/api/auth', 'POST', undefined, h('wrong'))).status);
  assert.deepEqual(codes, [...Array(10).fill(401), 429]);
});
