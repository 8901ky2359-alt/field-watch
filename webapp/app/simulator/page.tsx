'use client';

import { useEffect, useMemo, useState } from 'react';
import { GrowthChart, SplitChart } from '@/components/Charts';
import { Badge, Bar, ErrorText, Modal, PageHead } from '@/components/ui';
import { count, stamp, yen } from '@/lib/format';
import type { Basis, Item } from '@/lib/kinds';
import { DEFAULTS, requiredSales, simulate, type Values } from '@/lib/sim';
import { SIM_GROUPS } from '@/lib/simFields';
import { useItems, useStore } from '@/lib/store';

const BASES: Basis[] = ['仮定', '見積', '確定', '実績'];
const RATES = [10, 15, 20, 25, 30, 35, 40];

export default function Simulator() {
  const scenarios = useItems('scenario');
  const goal = useItems('goal')[0]?.data;
  const store = useStore();
  const [id, setId] = useState('');
  const picked = scenarios.find((s) => s.id === id) ?? scenarios[0];
  const [text, setText] = useState<Record<string, string>>({});
  const [basis, setBasis] = useState<Partial<Record<keyof Values, Basis>>>({});
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<'結果' | '条件'>('結果');
  const [naming, setNaming] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = (s?: Item<'scenario'>) => {
    setText(Object.fromEntries(Object.entries({ ...DEFAULTS, ...s?.data.values }).map(([k, v]) => [k, String(v)])));
    setBasis(s?.data.basis ?? {}); setDirty(false); setError('');
  };
  // 編集中の数字は、ほかの人の更新で上書きしない
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dirty) load(picked); }, [picked?.id, picked?.version]);

  const values = useMemo(() => {
    const v = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as (keyof Values)[]) { const n = Number(text[k] ?? DEFAULTS[k]); v[k] = Number.isFinite(n) && n >= 0 ? n : 0; }
    return v;
  }, [text]);
  const target = goal?.target || 1e8;
  const names = { a: goal?.partnerA || '共同事業者A', b: goal?.partnerB || '共同事業者B' };
  const r = simulate(values, target);
  const people = [[names.a, r.a], [names.b, r.b]] as const;
  const set = (k: keyof Values, v: string) => { setText((t) => ({ ...t, [k]: v })); setDirty(true); };
  const units = (n: number | null, u: string) => (n === null ? '達成できない条件' : `${count(n)}${u}`);

  async function save(asNew?: string) {
    if (!store.ensureEditor()) return;
    setBusy(true); setError('');
    try {
      const data = { name: asNew ?? picked.data.name, note: asNew ? '' : picked.data.note, order: asNew ? null : picked.data.order, values, basis };
      const saved = asNew ? await store.create('scenario', data) : await store.update(picked, data);
      setId(saved.id); setDirty(false); setNaming(false); store.notify('試算を保存しました');
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  const Rows = ({ rows }: { rows: [string, ...string[]][] }) => (
    <tbody>{rows.map(([l, ...vs]) => <tr key={l} className="border-t border-line"><th scope="row" className="py-2 pr-3 text-left font-normal">{l}</th>{vs.map((v, i) => <td key={i} className="py-2 pl-3 text-right">{v}</td>)}</tr>)}</tbody>
  );

  return (
    <>
      <PageHead title="収益シミュレーター" lead="数字を変えると、その場で計算し直します。価格・配分率・販売数は決定事項ではなく、試算のための数字です。">
        {picked && <button className="btn-main" disabled={!dirty || busy} onClick={() => save()}>{busy ? '保存中…' : '上書き保存'}</button>}
        <button className="btn" onClick={() => { if (store.ensureEditor()) setNaming(true); }}>別名で保存</button>
      </PageHead>
      {error && <div className="mb-4"><ErrorText>{error}</ErrorText></div>}

      <section className="panel mb-6">
        <div className="flex flex-wrap items-end gap-3">
          {scenarios.length > 0 && <label className="min-w-0 grow text-sm sm:max-w-md">試算パターン<select className="field mt-1" value={picked?.id} onChange={(e) => { setId(e.target.value); load(scenarios.find((s) => s.id === e.target.value)); }}>{scenarios.map((s) => <option key={s.id} value={s.id}>{s.data.name}</option>)}</select></label>}
          {dirty && <button className="btn-text" onClick={() => load(picked)}>変更を元に戻す</button>}
        </div>
        {picked?.data.note && <p className="mt-3 text-sm text-ink-soft">{picked.data.note}</p>}
        {picked && <p className="num mt-1 text-xs text-ink-soft">{dirty ? '保存していない変更があります' : `更新 ${stamp(picked.updatedAt)}`}</p>}
      </section>

      <div className="sticky top-0 z-10 -mx-4 mb-4 border-b border-line bg-paper px-4 pb-2 pt-2 sm:-mx-8 sm:px-8 lg:hidden">
        <p className="num mb-2 flex justify-between text-sm"><span>1人あたり <b>{yen(Math.min(r.a.total, r.b.total))}</b></span><span>目標の <b>{count(Math.min(r.a.rate, r.b.rate), 1)}%</b></span></p>
        <div className="grid grid-cols-2 rounded-md border border-line bg-white p-1" role="group" aria-label="表示の切り替え">
          {(['結果', '条件'] as const).map((n) => <button key={n} aria-pressed={view === n} onClick={() => setView(n)} className={`min-h-[44px] rounded text-[15px] ${view === n ? 'bg-forest font-bold text-white' : 'text-ink-soft'}`}>{n === '条件' ? '条件を変える' : n}</button>)}
        </div>
      </div>

      <section className={`${view === '結果' ? '' : 'max-lg:hidden'} mb-6 rounded-md bg-forest p-5 text-white sm:p-7`} aria-label="試算結果のまとめ">
        <dl className="num grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
          {([['月間販売総額', r.monthSales], ['年間販売総額', r.year.sales], [`${count(values.years, 1)}年間の累計販売総額`, r.total.sales], [`${count(values.years, 1)}年間の分配可能利益`, r.total.profit]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-white/75">{l}</dt><dd className="text-xl font-bold sm:text-2xl">{yen(v)}</dd></div>)}
        </dl>
      </section>

      {!r.shareOk && <div className="mb-6"><ErrorText>{`分配率の合計が${count(values.shareA + values.shareB, 2)}%です。合計が100%になるように直してください。`}</ErrorText></div>}
      {r.overCapacity && <p className="mb-6 rounded bg-wood-pale px-4 py-3 text-sm text-wood-dark">月平均{count(r.blocksPerMonth, 0)}個の販売が必要ですが、製造能力は月{count(values.capacityPerMonth)}個です。月{count(r.blocksPerMonth - values.capacityPerMonth, 0)}個分の増産が必要です。</p>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={`panel ${view === '条件' ? '' : 'max-lg:hidden'}`}>
          <h2 className="text-lg font-bold">条件</h2>
          <p className="mt-1 text-sm text-ink-soft">右の欄で「仮定」と「見積・確定・実績」を区別します。</p>
          {SIM_GROUPS.map((g) => (
            <fieldset key={g.title} className="mt-6">
              <legend className="font-bold text-forest">{g.title}</legend>
              {g.note && <p className="text-xs text-ink-soft">{g.note}</p>}
              <div className="mt-2 space-y-2">
                {g.fields.map(([k, l, u]) => {
                  const cost = k === 'unitCost' || k === 'makerPay';
                  const off = cost && (k === 'makerPay') !== !!values.useMakerPay;
                  const name = k === 'shareA' ? `${names.a}の分配率` : k === 'shareB' ? `${names.b}の分配率` : l;
                  return (
                    <div key={k} className={`grid grid-cols-[minmax(0,1fr)_6.5rem_4.75rem] items-center gap-2 text-sm ${off ? 'text-ink-soft' : ''}`}>
                      {cost ? <label className="flex min-h-[44px] items-center gap-2"><input type="radio" name="maker" className="h-4 w-4 accent-forest" checked={!off} onChange={() => set('useMakerPay', k === 'makerPay' ? '1' : '0')} />{name}（{u}）</label> : <label htmlFor={k}>{name}<span className="text-ink-soft">（{u}）</span></label>}
                      <input id={k} aria-label={cost ? name : undefined} type="number" inputMode="decimal" min="0" step="any" className="field num px-2 text-right" value={text[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
                      <select aria-label={`${name}の根拠`} className={`field px-1 lg:text-sm ${(basis[k] ?? '仮定') === '仮定' ? 'bg-wood-pale text-wood-dark' : 'bg-forest-pale text-forest'}`} value={basis[k] ?? '仮定'} onChange={(e) => { setBasis({ ...basis, [k]: e.target.value as Basis }); setDirty(true); }}>{BASES.map((b) => <option key={b}>{b}</option>)}</select>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className={`space-y-4 lg:space-y-6 ${view === '結果' ? '' : 'max-lg:hidden'}`}>
          <section className="panel">
            <h2 className="text-lg font-bold">目標までの条件</h2>
            <div className="mt-4 space-y-4">
              {people.map(([name, p]) => <div key={name}><p className="num mb-1 flex justify-between gap-2 text-sm"><span className="font-medium">{name}</span><span>{yen(p.total)} / {yen(target)}　<b>{count(p.rate, 1)}%</b></span></p><Bar value={p.rate} label={`${name}の目標達成率`} /></div>)}
            </div>
            <div className="mt-5"><GrowthChart perYear={{ a: r.a.perYear, b: r.b.perYear }} years={values.years} target={target} names={names} /></div>
            <div className="overflow-x-auto"><table className="num mt-4 w-full text-sm">
              <thead><tr><th className="sr-only">項目</th>{people.map(([n]) => <th key={n} scope="col" className="pb-2 pl-3 text-right">{n}</th>)}</tr></thead>
              <Rows rows={[
                ['年間の分配利益', ...people.map(([, p]) => yen(p.perYear))],
                [`${count(values.years, 1)}年間の累計`, ...people.map(([, p]) => yen(p.total))],
                ['売上に対する実効分配率', ...people.map(([, p]) => `${count(p.effectivePct, 1)}%`)],
                ['目標達成までの期間', ...people.map(([, p]) => (p.years === null ? '達成できない条件' : `${count(p.years, 1)}年`))],
                ['必要なブロック数（家具が計画どおりの場合）', ...people.map(([, p]) => units(p.blocksWithFurniture, '個'))],
                ['ブロックだけで達成する場合', ...people.map(([, p]) => units(p.blocksOnly, '個'))],
                ['家具だけで達成する場合', ...people.map(([, p]) => units(p.furnitureOnly, '点'))],
              ]} />
            </table></div>
            <p className="mt-3 text-xs text-ink-soft">金額は税引前の分配利益で、税引後の手取りではありません。</p>
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-6 xl:grid-cols-2">
            <section className="panel"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">ブロック1個の内訳</h2><Badge>{basis[values.useMakerPay ? 'makerPay' : 'unitCost'] ?? '仮定'}</Badge></div><SplitChart split={r.block} names={{ maker: '製造元', ...names }} /></section>
            <section className="panel"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">家具1点の内訳</h2><Badge>{basis.ownerPct ?? '仮定'}</Badge></div><SplitChart split={r.furniture} names={{ maker: '木材屋・職人等', ...names }} /></section>
          </div>

          <section className="panel">
            <h2 className="text-lg font-bold">商品別の年間利益</h2>
            <div className="overflow-x-auto"><table className="num mt-2 w-full text-[13px] sm:text-sm">
              <thead><tr><th className="sr-only">項目</th>{['ブロック', '大型家具', '合計'].map((h) => <th key={h} scope="col" className="pb-2 pl-3 text-right">{h}</th>)}</tr></thead>
              <Rows rows={([['販売総額', 'sales'], ['製造元・職人・所有者', 'maker'], ['販売・運営経費', 'expenses'], ['事業積立', 'reserve'], ['分配可能利益', 'profit'], [names.a, 'a'], [names.b, 'b']] as const).map(([l, k]) => [l, yen(r.blockYear[k]), yen(r.furnitureYear[k]), yen(r.year[k])])} />
            </table></div>
          </section>

          <section className="panel">
            <h2 className="text-lg font-bold">分配率ごとに必要な販売総額</h2>
            <p className="mt-1 text-sm text-ink-soft">1人{yen(target)} ÷ 1人あたりの実効分配率</p>
            <table className="num mt-3 w-full text-sm"><thead><tr><th scope="col" className="pb-2 text-left">1人あたりの実効分配率</th><th scope="col" className="pb-2 text-right">必要な累計販売総額</th></tr></thead><Rows rows={RATES.map((p) => [`${p}%`, yen(requiredSales(target, p))])} /></table>
          </section>
        </div>
      </div>
      {naming && (
        <Modal title="別名で保存" onClose={() => setNaming(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(String(new FormData(e.currentTarget).get('name')).trim()); }}>
            <label className="block text-sm font-medium">試算パターンの名前<input name="name" className="field mt-1" required maxLength={200} pattern=".*\S.*" /></label>
            <ErrorText>{error}</ErrorText><button className="btn-main w-full" disabled={busy}>保存する</button>
          </form>
        </Modal>
      )}
    </>
  );
}
