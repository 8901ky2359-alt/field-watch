import { editConfigured, hasEditCode, requireEditor, requireViewer } from './lib/auth.js';
import { HttpError, json, readJson } from './lib/http.js';
import { syncNotion, trashNotion } from './lib/notion.js';
import { checkoutResult, createCheckout, payMode } from './lib/pay.js';
import { addAnswer, deleteAnswer, listAnswers, pickNews } from './lib/survey.js';
import { createItem, deleteItem, ensureSchema, importItems, listHistory, listItems, updateItem } from './lib/store.js';

const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_IMAGE = 5 * 1024 * 1024;

async function getImage(url, env) {
  const key = url.searchParams.get('key') || '';
  const obj = key.startsWith('blocky/') ? await env.PHOTOS.get(key) : null;
  if (!obj) throw new HttpError(404, 'not_found', '写真が見つかりません');
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable',
    },
  });
}

async function putImage(request, env) {
  const type = request.headers.get('content-type') || '';
  const ext = Object.hasOwn(IMAGE_TYPES, type) ? IMAGE_TYPES[type] : null;
  if (!ext) throw new HttpError(415, 'bad_type', 'JPEG・PNG・WebPの写真を選んでください');
  if (Number(request.headers.get('content-length')) > MAX_IMAGE) throw new HttpError(413, 'too_large', '写真は5MB以内にしてください');
  const body = await request.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX_IMAGE) throw new HttpError(413, 'too_large', '写真は5MB以内にしてください');
  const key = `blocky/${crypto.randomUUID()}.${ext}`;
  await env.PHOTOS.put(key, body, { httpMetadata: { contentType: type } });
  return json({ key }, 201);
}

async function api(request, env, url, ctx) {
  const path = url.pathname.replace(/\/$/, '');
  const { method } = request;
  if (path === '/api/image' && method === 'GET') return getImage(url, env);

  await ensureSchema(env.DB);
  // アンケートに答えるのは、コードを持たないお客さん
  const news = method === 'POST' && path.match(/^\/api\/survey\/([\w-]{16,64})\/news$/)?.[1];
  const copied = (r) => { ctx.waitUntil(syncNotion(env).catch((e) => console.error(e))); return r; }; // お客さんを待たせない
  if (news) return copied(json(await pickNews(env.DB, news, await readJson(request, 200))));
  if (path === '/api/survey' && method === 'POST') return copied(json(await addAnswer(env.DB, await readJson(request, 4_000), request.headers.get('cf-connecting-ip') || 'local'), 201));
  if (method === 'GET') {
    await requireViewer(request, env);
    if (path === '/api/state') return json({ items: await listItems(env.DB), editConfigured: editConfigured(env) });
    if (path === '/api/history') return json({ history: await listHistory(env.DB, url.searchParams.get('item'), Number(url.searchParams.get('before')) || 0) });
    if (path === '/api/survey') return json({ answers: await listAnswers(env.DB, await hasEditCode(request, env)) });
    if (path === '/api/checkout') return json(url.searchParams.has('id') ? await checkoutResult(env, url.searchParams.get('id')) : { mode: payMode(env) });
    throw new HttpError(404, 'not_found', '見つかりません');
  }

  // 今は閲覧コードを持つ人だけが試せる
  if (path === '/api/checkout' && method === 'POST') {
    await requireViewer(request, env);
    return json(await createCheckout(env, url.origin, await readJson(request, 2_000)));
  }

  const by = await requireEditor(request, env);
  if (path === '/api/auth' && method === 'POST') return json({ ok: true });
  if (path === '/api/image' && method === 'POST') return putImage(request, env);
  if (path === '/api/import' && method === 'POST') return json(await importItems(env.DB, (await readJson(request, 1_500_000))?.items, by));
  if (path === '/api/items' && method === 'POST') {
    const body = await readJson(request, 100_000);
    return json({ item: await createItem(env.DB, body?.kind, body?.data, by) }, 201);
  }
  const id = path.match(/^\/api\/items\/([\w-]{1,80})$/)?.[1];
  if (id && method === 'PUT') {
    const body = await readJson(request, 100_000);
    return json({ item: await updateItem(env.DB, id, body?.data, body?.version, by) });
  }
  if (id && method === 'DELETE') {
    await deleteItem(env.DB, id, Number(url.searchParams.get('version') || NaN), by);
    return json({ ok: true });
  }
  const answer = path.match(/^\/api\/survey\/([\w-]{16,64})$/)?.[1];
  if (answer && method === 'DELETE') { await trashNotion(env, answer); await deleteAnswer(env.DB, answer); return json({ ok: true }); }
  throw new HttpError(404, 'not_found', '見つかりません');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await api(request, env, url, ctx);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code, message: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'internal', message: 'サーバーでエラーが起きました。少し待ってからやり直してください' }, 500);
    }
  },
  // 送れなかったアンケートの答えを、1時間ごとに送り直す
  async scheduled(event, env) { await ensureSchema(env.DB); await syncNotion(env); },
};
