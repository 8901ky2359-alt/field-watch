'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import { Photo, photoFor } from '@/components/Photo';
import { AddButton, Badge, Chevron, Empty, Lines, PageHead } from '@/components/ui';
import { yen } from '@/lib/format';
import { photoUrl } from '@/lib/image';
import { useItems } from '@/lib/store';

export default function Products() {
  const all = useItems('product');
  const form = useForm();
  const [cat, setCat] = useState('');
  const cats = [...new Set(all.map((p) => p.data.category).filter(Boolean))];
  const list = all.filter((p) => !cat || p.data.category === cat);
  return (
    <>
      <PageHead title="商品"><AddButton onClick={() => form.open({ kind: 'product' })}>商品を追加</AddButton></PageHead>
      {cats.length > 1 && <label className="mb-5 block max-w-xs text-sm">カテゴリー<select className="field mt-1" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">すべて</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></label>}
      {!list.length && <Empty>商品はまだありません。</Empty>}
      <ul className="grid gap-5 lg:grid-cols-2">
        {list.map((p) => {
          const d = p.data;
          const rows: [string, string][] = [
            ['希望販売価格', d.price == null ? '' : d.currency === 'USD' ? `${d.price.toLocaleString()}ドル` : yen(d.price)],
            ['原価', d.cost == null ? '' : yen(d.cost)], ['所有者への支払額', d.ownerPay == null ? '' : yen(d.ownerPay)],
            ['製造元・職人', d.maker], ['木材', d.wood], ['サイズ', d.size], ['重量', d.weight],
          ];
          return (
            <li key={p.id} className="overflow-hidden rounded-2xl bg-card">
              {!d.photos.length ? <div className="relative"><Photo name={photoFor(d.name.replace(/BLOCKY/i, ''))} className="aspect-[4/3] w-full mix-blend-multiply" /><span className="absolute bottom-2 right-2 rounded-full bg-white/85 px-2.5 text-xs leading-6 text-ink-soft">完成イメージ</span></div> : (
                <div className="flex snap-x snap-mandatory overflow-x-auto bg-paper" tabIndex={0} role="group" aria-label={`${d.name}の写真`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {d.photos.map((k, i) => <img key={k} src={photoUrl(k)} alt={`${d.name} 写真${i + 1}`} loading="lazy" className="aspect-[3/2] w-full shrink-0 snap-center object-cover" />)}
                </div>
              )}
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold">{d.name}</h2><p className="text-sm text-ink-soft">{d.category}</p></div><Badge>{d.status}</Badge></div>
                {d.description && <div className="mt-2 line-clamp-2"><Lines lines={d.description.split('\n')} /></div>}
                <dl className="num mt-3 grid grid-cols-2 gap-3 rounded-xl bg-paper p-3">
                  {rows.slice(0, 2).map(([l, v]) => <div key={l}><dt className="text-xs text-ink-soft">{l}</dt><dd className={v ? 'text-lg font-bold' : 'text-sm leading-7 text-wood-dark'}>{v || '未確認'}</dd></div>)}
                </dl>
                                <details className="group mt-2">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-medium text-forest [&::-webkit-details-marker]:hidden">サイズ・木材など<Chevron /></summary>
                <dl className="num grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1 pb-2 text-sm">
                  {rows.slice(2).map(([l, v]) => <div key={l} className="contents"><dt className="text-ink-soft">{l}</dt><dd className={v ? 'break-words' : 'text-wood-dark'}>{v || '未確認'}</dd></div>)}
                </dl>
                {d.moneyNote && <p className="mb-2 mt-1 rounded-xl bg-wood-pale px-3 py-2 text-sm text-wood-dark">{d.moneyNote}</p>}
                {d.background && <div className="mt-2 pb-2"><h3 className="text-sm font-bold text-forest">製造背景</h3><Lines lines={d.background.split('\n')} /></div>}
                </details>
                <div className="mt-2 text-right"><button className="btn-text" onClick={() => form.open({ kind: 'product', item: p })}>編集・写真を追加</button></div>
              </div>
            </li>
          );
        })}
      </ul>
      {form.node}
    </>
  );
}
