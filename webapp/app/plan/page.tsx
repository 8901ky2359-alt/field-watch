'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import SectionView from '@/components/SectionView';
import { Empty, PageHead } from '@/components/ui';
import { useItems } from '@/lib/store';

export default function Plan() {
  const all = useItems('section').filter((s) => s.data.page === 'plan');
  const form = useForm();
  const tabs = [...new Set(all.map((s) => s.data.tab || 'その他'))];
  const [picked, setTab] = useState('');
  const tab = tabs.includes(picked) ? picked : tabs[0];
  const list = all.filter((s) => (s.data.tab || 'その他') === tab);
  return (
    <>
      <PageHead title="事業計画" lead="「仮」「未確認」と付いた内容は、まだ決まっていません。"><button className="btn" onClick={() => form.open({ kind: 'section', preset: { page: 'plan', tab, order: 900 } })}>項目を追加</button></PageHead>
      <div className="-mx-4 mb-5 flex gap-x-6 overflow-x-auto border-b px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:mb-7 border-line" role="group" aria-label="事業計画の分類">
        {tabs.map((t) => <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)} className={`min-h-[46px] shrink-0 border-b-[3px] text-[15px] ${t === tab ? 'border-wood font-bold text-forest' : 'border-transparent text-ink-soft hover:text-ink'}`}>{t}</button>)}
      </div>
      {!list.length && <Empty>まだ内容がありません。</Empty>}
      <div className="space-y-8">{list.map((s) => <SectionView key={s.id} item={s} onEdit={() => form.open({ kind: 'section', item: s })} />)}</div>
      {form.node}
    </>
  );
}
