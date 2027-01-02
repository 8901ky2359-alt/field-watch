// Stripe の支払い画面（Checkout）を作る。カード番号はこのサーバーを通らない。
// お客さんの名前・住所は Stripe だけに保存し、こちらのデータベースには入れない。
import { HttpError } from './http.js';
import { dropName } from './name.js';

export const MAX_QUANTITY = 5;
const bad = (message) => new HttpError(422, 'invalid', message);

/** off: 未設定 / test: テスト用 / live: 本番用のキー（まだ使わせない） */
export function payMode(env) {
  const key = String(env.STRIPE_SECRET_KEY || '').trim();
  return !key ? 'off' : /^(sk|rk)_test_\w+$/.test(key) ? 'test' : 'live';
}

function requireTest(env) {
  const mode = payMode(env);
  if (mode === 'off') throw new HttpError(503, 'pay_not_configured', '支払いの準備がまだできていません');
  if (mode !== 'test') throw new HttpError(503, 'pay_live_blocked', '今はテスト用のキー（sk_test_ で始まるもの）だけが使えます');
}

async function stripe(env, path, params, idempotencyKey) {
  // 差し替えはローカルの自動テスト用だけ
  const base = /^http:\/\/localhost:\d+$/.test(env.STRIPE_API || '') ? env.STRIPE_API : 'https://api.stripe.com';
  let res;
  try {
    res = await fetch(`${base}/v1/${path}`, {
      method: params ? 'POST' : 'GET',
      headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY.trim()}`, ...(idempotencyKey && { 'idempotency-key': idempotencyKey }) },
      body: params && new URLSearchParams(params),
    });
  } catch { throw new HttpError(502, 'pay_unreachable', '支払いサービスにつながりませんでした。少し待ってからお試しください'); }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    console.error('stripe', res.status, body?.error?.type, body?.error?.code, body?.error?.param);
    throw new HttpError(502, 'pay_failed', res.status === 401 ? 'Stripeのキーが正しくありません' : '支払い画面を作れませんでした。少し待ってからお試しください');
  }
  return body;
}

/** 金額は必ずデータベースの値を使う。画面から届いた price は、表示と違わないかの確認だけに使う */
export async function createCheckout(env, origin, input) {
  requireTest(env);
  const { productId, quantity, price, attempt } = input ?? {};
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) throw bad(`個数は1〜${MAX_QUANTITY}個にしてください`);
  if (typeof productId !== 'string' || typeof attempt !== 'string' || !/^[\w-]{8,64}$/.test(attempt)) throw bad('注文の内容が正しくありません');
  const row = await env.DB.prepare("SELECT data FROM portal_items WHERE id = ? AND kind = 'product' AND deleted = 0").bind(productId).first();
  const p = row && dropName(JSON.parse(row.data));
  if (!p || ['停止', '売約済み'].includes(p.status)) throw new HttpError(404, 'not_found', 'この商品は、今は買えません');
  if (p.currency !== 'JPY' || !Number.isInteger(p.price) || p.price < 50 || p.price > 1_000_000) throw bad('この商品の値段（円）がまだ決まっていません');
  if (p.price !== price) throw new HttpError(409, 'price_changed', '値段が変わりました。画面を開き直してください');

  const session = await stripe(env, 'checkout/sessions', {
    mode: 'payment', locale: 'ja',
    'line_items[0][quantity]': quantity,
    'line_items[0][price_data][currency]': 'jpy',
    'line_items[0][price_data][unit_amount]': p.price, // 円は最小単位がそのまま1円
    'line_items[0][price_data][product_data][name]': p.name,
    'shipping_address_collection[allowed_countries][0]': 'JP',
    'phone_number_collection[enabled]': 'true',
    'metadata[product_id]': productId,
    'payment_intent_data[description]': `${p.name} × ${quantity}`,
    success_url: `${origin}/thanks/?id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/buy/?back=1`,
  }, attempt);
  if (!/^https:\/\//.test(session.url || '')) throw new HttpError(502, 'pay_failed', '支払い画面を作れませんでした');
  return { url: session.url };
}

export async function checkoutResult(env, id) {
  requireTest(env);
  if (!/^cs_test_\w{8,200}$/.test(id)) throw bad('注文の番号が正しくありません');
  const s = await stripe(env, `checkout/sessions/${id}`);
  return { paid: s.payment_status === 'paid', amount: s.amount_total };
}
