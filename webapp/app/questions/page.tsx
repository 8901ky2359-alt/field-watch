'use client';

import Link from 'next/link';
import { useState } from 'react';
import { artFor, Thumb } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import { AddButton, Badge, Empty, LineButtons, Lines, PageHead } from '@/components/ui';
import { day, stamp, today } from '@/lib/format';
import type { Question } from '@/lib/kinds';
import { useItems, useStore } from '@/lib/store';

const text = (q: Question) => `【BLOCKY 質問】${q.to ? `${q.to}さんへ` : ''}\n${q.title}${q.body && `\n\n${q.body}`}${q.due && `\n\n${day(q.due)}までにお願いします。`}${q.answer && `\n\n■回答\n${q.answer}`}\n\n${location.origin}/questions/`;

export default function Questions() {
  const all = useItems('question');
  const { editor } = useStore();
  const form = useForm();
  const [tab, setTab] = useState<'未回答' | '回答済み'>('未回答');
  const list = all.filter((q) => q.data.status === tab).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <PageHead title="質問" art="question"><AddButton onClick={() => form.open({ kind: 'question', preset: { from: editor?.name ?? '' } })}>質問する</AddButton></PageHead>
      <div className="chips mb-4" role="group" aria-label="状態で絞り込み">{(['未回答', '回答済み'] as const).map((s) => <button key={s} aria-pressed={tab === s} className={tab === s ? 'btn-main px-4' : 'btn'} onClick={() => setTab(s)}>{s} {all.filter((q) => q.data.status === s).length}</button>)}</div>
      {!list.length && <Empty>{tab === '未回答' ? '答えを待っている質問はありません。' : '回答済みの質問はまだありません。'}</Empty>}
      <ul className="space-y-4">
        {list.map((q) => (
          <li key={q.id} className="panel">
            <div className="flex items-start gap-3"><Thumb name={artFor(q.data.title, 'question')} className="h-14 w-14 rounded-xl" /><h2 className="grow text-[17px] font-bold">{q.data.title}</h2><Badge>{q.data.status}</Badge></div>
            <p className={`mt-1 text-sm ${q.data.due && q.data.due < today() && !q.data.answer ? 'text-alert' : 'text-ink-soft'}`}>{q.data.from || '匿名'} → {q.data.to || 'みんな'}{q.data.due && `　${day(q.data.due)}まで`}</p>
            {q.data.body && <div className="mt-2 line-clamp-2"><Lines lines={q.data.body.split('\n')} /></div>}
            {q.data.answer && <div className="mt-3 rounded bg-forest-pale px-4 py-3"><h3 className="text-sm font-bold text-forest">回答</h3><Lines lines={q.data.answer.split('\n')} /></div>}
            <div className="mt-3 flex flex-wrap items-center gap-2 max-sm:[&>.btn]:grow">
              <span className="num mr-auto text-xs max-sm:basis-full text-ink-soft">更新 {stamp(q.updatedAt)}</span>
              <Link className="btn" href={`/write/?about=${q.id}`}>文章をつくる</Link>
              <LineButtons text={() => text(q.data)} />
              <button className={q.data.answer ? 'btn' : 'btn-main max-sm:order-first max-sm:basis-full'} onClick={() => form.open({ kind: 'question', item: q, set: q.data.answer ? {} : { status: '回答済み' } })}>{q.data.answer ? '編集する' : '回答する'}</button>
            </div>
          </li>
        ))}
      </ul>
      {form.node}
    </>
  );
}
