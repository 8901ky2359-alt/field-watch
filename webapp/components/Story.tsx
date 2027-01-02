'use client';

import { useEffect, useState } from 'react';
import Block3D, { WOODS, type Wood } from './Block3D';

// 販売ページとアンケートの、どちらでも使う見せ場
const WORDS = ['ありがとう', 'おかえり', 'WELCOME', 'Yoga Salon'];

export function Story({ wood, onWood, word, onWord, action }: { wood: Wood; onWood(w: Wood): void; word: string; onWord(w: string): void; action: React.ReactNode }) {
  const [look, setLook] = useState<{ yaw: number; size?: boolean }>();
  return (
    <>
    {/* 画面に留まるブロックの上を、3つの文章が流れる。data-part は、ブロックが文章をよけるための目印 */}
    <div id="top" className="relative">
      <Block3D story wood={wood} word={word} look={look} />
      <div className="pointer-events-none relative -mt-[100svh]">
        <section className={`${STEP} h-[100svh]`}>
          <div data-part>
            <p className="text-[18px] font-bold tracking-[.18em]">BLOCKY</p>
            <h1 aria-label="世界に、ひとつの、あなたの言葉。" className="mt-[3svh] text-[clamp(32px,10.4vw,46px)] font-bold leading-[1.25] tracking-tight min-[820px]:mt-[18svh] min-[820px]:text-[clamp(44px,5.2vw,76px)]">世界に、ひとつの<Blank /></h1>
            <p className="mt-3 text-[20px] font-bold text-forest sm:text-2xl">続きは、あなたが刻む。</p>
            <p className="mt-1 text-[16px] text-ink-soft sm:text-lg">秋田杉の年輪のヨガブロック。</p>
          </div>
          <div data-part className="mt-auto self-center text-center min-[820px]:self-start min-[820px]:text-left">
            <p aria-live="polite" className="text-[15px] text-ink-soft">{look?.size ? '長さ24 × 幅12 × 厚さ7cm（予定）' : '横になぞると、回ります。'}</p>
            <div className="mt-2 flex gap-2" role="group" aria-label="見る向き">{([['正面', 0], ['横', Math.PI / 2], ['うしろ', Math.PI]] as const).map(([l, yaw]) => <button key={l} type="button" onClick={() => setLook({ yaw })} className={CHIP}>{l}</button>)}<button type="button" aria-pressed={!!look?.size} onClick={() => setLook({ yaw: -0.62, size: !look?.size })} className={`${CHIP} ${look?.size ? 'font-semibold ring-2 ring-inset ring-wood' : ''}`}>大きさ</button></div>
          </div>
        </section>
        <section className={`${STEP} h-[150svh] justify-end min-[820px]:pb-[12svh]`}>
          <div className={CARD}><Big small>同じ年輪は、<br />ふたつとない。</Big><p className="mt-4 text-[17px] leading-relaxed text-ink-soft">一年に、ひとすじずつ。木が長い時間をかけて描いた模様です。あなたに届くのは、世界にひとつです。</p></div>
        </section>
        <section className={`${STEP} h-[150svh] justify-end min-[820px]:pb-[12svh]`}>
          <span id="word" className="absolute top-[50svh]" />
          <div data-part className={`${CARD} pointer-events-auto text-center min-[820px]:text-left`}>
            <h2 className="text-[clamp(24px,7.6vw,30px)] font-bold leading-[1.25] tracking-tight sm:text-[44px]">世界に、ひとつの<span className={`block break-all text-wood ${[...word].length > 8 ? 'text-[24px] leading-[1.56] sm:text-[36px] sm:leading-[1.53]' : ''}`}>{word.trim() ? `${word.trim()}。` : '＿＿＿。'}</span></h2>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-[#f3ece3] p-1" role="group" aria-label="刻む木の種類">{(Object.keys(WOODS) as Wood[]).map((k) => <button key={k} type="button" aria-pressed={wood === k} onClick={() => onWood(k)} className={`min-h-[44px] rounded-full text-[15px] font-medium ${wood === k ? 'bg-forest font-semibold text-white' : 'text-forest'}`}>{WOODS[k].label}</button>)}</div>
            <label className="mt-2 block text-[15px] text-ink-soft max-[359px]:mt-1 max-[359px]:text-[13px]">刻む文字（12文字まで）<input className="field mt-1 min-h-[52px] text-center text-[20px] font-medium" maxLength={12} enterKeyHint="done" value={word} onChange={(e) => onWord(e.target.value)} /></label>
            <div className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] min-[820px]:mx-0 min-[820px]:flex-wrap min-[820px]:px-0" role="group" aria-label="文字の例">{WORDS.map((w) => <button key={w} type="button" aria-pressed={word === w} onClick={() => onWord(w)} className={`${CHIP} ${word === w ? 'font-semibold ring-2 ring-inset ring-wood' : ''}`}>{w}</button>)}</div>
            {action}
            <p className="mt-2 text-[13px] text-ink-soft max-[359px]:mt-1 max-[359px]:text-[12px]">完成イメージ。刻印は準備中です。</p>
          </div>
        </section>
      </div>
    </div>

    </>
  );
}

