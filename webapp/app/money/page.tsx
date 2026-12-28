'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SplitChart } from '@/components/Charts';
import { Photo } from '@/components/Photo';
import { ErrorText, LineButtons, PageHead, Segment } from '@/components/ui';
import { count, yen } from '@/lib/format';
import { costs, DEFAULTS, simulate, type Values } from '@/lib/sim';
import { useItems, useStore } from '@/lib/store';

const NAME = 'ゲージの試算';
type G = { key: string; label: string; unit: '円' | '%' | '個' | '点'; min: number; max: number; step: number; get(v: Values): number; set(v: Values, n: number): Partial<Values> };
const field = (key: keyof Values, label: string, unit: G['unit'], min: number, max: number, step: number): G => ({ key, label, unit, min, max, step, get: (v) => v[key], set: (_, n) => ({ [key]: n }) });
const PRICE: G = { key: 'price', label: 'いくらで売る？', unit: '円', min: 0, max: 80000, step: 500, get: (v) => Math.round(v.priceUsd * v.fx), set: (v, n) => ({ priceUsd: n / (v.fx || 1) }) };
const BLOCK: [string, G[]][] = [
  ['売り方', [PRICE, { key: 'perMonth', label: '1か月に何個売る？', unit: '個', min: 0, max: 300, step: 1, get: (v) => Math.round((v.blocksPerYear / 12) * 10) / 10, set: (_, n) => ({ blocksPerYear: n * 12 }) }]],
  ['1個にかかるお金', [
    { key: 'make', label: '作るお金（製造元へ）', unit: '円', min: 0, max: 15000, step: 100, get: (v) => (v.useMakerPay ? v.makerPay : v.unitCost), set: (v, n) => (v.useMakerPay ? { makerPay: n } : { unitCost: n }) },
    field('shippingPerUnit', '梱包・配送', '円', 0, 15000, 100), field('adPerUnit', '広告', '円', 0, 15000, 100),
    { key: 'fee', label: '手数料（決済・代理店など）', unit: '%', min: 0, max: 50, step: 1, get: (v) => v.feePct + v.agentPct + v.otherPct, set: (_, n) => ({ feePct: n, agentPct: 0, otherPct: 0 }) },
    field('reservePct', '次のために積み立てる', '%', 0, 50, 1),
  ]],
];
const FURNITURE: [string, G[]][] = [
  ['売り方', [field('furniturePrice', 'いくらで売る？', '円', 0, 5000000, 50000), field('furniturePerYear', '1年に何点売る？', '点', 0, 50, 1)]],
  ['1点にかかるお金', [field('ownerPct', '職人・持ち主へ', '%', 0, 90, 1), field('furnitureCostPct', '配送・販売の経費', '%', 0, 60, 1), field('furnitureReservePct', '次のために積み立てる', '%', 0, 50, 1)]],
];

