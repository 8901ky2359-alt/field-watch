'use client';

import { useState } from 'react';
import { artFor, Thumb } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import { Badge, LineButtons, PageHead } from '@/components/ui';
import { byUrgency, day, isoDay, today } from '@/lib/format';
import type { Item } from '@/lib/kinds';
import { useItems, useStore, useToggleTask } from '@/lib/store';

// 初期データの読み込みは「今日の変更」に数えない
const changedToday = (i: Item) => isoDay(new Date(i.updatedAt)) === today() && (i.version > 1 || !i.id.startsWith('seed-'));
const bullets = (xs: string[]) => xs.map((x) => `- ${x}`).join('\n');

export default function MeetingMode() {
  const tasks = useItems('task');
  const decisions = useItems('decision');
  const questions = useItems('question');
  const { editor } = useStore();
  const { toggle, busy } = useToggleTask();
  const form = useForm();
  const [step, setStep] = useState(1);

  const toDecide = decisions.filter((d) => d.data.status !== '決定済み').sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999'));
  const toAnswer = questions.filter((q) => q.data.status === '未回答');
  const toDo = tasks.filter((t) => t.data.status !== '完了').sort(byUrgency);
  const decided = decisions.filter((d) => d.data.status === '決定済み' && changedToday(d));
  const answered = questions.filter((q) => q.data.status === '回答済み' && changedToday(q));
  const finished = tasks.filter((t) => t.data.status === '完了' && changedToday(t));
  const moved = tasks.filter((t) => t.data.status !== '完了' && changedToday(t));
  const results = decided.length + answered.length + finished.length + moved.length;

  const minutes = () => ({
    title: `${day(today())}の打ち合わせ`, date: today(), participants: editor?.name ?? '',
    agenda: bullets([...decided, ...answered].map((i) => i.data.title)),
    decisions: bullets(decided.map((d) => `${d.data.title}：${d.data.result}`)),
    next: bullets(moved.map(({ data: t }) => `${t.title}（${[t.assignee || '担当未定', t.due && `${day(t.due)}まで`].filter(Boolean).join('／')}）`)),
    note: bullets([...finished.map((t) => `完了：${t.data.title}`), ...answered.map((q) => `${q.data.title} → ${q.data.answer}`)]),
  });
  const agendaText = () => `【BLOCKY 打ち合わせの議題】${day(today())}\n\n■決めること\n${toDecide.slice(0, 5).map((d) => `□ ${d.data.title}`).join('\n') || 'なし'}\n\n■答えること\n${toAnswer.slice(0, 5).map((q) => `□ ${q.data.title}`).join('\n') || 'なし'}\n\n■確認すること\n${toDo.slice(0, 8).map((t) => `□ ${t.data.title}（${t.data.assignee || '担当未定'}）`).join('\n') || 'なし'}\n\n${location.href}`;

  const STEPS = [`決める ${toDecide.length}`, `答える ${toAnswer.length}`, '確認する', 'まとめ'];
  const go = (n: number) => { setStep(n); window.scrollTo(0, 0); };
  const Step = ({ n, title, add, children }: { n: number; title: string; add: React.ReactNode; children: React.ReactNode }) => (
    <section className={`panel ${step === n ? '' : 'max-lg:hidden'}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold"><span className="mr-2 text-wood">{n}</span>{title}</h2>{add}</div>
      {children}
    </section>
  );
  return (
    <>
      <PageHead title="打ち合わせ" art="talk"><LineButtons text={agendaText} /></PageHead>
      <div className="sticky top-0 z-10 -mx-4 mb-4 grid grid-cols-4 border-b border-line bg-paper px-2 sm:-mx-8 lg:hidden" role="group" aria-label="打ち合わせの進み方">
        {STEPS.map((l, i) => <button key={i} aria-pressed={step === i + 1} onClick={() => go(i + 1)} className={`min-h-[48px] border-b-[3px] text-[13px] ${step === i + 1 ? 'border-wood font-bold text-forest' : 'border-transparent text-ink-soft'}`}>{l}</button>)}
      </div>
      <div className="lg:space-y-6">
        {Step({ n: 1, title: `決めること（${toDecide.length}件）`, add: <button className="btn-text" onClick={() => form.open({ kind: 'decision' })}>追加</button>, children: (
          <ul className="divide-y divide-line">{toDecide.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 sm:flex-nowrap">
              <Thumb name={artFor(d.data.title)} /><div className="min-w-0 grow basis-[60%] sm:basis-auto"><p className="font-medium">{d.data.title}</p><p className="line-clamp-1 text-sm text-ink-soft">{d.data.detail.replace(/^- /gm, '').replace(/\n/g, '　')}</p></div>
              <span className="mr-auto whitespace-nowrap text-sm text-ink-soft">{d.data.due ? `${day(d.data.due)}まで` : '期限未定'}</span>
              <button className="btn shrink-0" onClick={() => form.open({ kind: 'decision', item: d, set: { status: '決定済み' } })}>決まった</button>
            </li>))}{!toDecide.length && <li className="py-3 text-sm text-ink-soft">すべて決まっています。</li>}</ul>
        ) })}
        {Step({ n: 2, title: `質問に答える（${toAnswer.length}件）`, add: <button className="btn-text" onClick={() => form.open({ kind: 'question', preset: { from: editor?.name ?? '' } })}>追加</button>, children: (
          <ul className="divide-y divide-line">{toAnswer.map((q) => (
            <li key={q.id} className="flex items-center gap-3 py-3"><Thumb name={artFor(q.data.title, 'question')} /><div className="min-w-0 grow"><p className="font-medium">{q.data.title}</p><p className="text-sm text-ink-soft">{q.data.from || '匿名'} → {q.data.to || 'みんな'}</p></div><button className="btn shrink-0" onClick={() => form.open({ kind: 'question', item: q, set: { status: '回答済み' } })}>回答する</button></li>
          ))}{!toAnswer.length && <li className="py-3 text-sm text-ink-soft">答えを待っている質問はありません。</li>}</ul>
        ) })}
        {Step({ n: 3, title: 'やることを確認する', add: <button className="btn-text" onClick={() => form.open({ kind: 'task' })}>追加</button>, children: (
          <ul className="divide-y divide-line">{toDo.slice(0, 12).map((t) => (
            <li key={t.id} className="flex items-center"><label className="flex h-12 w-11 shrink-0 cursor-pointer items-center"><input type="checkbox" className="h-5 w-5 accent-forest" checked={false} disabled={busy === t.id} onChange={() => toggle(t)} aria-label={`${t.data.title}を完了にする`} /></label>
              <button className="min-w-0 grow py-3 text-left hover:bg-paper" onClick={() => form.open({ kind: 'task', item: t })}><span className="block font-medium">{t.data.title}</span><span className="text-sm text-ink-soft">{t.data.assignee || '担当未定'}　{t.data.due ? `${day(t.data.due)}まで` : '期限未定'}</span></button><Thumb name={artFor(t.data.title)} className="h-11 w-11 rounded-xl" /></li>
          ))}{!toDo.length && <li className="py-3 text-sm text-ink-soft">残っているものはありません。</li>}</ul>
        ) })}
        {Step({ n: 4, title: '今日のまとめ', add: null, children: (
          <>
            {results ? <ul className="space-y-2 py-2 text-[15px]">{([['決定済み', decided], ['回答済み', answered], ['完了', finished], ['進行中', moved]] as [string, Item<'task' | 'decision' | 'question'>[]][]).flatMap(([l, xs]) => xs.map((i) => <li key={i.id} className="flex items-start gap-3"><Badge>{l === '進行中' ? '追加・更新' : l}</Badge><span>{i.data.title}</span></li>))}</ul>
              : <p className="py-2 text-sm text-ink-soft">書き込んだ内容がここに集まります。</p>}
            <button className="btn-main mt-3 w-full sm:w-auto" onClick={() => form.open({ kind: 'meeting', preset: minutes() })}>議事録にまとめる</button>
          </>
        ) })}
      </div>
      <div className="mt-4 flex gap-3 lg:hidden">
        {step > 1 && <button className="btn min-h-[52px] grow" onClick={() => go(step - 1)}>戻る</button>}
        {step < 4 && <button className="btn-main min-h-[52px] grow-[2] text-base" onClick={() => go(step + 1)}>次へ：{['', '質問に答える', 'やることを確認', '今日のまとめ'][step]}</button>}
      </div>
      {form.node}
    </>
  );
}
