'use client';

import { useEffect, useRef, useState } from 'react';
import Block3D, { carve, load, WOODS, type Wood } from './Block3D';

const IDEAS = [['贈り物', 'ありがとう'], ['玄関', 'おかえり'], ['お店', 'いらっしゃいませ'], ['受付', 'WELCOME'], ['サロン', 'Yoga Salon'], ['漢字', '感謝'], ['記念日', '2027.5.5']] as const;

const LOOK: Record<Wood, string> = { rings: '丸い模様', hinoki: 'まっすぐな木目', clt: '重ねた板' };

/** 木の種類と刻む文字を、自由に組み合わせて見る。同じ文字を3種類の木に並べるので、模様のちがいも分かる */
export default function Engraver({ wood, onWood, word, onWord }: { wood: Wood; onWood(w: Wood): void; word: string; onWord(w: string): void }) {
  return (
    <div>
      <Block3D wood={wood} word={word} className="-mx-5 h-[34vh] min-h-[240px] max-h-[460px] lg:mx-0 lg:h-[48vh]" />
      <p className="mt-1 text-center text-[14px] text-ink-soft">横になぞると、回ります。</p>
      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="木の種類">{(Object.keys(WOODS) as Wood[]).map((k) => (
        <button key={k} type="button" aria-pressed={wood === k} onClick={() => onWood(k)} className={`overflow-hidden rounded-2xl p-1.5 text-center ${wood === k ? 'bg-forest-pale text-forest ring-2 ring-inset ring-wood' : 'bg-card'}`}>
          <Face wood={k} word={word} /><span className="block pt-1.5 text-[16px] font-medium leading-snug">{WOODS[k].label}</span><span className="block pb-1 text-[12px] leading-snug text-ink-soft">{LOOK[k]}</span>
        </button>))}</div>
      <label className="mt-5 block text-left text-[15px] text-ink-soft">入れてみたい文字（12文字まで）<input className="field mt-1 min-h-[52px] text-center text-[20px] font-medium" maxLength={12} enterKeyHint="done" placeholder="文字なし" value={word} onChange={(e) => onWord(e.target.value)} /></label>
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="使う場面ごとの文字の例">{IDEAS.map(([l, w]) => (
        <button key={w} type="button" aria-pressed={word === w} onClick={() => onWord(w)} className={`min-h-[56px] shrink-0 rounded-2xl px-4 text-center leading-tight text-forest ${word === w ? 'bg-forest-pale ring-2 ring-inset ring-wood' : 'bg-[#f3ece3] hover:bg-[#eadfd1]'}`}><span className="block text-[12px] text-ink-soft">{l}</span><span className="text-[15px] font-medium">{w}</span></button>))}
        <button type="button" aria-pressed={!word} onClick={() => onWord('')} className={`min-h-[56px] shrink-0 rounded-2xl px-4 text-[15px] font-medium text-forest ${!word ? 'bg-forest-pale ring-2 ring-inset ring-wood' : 'bg-[#f3ece3] hover:bg-[#eadfd1]'}`}>文字なし</button></div>
      <p className="mt-3 text-center text-[13px] text-ink-soft lg:text-left">仕上がりのイメージです。刻印は準備中です。</p>
    </div>
  );
}

/** 正面だけの小さな見本 */
function Face({ wood, word }: { wood: Wood; word: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement>();
  useEffect(() => {
    let live = true;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(wood).then((i) => live && setImg(i)).catch(() => { /* 通信できないときは、色だけを出す */ }); } }, { rootMargin: '400px' });
    io.observe(ref.current!);
    return () => { live = false; io.disconnect(); };
  }, [wood]);
  useEffect(() => {
    const x = ref.current!.getContext('2d')!;
    if (!img) return;
    const k = 360 / 2048; x.imageSmoothingQuality = 'high'; x.setTransform(k, 0, 0, k, 0, 0); x.translate(0, 1024); x.rotate(-Math.PI / 2); x.drawImage(img, 0, 0);
    x.translate(512, 1024); x.rotate(Math.PI / 2); carve(x, word);
  }, [img, word]);
  return <canvas ref={ref} width={360} height={180} aria-hidden="true" className="block aspect-[2/1] w-full rounded-xl bg-[#e3c49d]" />;
}