export const Scenes = () => (
  <>
    <Scene img="lp-gift" alt="「ありがとう」と刻まれたブロックと、贈り物の箱" title={<>「ありがとう」を、<br />ずっと残る形で。</>}>誕生日に。開店のお祝いに。<br />言葉ごと贈れる、木の贈り物。</Scene>
    <Scene img="lp-home" alt="「おかえり」と刻まれたブロックが、棚に飾られている" title={<>ヨガをしない日も、<br />絵になる。</>} flip>玄関に。棚の上に。サロンの受付に。<br />置くだけで、木のある景色に。</Scene>
  </>
);

/** タイトルの空欄。例の言葉が順に入り、最後は空欄で止まる */
const FILL = ['', 'ありがとう', 'おかえり', '年輪', ''];
function Blank() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || n >= FILL.length - 1) return;
    const t = setTimeout(() => setN(n + 1), n ? 1900 : 1200);
    return () => clearTimeout(t);
  }, [n]);
  return <span className="flex items-baseline"><span key={n} className="inline-block min-h-[1.3em] min-w-[5.2em] animate-[fill_.6s_ease-out] border-b-[3px] border-wood text-wood">{FILL[n] || '\u00a0'}</span>。</span>;
}

export const CTA = 'mt-7 inline-flex min-h-[54px] items-center justify-center rounded-full bg-forest px-9 text-[18px] font-semibold text-white hover:bg-forest-mid';
/** 写真のように見える完成イメージ。実物の写真と間違えないよう、絵の中に書いておく */
export const Pic = ({ img, alt = '', className, box = '' }: { img: string; alt?: string; className: string; box?: string }) => (
  <div className={`relative ${box}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/img/${img}.webp`} alt={alt} loading="lazy" className={`w-full object-cover ${className}`} />
    <span className="absolute bottom-3 right-3 rounded-full bg-white/80 px-2.5 text-[12px] leading-6 text-ink-soft">完成イメージ</span>
  </div>
);
const STEP = 'relative flex flex-col px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] min-[820px]:px-[6vw]';
const CARD = 'rounded-[28px] bg-white px-6 py-5 min-[820px]:max-w-[460px] min-[820px]:bg-transparent min-[820px]:p-0';
const CHIP = 'pointer-events-auto min-h-[44px] shrink-0 rounded-full bg-[#f3ece3] px-4 max-[359px]:px-3 text-[15px] font-medium text-forest hover:bg-[#eadfd1]';
export const Big = ({ children, small }: { children: React.ReactNode; small?: boolean }) => <h2 className={`${small ? 'text-[clamp(25px,8.2vw,34px)]' : 'text-[34px]'} font-bold leading-[1.25] tracking-tight sm:text-[52px]`}>{children}</h2>;
const Scene = ({ img, alt, title, flip, children }: { img: string; alt: string; title: React.ReactNode; flip?: boolean; children: React.ReactNode }) => (
  <section className="lg:grid lg:grid-cols-2 lg:items-center">
    <Pic img={img} alt={alt} className="aspect-[4/5]" box={flip ? 'lg:order-2' : ''} />
    <div className="px-6 py-14 text-center"><Big>{title}</Big><p className="mt-5 text-[17px] leading-relaxed text-ink-soft">{children}</p></div>
  </section>
);

