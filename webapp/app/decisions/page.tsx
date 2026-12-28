'use client';

import { useState } from 'react';
import { useForm } from '@/components/ItemForm';
import { AddButton, Badge, Empty, LineButtons, Lines, PageHead } from '@/components/ui';
import { day, stamp, today } from '@/lib/format';
import { DECISION_STATUSES } from '@/lib/kinds';
import { useItems } from '@/lib/store';

export default function Decisions() {
  const all = useItems('decision');
  const form = useForm();
  const [tab, setTab] = useState('');
  const list = all.filter((d) => !tab || d.data.status === tab);
  return (
    <>
      <PageHead title="決めること" lead="重要事項は共同で決め、決まった内容をここに残します。"><LineButtons text={() => `【BLOCKY 決めること】${day(today())}\n${all.filter((d) => d.data.status !== '決定済み').map(({ data: d }) => `□ ${d.title}（${[d.assignee || '担当未定', d.due && `${day(d.due)}まで`].filter(Boolean).join('／')}）`).join('\n')}\n\n${location.href}`} /><AddButton onClick={() => form.open({ kind: 'decision' })}>議題を追加</AddButton></PageHead>
      <div className="chips mb-4" role="group" aria-label="状態で絞り込み">
        {['', ...DECISION_STATUSES].map((s) => <button key={s} aria-pressed={tab === s} className={tab === s ? 'btn-main px-4' : 'btn'} onClick={() => setTab(s)}>{s || 'すべて'} {all.filter((d) => !s || d.data.status === s).length}</button>)}
      </div>
      {!list.length && <Empty>該当する議題はありません。</Empty>}
      <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {list.map((d) => (
          <li key={d.id} className="panel flex flex-col">
            <div className="flex items-start justify-between gap-3"><h2 className="font-bold">{d.data.title}</h2><Badge>{d.data.status}</Badge></div>
            <p className={`mt-1 text-sm ${d.data.due && d.data.due < today() && d.data.status !== '決定済み' ? 'text-alert' : 'text-ink-soft'}`}>{d.data.assignee || '担当未定'}　{d.data.due ? `${day(d.data.due)}まで` : '期限未定'}</p>
            {d.data.detail && <div className="mt-2 max-lg:line-clamp-3 lg:mt-3"><Lines lines={d.data.detail.split('\n')} /></div>}
            {d.data.result && <div className="mt-3 rounded bg-forest-pale px-4 py-3"><h3 className="text-sm font-bold text-forest">決定内容</h3><Lines lines={d.data.result.split('\n')} /></div>}
            <div className="mt-auto flex items-center justify-between pt-1"><span className="num text-xs text-ink-soft">更新 {stamp(d.updatedAt)}</span><button className="btn-text" onClick={() => form.open({ kind: 'decision', item: d })}>編集・履歴</button></div>
          </li>
        ))}
      </ul>
      {form.node}
    </>
  );
}
