'use client';

import Link from 'next/link';
import { SplitChart } from '@/components/Charts';
import { useForm } from '@/components/ItemForm';
import SectionView from '@/components/SectionView';
import { Badge, PageHead } from '@/components/ui';
import { DEFAULTS, simulate } from '@/lib/sim';
import { useItems } from '@/lib/store';

export default function Flow() {
  const sections = useItems('section').filter((s) => s.data.page === 'flow');
  const scenarios = useItems('scenario');
  const goal = useItems('goal')[0]?.data;
  const form = useForm();
  const names = { a: goal?.partnerA || '共同事業者A', b: goal?.partnerB || '共同事業者B' };
  return (
    <>
      <PageHead title="お金と販売の流れ" lead="誰がいくらで作り、どこを通ってお客様に届くか。まだ決まっていない数字には「仮」と付けています。"><button className="btn" onClick={() => form.open({ kind: 'section', preset: { page: 'flow', layout: 'cards', certainty: '仮', order: 900 } })}>項目を追加</button></PageHead>
      <div className="space-y-8">
        {sections.slice(0, 1).map((s) => <SectionView key={s.id} item={s} onEdit={() => form.open({ kind: 'section', item: s })} />)}
        <section className="border-t border-line pt-6">
          <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="text-lg font-bold">ブロック1個が売れたときのお金の行き先</h2><Badge>仮</Badge></div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {scenarios.slice(0, 2).map((s) => <div key={s.id} className="panel"><h3 className="mb-3 font-bold text-forest">{s.data.name}</h3><SplitChart split={simulate({ ...DEFAULTS, ...s.data.values }, goal?.target || 1e8).block} names={{ maker: '製造元', ...names }} /></div>)}
          </div>
          <Link href="/simulator/" className="btn-text mt-2">数字を変えて試算する</Link>
        </section>
        {sections.slice(1).map((s) => <div key={s.id} className="border-t border-line pt-6"><SectionView item={s} onEdit={() => form.open({ kind: 'section', item: s })} /></div>)}
      </div>
      {form.node}
    </>
  );
}
