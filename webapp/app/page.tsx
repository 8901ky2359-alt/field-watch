'use client';

import Link from 'next/link';
import { useForm } from '@/components/ItemForm';
import TaskRow, { dueText } from '@/components/TaskRow';
import { Bar, Right } from '@/components/ui';
import { byUrgency, peopleOf } from '@/lib/format';
import { useItems, useToggleTask } from '@/lib/store';

export default function Home() {
  const tasks = useItems('task');
  const goal = useItems('goal')[0]?.data;
  const members = useItems('member');
  const decisions = useItems('decision').filter((d) => d.data.status !== '決定済み').length;
  const questions = useItems('question').filter((q) => q.data.status === '未回答').length;
  const { toggle, busy } = useToggleTask();
  const form = useForm();

  // 期限が近い順。期限のないものは最後
  const open = tasks.filter((t) => t.data.status !== '完了').sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999') || byUrgency(a, b));
  const done = tasks.length - open.length;
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const people = [goal?.partnerA, goal?.partnerB].filter((n): n is string => !!n).map((name) => {
    const mine = tasks.filter((t) => peopleOf(t.data.assignee).includes(name));
    return { name, all: mine.length, done: mine.filter((t) => t.data.status === '完了').length, next: open.find((t) => peopleOf(t.data.assignee).includes(name)), role: members.find((m) => m.data.name.startsWith(name))?.data.role };
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="relative h-[190px] overflow-hidden rounded-3xl sm:h-[260px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero.svg" alt="朝日がのぼる秋田杉の森と、木のヨガブロック" className="absolute inset-0 h-full w-full object-cover object-[60%_72%]" />
        <h1 className="absolute left-5 top-4 text-[24px] font-bold leading-tight tracking-tight text-forest-dark sm:left-8 sm:top-7 sm:text-4xl">From Akita<br />to the World.</h1>
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between px-1"><h2 className="text-[22px] font-bold">次にやること</h2><Link href="/tasks/" className="btn-text">すべて見る</Link></div>
        <ul className="group-list">
          {open.slice(0, 3).map((t) => <TaskRow key={t.id} task={t} busy={busy === t.id} onToggle={() => toggle(t)} onOpen={() => form.open({ kind: 'task', item: t })} />)}
          {!open.length && <li className="p-5 text-ink-soft">すべて終わりました。</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 px-1 text-[22px] font-bold">みんなの進み具合</h2>
        <div className="group-list">
          <div className="p-4"><p className="num mb-2 flex items-baseline justify-between"><span className="font-medium">全体</span><span><b className="text-2xl">{rate}</b>%</span></p><Bar value={rate} label="全体の進み具合" /><p className="num mt-2 text-[15px] text-ink-soft">{tasks.length}件のうち{done}件が完了</p></div>
          {people.map((p) => (
            <Link key={p.name} href={`/tasks/?who=${encodeURIComponent(p.name)}`} className="flex items-center gap-4 p-4 hover:bg-paper">
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest-pale text-lg font-bold text-forest">{p.name[0]}</span>
              <span className="min-w-0 grow">
                <span className="num flex items-baseline justify-between gap-2"><b className="text-[17px]">{p.name}</b><span className="text-[15px] text-ink-soft">{p.done} / {p.all}件</span></span>
                {p.role && <span className="block text-[13px] text-ink-soft">{p.role}</span>}
                {p.next && <span className="mt-1 block text-[15px]">次は「{p.next.data.title}」<span className="whitespace-nowrap text-ink-soft"> {dueText(p.next.data.due)}</span></span>}
              </span>
              <Right />
            </Link>
          ))}
        </div>
      </section>

      <nav aria-label="話し合うこと" className="group-list">
        {([['/meeting/', '打ち合わせを始める', ''], ['/decisions/', '決めること', `${decisions}件`], ['/questions/', '答えを待っている質問', `${questions}件`]] as const).map(([href, l, n]) => <Link key={href} href={href} className="flex min-h-[54px] items-center gap-3 px-4 text-[17px] hover:bg-paper"><span className="grow">{l}</span><span className="num text-ink-soft">{n}</span><Right /></Link>)}
      </nav>
      {form.node}
    </div>
  );
}
