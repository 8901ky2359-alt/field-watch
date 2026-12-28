'use client';

import { useState } from 'react';
import Link from 'next/link';
import WoodPick from '@/components/WoodPick';
import Block3D, { type Wood } from '@/components/Block3D';
import { Photo, photoFor, type PhotoName } from '@/components/Photo';
import { photoUrl } from '@/lib/image';
import type { Product } from '@/lib/kinds';
import { woodOf } from '@/lib/shop';
import { useItems, useStore } from '@/lib/store';

// お客さんに見せるホームページの見本。原価や社内のメモは、ここには出さない。
const price = (p: Product) => (p.price == null ? woodOf(p.name) ? '価格は準備中' : '価格はお問い合わせ' : p.currency === 'USD' ? `$${p.price.toLocaleString()}` : `${p.price.toLocaleString()}円`);
const pic = (p: Product): PhotoName => photoFor(p.name.replace(/BLOCKY/i, ''), 'original');
const Big = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <h2 className={`text-[34px] font-bold leading-[1.2] tracking-tight sm:text-[52px] ${className}`}>{children}</h2>;

// 産地や強さはまだ確かめていないので、ここでは言い切らない
const LEAD: Record<Wood, string> = { rings: '秋田杉の年輪を、そのままに。', hinoki: '檜の香りを、いつもそばに。', clt: '板を縦横に重ねた、木のもよう。' };

export default function Shop() {
  const products = useItems('product').map((p) => p.data).filter((p) => p.status !== '停止');
  const { notify } = useStore();
  const [word, setWord] = useState('WELCOME');
  const [wood, setWood] = useState<Wood>('rings');
  const sample = () => notify('この商品は見本なので、まだ注文はできません');
  const BUTTON = 'inline-flex min-h-[46px] shrink-0 items-center whitespace-nowrap rounded-full bg-wood-dark px-6 text-[17px] font-medium text-white hover:bg-forest-dark';
  // 買えるのは3種類のブロックだけ。ほかの商品は見本
  const Buy = ({ children = '購入する', of = wood }: { children?: React.ReactNode; of?: Wood | null }) => (of ? <Link href={`/buy/?wood=${of}`} className={BUTTON}>{children}</Link> : <button className={BUTTON} onClick={sample}>{children}</button>);
  return (
    <div className="-mx-4 -mt-[calc(1.25rem+env(safe-area-inset-top))] bg-white sm:-mx-8 lg:-my-10">
      <p className="bg-forest-dark px-4 pb-2.5 pt-[calc(.625rem+env(safe-area-inset-top))] text-center text-sm text-white">お客さん用の見本です。画像は完成イメージ、価格は案。3Dは正面だけ実物の木目です。</p>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-white/85 px-5 backdrop-blur-xl sm:px-10">
        <b className="text-lg tracking-[.2em]">BLOCKY</b>
        <nav aria-label="お店の中" className="flex gap-5 text-[15px]">{[['#lineup', '商品'], ['#wood', '杉のこと'], ['#name', '刻印']].map(([h, l]) => <a key={h} href={h} className="flex min-h-[44px] items-center hover:text-wood">{l}</a>)}</nav>
      </header>

      <section className="overflow-hidden px-5 pt-6 text-center sm:pt-12">
        <h1 className="text-[44px] font-bold leading-[1.1] tracking-tight sm:text-[84px]">ひとつの木。<br />無限の使い方。</h1>
        <p className="mt-4 text-[19px] text-ink-soft sm:text-2xl">{LEAD[wood]}</p>
        <div className="mt-6 flex justify-center gap-3"><Buy /><a href="#wood" className="inline-flex min-h-[46px] items-center px-3 text-[17px] text-wood-dark hover:underline">さらに詳しく ›</a></div>
        <Block3D wood={wood} className="-mx-5 mt-1 h-[38vh] min-h-[270px] max-h-[600px] sm:h-[52vh]" />
        <WoodPick label="ブロックの種類" value={wood} onChange={setWood} />
        <p className="pb-2 pt-2 text-[15px] text-ink-soft">ブロックを横になぞると、回ります。</p>
      </section>

      <section id="lineup" className="scroll-mt-16 py-16">
        <Big className="px-5 sm:px-10">えらぶ。</Big>
        <ul className="mt-7 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:scroll-px-10 sm:px-10" tabIndex={0} aria-label="商品一覧">
          {products.map((p) => (
            <li key={p.name} className="flex w-[78%] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-[28px] bg-card">
              {p.photos.length ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(p.photos[0])} alt={p.name} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <Photo name={pic(p)} className="aspect-[4/3] w-full mix-blend-multiply" />}
              <div className="flex grow flex-col p-6 pt-4"><h3 className="text-[22px] font-bold leading-tight">{p.name.replace(/^BLOCKY\s*/i, '')}</h3><p className="mt-2 line-clamp-3 text-[15px] text-ink-soft">{p.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-5"><span className={`num ${p.price == null ? 'text-[15px]' : 'text-lg font-bold'}`}>{price(p)}</span><Buy of={woodOf(p.name) ?? null}>{woodOf(p.name) ? '選ぶ' : p.price == null ? '相談する' : '購入'}</Buy></div></div>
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
        <Block3D wood={wood} word={word} className="-mx-5 mt-2 h-[300px] sm:mx-auto sm:h-[420px] sm:max-w-3xl" />
        <WoodPick label="刻む木の種類" value={wood} onChange={setWood} />
        <p aria-live="polite" className="sr-only">刻印：{word}</p>
        <label className="mx-auto mt-4 block max-w-sm text-left text-[15px] text-ink-soft">刻印する文字（12文字まで）<input className="field mt-1 text-center text-lg" maxLength={12} value={word} onChange={(e) => setWord(e.target.value)} /></label>
        <div className="mt-4 flex flex-wrap justify-center gap-2">{['WELCOME', 'いらっしゃいませ', '和', 'NAMASTE'].map((w) => <button key={w} className="btn rounded-full" onClick={() => setWord(w)}>{w}</button>)}</div>
      </section>

      <section className="bg-card"><Photo name="craft" className="aspect-[4/3] w-full sm:aspect-[16/7]" /><div className="mx-auto max-w-3xl px-6 py-14 text-center"><Big>秋田の職人が、<br />つくっています。</Big><p className="mt-5 text-[19px] leading-relaxed text-ink-soft">注文を受けてから、木を選び、削り、磨く。つくり置きはしません。</p></div></section>

      <section className="px-5 py-20 text-center"><p className="text-[15px] font-bold tracking-[.2em] text-wood">From Akita to the World.</p><Big className="mt-3">One Block.<br />Endless Possibilities.</Big><div className="mt-7"><Buy /></div></section>
      <footer className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">BLOCKY<Link href="/legal/" className="mx-auto flex min-h-[44px] w-fit items-center">特定商取引法に基づく表記</Link></footer>
    </div>
  );
}
