'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Block3D, { type Wood } from '@/components/Block3D';
import WoodPick from '@/components/WoodPick';
import { ErrorText } from '@/components/ui';
import { MAX_QUANTITY, WOOD_KEYS, blockFor, priceOf, yen } from '@/lib/shop';
import { useItems, useStore } from '@/lib/store';

const MODE = { off: 'まだ支払いはできません。Stripeのテスト用キーを登録すると、試せるようになります。', test: 'テスト用です。本物のお金は動きません。商品も届きません。', live: '本番用のキーが登録されています。今は安全のため、支払いを止めています。' };

export default function Buy() {
  const products = useItems('product');
  const { checkout, payMode } = useStore();
  const [wood, setWood] = useState<Wood>('rings');
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<keyof typeof MODE | ''>('');
  const [error, setError] = useState('');
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState(false);
  // 同じ内容で押し直しても、注文が二重にならないようにする番号
  const attempt = useRef({ key: '', id: '' });

  useEffect(() => {
    const q = new URLSearchParams(location.search), w = q.get('wood') as Wood;
    if (WOOD_KEYS.includes(w)) setWood(w);
    setBack(q.has('back'));
    // Stripeの画面から「戻る」で帰ってきたとき、押せないままにしない
    const show = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); };
    addEventListener('pageshow', show);
    return () => removeEventListener('pageshow', show);
  }, []);
  useEffect(() => { payMode().then(setMode).catch((e) => setError((e as Error).message)); }, [payMode]);

  const product = blockFor(products, wood), price = priceOf(product);
  const pay = async () => {
    if (!product || price == null || busy) return;
    setBusy(true); setError('');
    const key = `${product.id}|${qty}|${price}`;
    if (attempt.current.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    try { location.assign((await checkout({ productId: product.id, quantity: qty, price, attempt: attempt.current.id })).url); }
    catch (e) { attempt.current.key = ''; setError((e as Error).message); setBusy(false); }
  };
  const step = 'flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl text-wood-dark disabled:opacity-35';

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/team/" className="inline-flex min-h-[44px] items-center text-[17px] text-wood-dark">‹ 管理者ページへ戻る</Link>
      {mode && <p role="status" className="rounded-2xl bg-wood-pale px-4 py-3 text-[15px] text-wood-dark">{MODE[mode]}</p>}
      {back && <p className="mt-3 text-[15px] text-ink-soft">支払いはしていません。内容を選び直せます。</p>}
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <Block3D wood={wood} className="-mx-4 mt-2 h-[34vh] min-h-[250px] sm:mx-0 lg:h-[60vh]" />
        <div>
          <h1 className="text-center text-[30px] font-bold leading-tight tracking-tight lg:text-left">{product?.data.name.replace(/^BLOCKY\s*/i, '') ?? 'ブロック'}</h1>
          <p className="num mb-4 mt-1 text-center text-[22px] lg:text-left">{price == null ? '値段はまだ決まっていません' : <><b>{yen(price)}</b><span className="ml-2 text-[15px] text-ink-soft">1個・税込み・送料込み</span></>}</p>
          <WoodPick label="ブロックの種類" value={wood} onChange={setWood} />
          {price == null ? (
            <p className="panel mt-5 text-[16px]">「商品」のページで、このブロックの<b>希望販売価格</b>を円で入れると、ここから試せます。<Link href="/products/" className="mt-1 flex min-h-[44px] items-center font-medium text-wood-dark">商品のページへ ›</Link></p>
          ) : <>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-card p-3 pl-5"><span className="text-[17px]" id="qty-label">個数</span>
              <span role="group" aria-labelledby="qty-label" className="flex items-center gap-3"><button type="button" aria-label="1個減らす" className={step} disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button><output className="num w-8 text-center text-xl font-bold">{qty}</output><button type="button" aria-label="1個増やす" className={step} disabled={qty >= MAX_QUANTITY} onClick={() => setQty(qty + 1)}>＋</button></span></div>
            <p className="num mt-4 flex items-baseline justify-between px-1"><span className="text-[17px]">合計</span><b data-testid="total" className="text-[28px]">{yen(price * qty)}</b></p>
          </>}
          <button type="button" className="mt-4 min-h-[56px] w-full rounded-full bg-wood-dark text-[18px] font-bold text-white hover:bg-forest-dark disabled:bg-[#e6dfd6] disabled:text-ink-soft" disabled={price == null || mode !== 'test' || busy} onClick={pay}>{busy ? '支払い画面を開いています…' : 'お支払いへ進む'}</button>
          <div className="mt-3"><ErrorText>{error}</ErrorText></div>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">お届け先とカードの入力は、次のStripeの画面で行います。お届けは日本国内だけです。</p>
          <Link href="/legal/" className="flex min-h-[44px] items-center text-[15px] text-wood-dark">返品・お届け時期・販売者について ›</Link>
        </div>
      </div>
    </div>
  );
}
