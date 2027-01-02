'use client';

import { useEffect, useRef, useState } from 'react';
import { PICKED } from '@/lib/survey';
import { type Wood } from './Block3D';
import { Pic, Big, CTA, Scenes, Story } from './Story';
import Engraver from './Engraver';

// 誰でも見られる販売ページ。だれの名前で売るか・値段・安全の確認が終わるまでは、注文を受けず、案内の希望だけを受ける。
// ここに書いた内容は公開される。原価や社内のメモは書かない。
const PRICE: number | null = null; // 決まったら円で入れる（例：10000）。表示だけで、注文はまだ受けられない
const MORE_INFO = '発売の案内を受け取る';

const BLOCK: Record<Wood, { lead: string; wood: string }> = {
  rings: { lead: '秋田杉の年輪を、そのままに。', wood: '秋田杉' },
  hinoki: { lead: '木目もやわらかな、檜の一本。', wood: '檜' },
  clt: { lead: '板を縦横に重ねた、パズルのような模様。', wood: '重ねた板（CLT）' },
};
const NEXT = [
  ['balls', '香る木', 'お風呂に浮かべる、木の香り。'],
  ['living', '小さなインテリア', '棚や玄関に、木のある景色を。'],
  ['art', '一枚板のテーブル', '大きな木から、ひとつだけ。'],
] as const;
const FAQ = [
  ['いつ買えますか？', '今は、最初の10個を準備しているところです。日にちが決まりましたら、案内を希望した方からお知らせします。'],
  ['どんな文字を刻めますか？', '名前、感謝の言葉、お店の名前などを、12文字まで考えています。刻み方は、木材屋さんと相談しています。'],
  ['同じ木目のものはありますか？', 'ありません。木は一本ずつ違うので、写真とも少し違う模様のものが届きます。'],
  ['ヨガをしなくても使えますか？', 'はい。棚や玄関、お店の受付に飾るものとしても考えています。'],
] as const;

