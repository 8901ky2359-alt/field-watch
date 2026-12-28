'use client';

import { useForm } from '@/components/ItemForm';
import SectionView from '@/components/SectionView';
import { PageHead } from '@/components/ui';
import type { Item } from '@/lib/kinds';
import { useItems } from '@/lib/store';

export default function Org() {
  const members = useItems('member');
  const sections = useItems('section').filter((s) => s.data.page === 'org');
  const form = useForm();
  const of = (g: string) => members.filter((m) => m.data.group === g);
  const Card = ({ m, dark, small }: { m: Item<'member'>; dark?: boolean; small?: boolean }) => (
    <button onClick={() => form.open({ kind: 'member', item: m })} className={`flex h-full w-full flex-col items-stretch justify-start rounded-2xl border text-left ${small ? 'p-3' : 'p-4 sm:p-5'} ${dark ? 'border-forest bg-forest text-white hover:bg-forest-mid' : 'border-line bg-white hover:border-forest/50'}`}>
      <h3 className={small ? 'text-[15px] font-bold leading-snug' : 'text-lg font-bold'}>{m.data.name}</h3>
      {m.data.role && <p className={`text-sm ${dark ? 'text-white/80' : 'text-wood-dark'}`}>{m.data.role}</p>}
      {small ? <p className="mt-1 text-[13px] leading-normal text-ink-soft">{m.data.duties}</p> : m.data.duties && <ul className="mt-3 list-disc space-y-0.5 pl-5 text-[15px]">{m.data.duties.split('\n').filter(Boolean).map((d) => <li key={d}>{d}</li>)}</ul>}
      {m.data.share && <p className={`mt-3 border-t pt-3 text-sm ${dark ? 'border-white/25' : 'border-line'}`}>利益配分：{m.data.share}</p>}
    </button>
  );
  const Stem = () => <div aria-hidden="true" className="mx-auto h-8 w-0.5 bg-wood" />;
  return (
    <>
      <PageHead title="チーム" lead="名前を押すと内容を編集できます。"><button className="btn" onClick={() => form.open({ kind: 'member' })}>メンバーを追加</button></PageHead>
      <div className="mx-auto max-w-4xl">
        <section aria-label="共同事業者" className="rounded-2xl border-2 border-wood p-3 sm:p-5">
          <h2 className="mb-4 text-center font-bold">共同事業者（対等を基本案とし、重要事項は共同決定）</h2>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">{of('core').map((m) => <Card key={m.id} m={m} dark />)}</div>
        </section>
        <Stem />
        <section aria-label="製造"><h2 className="sr-only">製造</h2><div className="grid gap-4">{of('maker').map((m) => <Card key={m.id} m={m} />)}</div></section>
        <Stem />
        <section aria-label="外部パートナー候補" className="rounded-2xl border-2 border-dashed border-[#b9c2bb] p-3 sm:p-5">
          <h2 className="mb-4 text-center font-bold">外部パートナー（将来的な候補）</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{of('external').map((m) => <Card key={m.id} m={m} small />)}</div>
        </section>
      </div>
      <div className="mt-12 space-y-8">{sections.map((s) => <SectionView key={s.id} item={s} onEdit={() => form.open({ kind: 'section', item: s })} />)}</div>
      {form.node}
    </>
  );
}
