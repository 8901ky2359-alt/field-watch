'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { yen } from '@/lib/shop';
import { useStore } from '@/lib/store';

export default function Thanks() {
  const { checkoutResult } = useStore();
  const [state, setState] = useState<{ paid: boolean; amount: number } | 'loading' | 'error'>('loading');
  const load = useCallback(() => { setState('loading'); checkoutResult(new URLSearchParams(location.search).get('id') ?? '').then(setState).catch(() => setState('error')); }, [checkoutResult]);
  useEffect(load, [load]);
  const [title, text] = state === 'loading' ? ['確認しています…', ''] : state === 'error' ? ['支払いを確認できませんでした', '通信が切れたか、注文の番号が違います。もう一度支払う前に、Stripeの管理画面で確かめてください。']
    : state.paid ? ['ありがとうございます。', `${yen(state.amount)}のお支払いを確認しました。テスト用なので、本物のお金は動いていません。`] : ['支払いはまだ終わっていません', 'もう一度、購入のページからお試しください。'];
  return (
    <div className="mx-auto max-w-md py-16 text-center" aria-live="polite">
      {typeof state === 'object' && state.paid && <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true" className="mx-auto mb-6"><circle cx="12" cy="12" r="11" fill="#7d4a1a" /><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      <h1 className="text-[30px] font-bold leading-tight">{title}</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">{text}</p>
      {state === 'error' && <button className="btn-main mt-6" onClick={load}>もう一度確認する</button>}
      {state !== 'loading' && <Link href="/team/" className="mt-6 inline-flex min-h-[44px] items-center text-[17px] text-wood-dark">管理者ページへ戻る ›</Link>}
    </div>
  );
}