export default function SalesPage() {
  const [word, setWord] = useState('ありがとう');
  const [tried, setTried] = useState(false);
  const [wood, show] = useState<Wood>('rings');
  const [chose, setChose] = useState(false); // 最初に出ている木のままなら、「好きな木」として引き継がない
  const setWood = (w: Wood) => { show(w); setChose(true); };
  const [from, setFrom] = useState('site');
  const [bar, setBar] = useState(false);
  const product = useRef<HTMLElement>(null), last = useRef<HTMLElement>(null);
  useEffect(() => { setFrom(new URLSearchParams(location.search).get('from') || 'site'); }, []);
  // 下に固定したボタンは、同じボタンが画面にない間だけ出す
  useEffect(() => {
    const seen = new Map<Element, boolean>(), watch = [document.getElementById('top')!, product.current!, last.current!];
    const io = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting)); setBar(![...seen.values()].some(Boolean)); });
    watch.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const ask = `/survey/?from=${encodeURIComponent(from)}#ask`;
  const keep = (picked: { wood?: Wood; word?: string }) => { try { sessionStorage.setItem(PICKED, JSON.stringify(picked)); } catch { /* 保存できない端末 */ } };
  const typed = tried ? word.trim() : '';
  const liked = chose ? wood : undefined;
  const b = BLOCK[wood];

  return (
    <main className="overflow-x-clip">
      <Story wood={wood} onWood={setWood} word={word} onWord={(w) => { setWord(w); setTried(true); }} action={<a href={ask} onClick={() => keep({ wood: liked, word: word.trim() })} className={`${CTA} !mt-4 whitespace-nowrap !px-7`}>この文字で、欲しい</a>} />

      <section ref={product} id="item" className="px-5 pb-20 pt-16 text-center lg:mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-center lg:gap-12 lg:text-left">
        <div>
          <Big small>木と言葉を、<br />組み合わせる。</Big>
          <div className="mt-4"><Engraver wood={wood} onWood={setWood} word={word} onWord={(w) => { setWord(w); setTried(true); }} /></div>
        </div>
        <div className="mt-8">
          <p className="text-[15px] font-bold text-wood">第1弾</p>
          <h2 className="mt-1 text-[34px] font-bold leading-[1.25] tracking-tight sm:text-[46px]">木のヨガブロック</h2>
          <p aria-live="polite" className="mt-2 text-[17px] text-ink-soft">{b.lead}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-left text-[16px]">
            {[['大きさ', '長さ24 × 幅12 × 厚さ7cm（予定）'], ['木', b.wood], ['刻印', '12文字まで（準備中）'], ['価格', PRICE ? `${PRICE.toLocaleString()}円（税込）` : '発売のときに、お知らせします']].map(([k, v]) => <div key={k} className="flex gap-4 py-3.5"><dt className="w-16 shrink-0 text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          <a href={ask} onClick={() => keep({ wood: liked, word: typed })} className={`${CTA} w-full lg:w-auto`}>{MORE_INFO}</a>
          <p className="mt-3 text-[14px] text-ink-soft">1分のアンケートに答えたあと、受け取り方を選べます。<br />注文ではありません。</p>
        </div>
      </section>

      <Scenes />

      <section className="bg-card py-20">
        <div className="px-6 text-center"><Big>秋田の木を、<br />世界の暮らしへ。</Big><p className="mt-5 text-[17px] leading-relaxed text-ink-soft">ヨガブロックは、はじまりのひとつ。<br />こんなものも考えています。</p></div>
        <ul className="mx-auto mt-10 grid max-w-6xl gap-4 px-5 sm:grid-cols-3">{NEXT.map(([img, name, text]) => (
          <li key={img} className="overflow-hidden rounded-[28px] bg-white">
            <Pic img={img} className="aspect-[4/3]" />
            <div className="px-6 pb-7 pt-5"><p className="text-[13px] font-bold text-wood">考え中</p><h3 className="text-[22px] font-bold">{name}</h3><p className="mt-1 text-[16px] text-ink-soft">{text}</p></div>
          </li>))}</ul>
      </section>

      <section className="lg:grid lg:grid-cols-2 lg:items-center">
        <Pic img="craft" alt="作業台に置かれた木のブロックと、かんなくず" className="aspect-[4/3]" />
        <div className="px-6 py-16 text-center"><Big>まずは、<br />10個から。</Big><p className="mt-5 text-[17px] leading-relaxed text-ink-soft">木材屋さんと相談しながら、<br />最初の10個を準備しています。<br />みなさんの声で、仕上げます。</p></div>
      </section>

      <section className="mx-auto max-w-2xl px-5 py-16">
        <h2 className="text-center text-[28px] font-bold sm:text-[40px]">よくある質問</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">{FAQ.map(([q, a]) => (
          <details key={q} className="group"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-bold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="text-[24px] font-normal text-wood transition group-open:rotate-45">＋</span></summary><p className="pb-5 text-[16px] leading-relaxed text-ink-soft">{a}</p></details>))}</div>
      </section>

      <section ref={last} className="bg-forest-dark px-6 py-20 text-center text-white">
        <Big>続きは、<br />あなたが刻む。</Big>
        <a href={ask} onClick={() => keep({ wood: liked, word: typed })} className="mt-8 inline-flex min-h-[56px] items-center justify-center rounded-full bg-white px-9 text-[18px] font-semibold text-forest-dark hover:bg-[#f3ece3]">{MORE_INFO}</a>
      </section>
      <footer className="px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 text-center text-[13px] text-ink-soft"><p className="text-[16px] font-bold tracking-[.18em] text-ink">BLOCKY</p><p className="mt-2">画像は完成イメージです。まだ販売はしていません。</p></footer>
      <a href={ask} onClick={() => keep({ wood: liked, word: typed })} aria-hidden={!bar} tabIndex={bar ? undefined : -1} className={`fixed inset-x-5 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-[56px] max-w-sm items-center justify-center rounded-full bg-forest text-[18px] font-semibold text-white shadow-[0_6px_24px_rgb(60_36_19/.35)] transition ${bar ? '' : 'pointer-events-none translate-y-24 opacity-0'}`}>{MORE_INFO}</a>
    </main>
  );
}
