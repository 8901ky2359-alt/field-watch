'use client';

import { useId, useState } from 'react';
import { count, yen } from '@/lib/format';
import type { Split } from '@/lib/sim';

// 色覚の違いでも隣同士を見分けられることを検証済みの並び
const COLORS = { maker: '#a8672a', expenses: '#3f6fb0', reserve: '#c9a227', a: '#1f7a55', b: '#8a4f9e' };

/** 1個（1点）売れたときのお金の行き先 */
export function SplitChart({ split, names }: { split: Split; names: { maker: string; a: string; b: string } }) {
  const [hot, setHot] = useState('');
  const parts = [
    ['maker', names.maker, split.maker], ['expenses', '販売・運営経費', split.expenses], ['reserve', '事業積立', split.reserve], ['a', names.a, split.a], ['b', names.b, split.b],
  ] as const;
  if (split.sales <= 0) return <p className="text-sm text-ink-soft">販売価格を入れると表示されます。</p>;
  const pct = (v: number) => `${count((v / split.sales) * 100, 1)}%`;
  return (
    <>
      {split.profit < 0
        ? <p className="rounded bg-alert-pale px-3 py-2 text-sm text-alert">費用が販売価格を{yen(-split.profit)}上回り、赤字になります。</p>
        : (
          <div className="flex h-9 gap-[2px]" aria-hidden="true">
            {parts.filter(([, , v]) => v > 0).map(([k, , v]) => (
              <div key={k} onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot('')} className="min-w-[3px] first:rounded-l last:rounded-r" style={{ flexGrow: v, flexBasis: 0, background: COLORS[k], opacity: hot && hot !== k ? 0.35 : 1 }} />
            ))}
          </div>
        )}
      <table className="num mt-3 w-full text-sm">
        <caption className="sr-only">配分の内訳</caption>
        <tbody>
          {parts.map(([k, l, v]) => (
            <tr key={k} className={hot === k ? 'bg-paper' : ''} onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot('')}>
              <th scope="row" className="py-1 text-left font-normal"><span className="mr-2 inline-block h-3 w-3 rounded-sm align-[-1px]" style={{ background: COLORS[k] }} />{l}</th>
              <td className="whitespace-nowrap text-right">{yen(v)}</td><td className="w-14 text-right text-ink-soft">{pct(v)}</td>
            </tr>
          ))}
          <tr className="border-t border-line font-bold"><th scope="row" className="py-1.5 text-left">販売価格</th><td className="text-right">{yen(split.sales)}</td><td className="text-right">100%</td></tr>
        </tbody>
      </table>
    </>
  );
}

/** 年ごとの累計分配利益と目標 */
export function GrowthChart({ perYear, years, target, names }: { perYear: { a: number; b: number }; years: number; target: number; names: { a: string; b: string } }) {
  const id = useId();
  const n = Math.max(1, Math.min(30, Math.ceil(years)));
  const [at, setAt] = useState<number | null>(null);
  const same = Math.abs(perYear.a - perYear.b) < 0.5;
  const lines = same ? [{ key: 'a' as const, name: `${names.a}・${names.b}（同額）` }] : [{ key: 'a' as const, name: names.a }, { key: 'b' as const, name: names.b }];
  if (Math.min(perYear.a, perYear.b) < 0) return <p className="text-sm text-alert">赤字の条件のため、累計グラフは表示できません。</p>;
  const W = 640, H = 270, L = 58, R = 16, T = 26, B = 30;
  const raw = Math.max(target, perYear.a * n, perYear.b * n) * 1.05;
  const mag = 10 ** Math.floor(Math.log10(raw / 4));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => raw / s <= 4.5)!;
  const max = Math.ceil(raw / step) * step;
  const x = (i: number) => L + ((W - L - R) * i) / n;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const every = Math.ceil(n / 10);
  const points = Array.from({ length: n + 1 }, (_, i) => i);
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(n, Math.round((((e.clientX - r.left) / r.width) * W - L) / ((W - L - R) / n)))));
  };
  const shown = at === null ? n : Math.min(at, n);
  return (
    <figure>
      <figcaption id={id} className="num mb-1 flex flex-wrap gap-x-5 text-sm">
        <span className="font-bold">{shown}年目</span>
        {lines.map((l) => <span key={l.key}><span className="mr-1.5 inline-block h-[3px] w-4 align-middle" style={{ background: COLORS[l.key] }} />{l.name} {yen(perYear[l.key] * shown)}</span>)}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-labelledby={id} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)}>
        {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e5e9e4" /><text x={L - 8} y={y(v) + 5} textAnchor="end" fontSize="14" fill="#55605a">{v ? yen(v).replace('円', '') : '0'}</text></g>
        ))}
        {points.filter((i) => i % every === 0).map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor={i === n ? 'end' : 'middle'} fontSize="14" fill="#55605a">{i}年</text>)}
        <line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke="#1c2420" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x={L + 8} y={y(target) - 7} fontSize="14" fill="#1c2420">1人あたりの目標 {yen(target)}</text>
        <line x1={x(shown)} x2={x(shown)} y1={T} y2={H - B} stroke="#b9c2bb" />
        {lines.map((l) => (
          <g key={l.key}>
            <polyline fill="none" stroke={COLORS[l.key]} strokeWidth="2.5" points={points.map((i) => `${x(i)},${y(perYear[l.key] * i)}`).join(' ')} />
            <circle cx={x(shown)} cy={y(perYear[l.key] * shown)} r="5" fill={COLORS[l.key]} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
      </svg>
    </figure>
  );
}
