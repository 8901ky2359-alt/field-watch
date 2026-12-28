'use client';

import Link from 'next/link';
import { useForm } from '@/components/ItemForm';
import { Lines, parseBlocks } from '@/components/ui';
import { useItems } from '@/lib/store';

export default function Legal() {
  const section = useItems('section').find((s) => s.data.page === 'legal');
  const form = useForm();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/buy/" className="inline-flex min-h-[44px] items-center text-[17px] text-wood-dark">‹ 購入へ戻る</Link>
      <h1 className="mb-6 text-[30px] font-bold leading-tight">{section?.data.title ?? '特定商取引法に基づく表記'}</h1>
      {section ? <>
        <dl className="divide-y divide-line">{parseBlocks(section.data.body).map((b, i) => <div key={i} className="py-4 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4"><dt className="font-bold">{b.heading}</dt><dd className="text-[16px] leading-relaxed text-ink-soft"><Lines lines={b.lines} /></dd></div>)}</dl>
        <button className="btn-text mt-4" onClick={() => form.open({ kind: 'section', item: section })}>編集</button>
      </> : <p className="panel">まだ用意していません。販売を始める前に、販売者の名前・住所・電話番号、返品の条件などを載せます。</p>}
      {form.node}
    </div>
  );
}