function Gauge({ g, v, onChange }: { g: G; v: Values; onChange(p: Partial<Values>): void }) {
  const n = g.get(v);
  const [text, setText] = useState<string | null>(null);
  const fill = Math.max(0, Math.min(100, ((n - g.min) / (g.max - g.min)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`g-${g.key}`} className="text-[17px] font-medium leading-snug">{g.label}</label>
        <span className="flex shrink-0 items-center gap-1"><input aria-label={`${g.label}（数字で入力）`} inputMode="decimal" className="num min-h-[44px] w-[7.2rem] rounded-xl border border-line bg-white px-3 text-right text-lg font-bold" value={text ?? count(n, 1)}
          onFocus={(e) => { setText(e.target.value); e.target.select(); }}
          onChange={(e) => { setText(e.target.value); const x = Number(e.target.value.normalize('NFKC').replace(/,/g, '')); if (e.target.value.trim() && Number.isFinite(x) && x >= 0) onChange(g.set(v, g.unit === '%' ? Math.min(100, x) : Math.min(x, 1e9))); }}
          onBlur={() => setText(null)} /><span className="w-5 text-[15px]">{g.unit}</span></span>
      </div>
      <input id={`g-${g.key}`} type="range" className="gauge" min={g.min} max={g.max} step={g.step} value={Math.min(g.max, n)} aria-valuetext={`${count(n, 1)}${g.unit}`} style={{ '--fill': `${fill}%` } as React.CSSProperties} onChange={(e) => { setText(null); onChange(g.set(v, Number(e.target.value))); }} />
    </div>
  );
}

export default function Money() {
  const scenarios = useItems('scenario');
  const goal = useItems('goal')[0]?.data;
  const store = useStore();
  const saved = scenarios.find((s) => s.data.name === NAME);
  const base = saved ?? scenarios.find((s) => !s.data.values.useMakerPay) ?? scenarios[0];
  const start = (): Values => ({ ...DEFAULTS, ...base?.data.values });
  const [v, setV] = useState<Values>(start);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<'block' | 'furniture'>('block');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // ほかの人の保存は、自分が動かしていないときだけ反映する
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dirty) setV(start()); }, [base?.id, base?.version]);

  const target = goal?.target || 1e8;
  const names = { a: goal?.partnerA || '共同事業者A', b: goal?.partnerB || '共同事業者B' };
  const r = simulate(v, target), c = costs(v);
  const block = tab === 'block';
  const one = block ? r.block : r.furniture, year = block ? r.blockYear : r.furnitureYear;
  const change = (p: Partial<Values>) => { setV((x) => ({ ...x, ...p })); setDirty(true); };
  const perMonth = v.blocksPerYear / 12;
  const spend: [string, number][] = block
    ? [['作るお金', c.make * perMonth], ['梱包・配送', c.shipping * perMonth], ['広告', c.ad * perMonth], ['手数料', c.fee * perMonth], ['積み立て', c.reserve * perMonth]]
    : [['職人・持ち主へ', year.maker / 12], ['配送・販売の経費', year.expenses / 12], ['積み立て', year.reserve / 12]];
  const most = Math.max(1, ...spend.map(([, x]) => x));

  async function save() {
    if (!store.ensureEditor()) return;
    setBusy(true); setError('');
    const data = { name: NAME, note: '「お金」のページで保存した数字です。', values: v, basis: base?.data.basis ?? {}, order: saved?.data.order ?? 5 };
    try { if (saved) await store.update(saved, data); else await store.create('scenario', data); setDirty(false); store.notify('保存しました。みんなの画面にも出ます'); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const lineText = () => `【BLOCKY お金の試算】\nブロック1個\n・売値 ${yen(r.block.sales)}\n・使うお金 ${yen(r.block.maker + r.block.expenses + r.block.reserve)}\n・残る利益 ${yen(r.block.profit)}\n\n月${count(perMonth, 1)}個売れたら\n・${names.b} 月${yen(r.blockYear.b / 12)}\n・${names.a} 月${yen(r.blockYear.a / 12)}\n\n※決まった数字ではなく、試算です。\n${location.origin}/money/`;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="お金" lead="ゲージを動かすと、その場で計算します。" />
      <Segment label="商品" options={[['block', 'ブロック'], ['furniture', '家具・作品']]} value={tab as string} onChange={(x) => setTab(x as typeof tab)} />

      <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="結果" className="sticky top-0 z-10 -mx-4 bg-white/95 px-4 pb-3 pt-2 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:p-0">
          <div className="rounded-3xl bg-forest p-5 text-white">
            <div className="flex items-center gap-4">
              <Photo name={block ? 'original' : 'art'} eager className="hidden h-24 w-32 rounded-2xl bg-white sm:block" />
              <div className="min-w-0"><p className="text-sm text-white/85">{block ? '1個' : '1点'}売れたら、残る利益</p><p className={`num text-[34px] font-bold leading-tight ${one.profit < 0 ? 'text-[#ffd0c2]' : ''}`} data-testid="profit">{yen(one.profit)}</p></div>
            </div>
            <dl className="num mt-3 grid grid-cols-2 gap-3 border-t border-white/25 pt-3">{([[names.b, year.b], [names.a, year.a]] as const).map(([n, x]) => <div key={n}><dt className="text-sm text-white/85">{n}の取り分</dt><dd className="text-xl font-bold">月 {yen(x / 12)}</dd></div>)}</dl>
          </div>
        </section>

        <section aria-label="数字を動かす" className="space-y-7 lg:row-span-2">
          {(block ? BLOCK : FURNITURE).map(([title, gs]) => <div key={title} className="space-y-6 rounded-3xl bg-card p-5"><h2 className="text-xl font-bold">{title}</h2>{gs.map((g) => <Gauge key={g.key} g={g} v={v} onChange={change} />)}</div>)}
          <details className="rounded-3xl bg-card px-5 py-2"><summary className="flex min-h-[48px] cursor-pointer items-center text-[17px] font-medium">為替と、ふたりの分け方</summary><div className="space-y-6 py-4">
            <Gauge g={{ ...field('fx', '1ドルは何円？', '円', 80, 220, 1), set: (x, n) => ({ fx: n, priceUsd: n ? (x.priceUsd * x.fx) / n : x.priceUsd }) }} v={v} onChange={change} />
            <Gauge g={{ ...field('shareB', `${names.b}の割合（残りは${names.a}）`, '%', 0, 100, 1), set: (_, n) => ({ shareB: n, shareA: 100 - n }) }} v={v} onChange={change} /></div></details>
        </section>

        <div className="space-y-6">
          {block && one.profit < 0 && c.minPrice !== null && <p className="rounded-2xl bg-alert-pale px-4 py-3 font-medium text-alert">このままだと赤字です。{yen(Math.ceil(c.minPrice))}より高く売る必要があります。</p>}
          {block && r.overCapacity && <p className="rounded-2xl bg-wood-pale px-4 py-3 text-wood-dark">作れるのは月{count(v.capacityPerMonth)}個ほどです。月{count(perMonth, 1)}個売るには、増産が必要です。</p>}
          <section className="rounded-3xl bg-card p-5"><h2 className="mb-1 text-xl font-bold">{yen(one.sales)}の行き先</h2><p className="num mb-4 text-[15px] text-ink-soft">{block ? `約${count(v.priceUsd, 0)}ドル` : '1点あたり'}</p><SplitChart split={one} names={{ maker: block ? '製造元' : '職人・持ち主', ...names }} /></section>
          <section className="rounded-3xl bg-card p-5"><h2 className="text-xl font-bold">毎月使うお金</h2><p className="num mb-4 text-[28px] font-bold">{yen(spend.reduce((a, [, x]) => a + x, 0))}</p>
            <ul className="num space-y-3">{spend.map(([l, x]) => <li key={l}><p className="flex justify-between text-[15px]"><span>{l}</span><b>{yen(x)}</b></p><span aria-hidden="true" className="mt-1 block h-2.5 rounded-full bg-wood" style={{ width: `${(x / most) * 100}%`, minWidth: x > 0 ? 6 : 0 }} /></li>)}</ul></section>
          <section className="rounded-3xl bg-card p-5"><h2 className="text-xl font-bold">1人{yen(target)}まで</h2><p className="mt-1 text-[15px] text-ink-soft">ブロックと家具を合わせた場合</p>
            <dl className="num mt-3 space-y-2">{([[names.b, r.b], [names.a, r.a]] as const).map(([n, p]) => <div key={n} className="flex items-baseline justify-between"><dt>{n}</dt><dd className="text-xl font-bold">{p.years === null ? 'このままでは届かない' : `約${count(p.years, 1)}年`}</dd></div>)}</dl></section>
          <div className="grid grid-cols-2 gap-3"><button className="btn-main min-h-[52px]" disabled={busy || !dirty} onClick={save}>{busy ? '保存中…' : 'この数字を保存'}</button><LineButtons text={lineText} />{dirty && <button className="btn-text col-span-2 justify-center" onClick={() => { setV(start()); setDirty(false); }}>元の数字に戻す</button>}</div>
          <ErrorText>{error}</ErrorText>
          <p className="text-sm text-ink-soft">数字はすべて試算用で、決まったものではありません。税金は引いていません。</p>
          <Link href="/simulator/" className="btn-text">くわしい試算を開く</Link>
        </div>
      </div>
    </div>
  );
}
