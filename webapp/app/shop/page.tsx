'use client';

import { useState } from 'react';
import { Photo, photoFor, type PhotoName } from '@/components/Photo';
import { photoUrl } from '@/lib/image';
import type { Product } from '@/lib/kinds';
import { useItems, useStore } from '@/lib/store';

// お客さんに見せるホームページの見本。原価や社内のメモは、ここには出さない。
const price = (p: Product) => (p.price == null ? '価格はお問い合わせ' : p.currency === 'USD' ? `$${p.price.toLocaleString()}` : `${p.price.toLocaleString()}円`);
const pic = (p: Product): PhotoName => photoFor(p.name.replace(/BLOCKY/i, ''), 'original');
const Big = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <h2 className={`text-[34px] font-bold leading-[1.2] tracking-tight sm:text-[52px] ${className}`}>{children}</h2>;

export default function Shop() {
  const products = useItems('product').map((p) => p.data).filter((p) => p.status !== '停止');
  const { notify } = useStore();
  const [word, setWord] = useState('WELCOME');
  const buy = () => notify('見本のページなので、まだ注文はできません');
  const Buy = ({ children = '購入する' }: { children?: React.ReactNode }) => <button className="inline-flex min-h-[46px] items-center rounded-full bg-wood-dark px-6 text-[17px] font-medium text-white hover:bg-forest-dark" onClick={buy}>{children}</button>;
  return (
    <div className="-mx-4 -mt-[calc(1.25rem+env(safe-area-inset-top))] bg-white sm:-mx-8 lg:-my-10">
      <p className="bg-forest-dark px-4 pb-2.5 pt-[calc(.625rem+env(safe-area-inset-top))] text-center text-sm text-white">お客さんに見せるページの見本です。画像は完成イメージ、価格は案です。</p>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-white/85 px-5 backdrop-blur-xl sm:px-10">
        <b className="text-lg tracking-[.2em]">BLOCKY</b>
        <nav aria-label="お店の中" className="flex gap-5 text-[15px]">{[['#lineup', '商品'], ['#wood', '杉のこと'], ['#name', '刻印']].map(([h, l]) => <a key={h} href={h} className="flex min-h-[44px] items-center hover:text-wood">{l}</a>)}</nav>
      </header>

      <section className="overflow-hidden px-5 pt-10 text-center sm:pt-16">
        <h1 className="text-[44px] font-bold leading-[1.1] tracking-tight sm:text-[84px]">ひとつの杉。<br />無限の使い方。</h1>
        <p className="mt-4 text-[19px] text-ink-soft sm:text-2xl">秋田の木から生まれた、ヨガブロック。</p>
        <div className="mt-6 flex justify-center gap-3"><Buy /><a href="#wood" className="inline-flex min-h-[46px] items-center px-3 text-[17px] text-wood-dark hover:underline">さらに詳しく ›</a></div>
        <Photo name="hero" eager className="-mx-5 mt-2 aspect-[4/3] w-[calc(100%+2.5rem)] max-w-none sm:aspect-[16/8]" />
      </section>

      <section id="lineup" className="scroll-mt-16 py-16">
        <Big className="px-5 sm:px-10">えらぶ。</Big>
        <ul className="mt-7 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:scroll-px-10 sm:px-10" tabIndex={0} aria-label="商品一覧">
          {products.map((p) => (
            <li key={p.name} className="flex w-[78%] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-[28px] bg-card">
              {p.photos.length ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(p.photos[0])} alt={p.name} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <Photo name={pic(p)} className="aspect-[4/3] w-full mix-blend-multiply" />}
              <div className="flex grow flex-col p-6 pt-4"><h3 className="text-[22px] font-bold leading-tight">{p.name.replace(/^BLOCKY\s*/i, '')}</h3><p className="mt-2 line-clamp-3 text-[15px] text-ink-soft">{p.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-5"><span className={`num ${p.price == null ? 'text-[15px]' : 'text-lg font-bold'}`}>{price(p)}</span><Buy>{p.price == null ? '相談する' : '購入'}</Buy></div></div>
            </li>
          ))}
        </ul>
      </section>

      <section id="wood" className="scroll-mt-16"><div className="relative"><Photo name="grain" className="h-[78vh] max-h-[720px] w-full" /></div>
        <div className="mx-auto max-w-3xl px-6 py-14 text-center"><Big>木目は、<br />ふたつとない。</Big><p className="mt-5 text-[19px] leading-relaxed text-ink-soft">秋田の杉を、職人がひとつずつ削り出します。同じ模様は、世界にひとつもありません。</p></div>
      </section>

      <section className="grid gap-4 px-4 sm:grid-cols-2 sm:px-10">
        {([['yoga', '整える。', '朝のヨガと瞑想に。'], ['hotel', '迎える。', 'ロビーやお店の入口に。'], ['studio', 'そろえる。', 'スタジオの景色をひとつに。'], ['box', '贈る。', '大切な人への贈りものに。']] as const).map(([n, t, s]) => <figure key={n} className="overflow-hidden rounded-[28px] bg-card"><Photo name={n} className="aspect-[4/3] w-full" /><figcaption className="p-6"><h3 className="text-[28px] font-bold leading-tight">{t}</h3><p className="mt-1 text-[17px] text-ink-soft">{s}</p></figcaption></figure>)}
      </section>

      <section id="name" className="scroll-mt-16 px-5 py-20 text-center">
        <Big>あなたの言葉を、<br />木に刻む。</Big>
        <p className="mt-4 text-[17px] text-ink-soft">文字を入れて、仕上がりを見てみましょう。</p>
        <div className="relative mx-auto mt-4 max-w-2xl [container-type:inline-size]"><Photo name="plain" className="aspect-[4/3] w-full" />
          <p aria-live="polite" className="absolute inset-x-[19%] top-[34%] flex h-[30%] items-center justify-center overflow-hidden whitespace-nowrap font-semibold tracking-[.06em] text-[#4a2a14] mix-blend-multiply" style={{ fontSize: `${Math.min(11, 56 / Math.max(1, [...word].reduce((n, ch) => n + (/[ -~]/.test(ch) ? 0.78 : 1.08), 0)))}cqw` }}>{word}</p></div>
        <label className="mx-auto block max-w-sm text-left text-[15px] text-ink-soft">刻印する文字（12文字まで）<input className="field mt-1 text-center text-lg" maxLength={12} value={word} onChange={(e) => setWord(e.target.value)} /></label>
        <div className="mt-4 flex flex-wrap justify-center gap-2">{['WELCOME', 'いらっしゃいませ', '和', 'NAMASTE'].map((w) => <button key={w} className="btn rounded-full" onClick={() => setWord(w)}>{w}</button>)}</div>
      </section>

      <section className="bg-card"><Photo name="craft" className="aspect-[4/3] w-full sm:aspect-[16/7]" /><div className="mx-auto max-w-3xl px-6 py-14 text-center"><Big>秋田の職人が、<br />つくっています。</Big><p className="mt-5 text-[19px] leading-relaxed text-ink-soft">注文を受けてから、木を選び、削り、磨く。つくり置きはしません。</p></div></section>

      <section className="px-5 py-20 text-center"><p className="text-[15px] font-bold tracking-[.2em] text-wood">From Akita to the World.</p><Big className="mt-3">One Block.<br />Endless Possibilities.</Big><div className="mt-7"><Buy /></div></section>
      <footer className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">BLOCKY</footer>
    </div>
  );
}
