'use client';

import Link from 'next/link';
import { Scene, Thumb } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import TaskRow from '@/components/TaskRow';
import { Ring } from '@/components/ui';
import { byUrgency, peopleOf } from '@/lib/format';
import { photoUrl } from '@/lib/image';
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
    const me = members.find((m) => m.data.name.startsWith(name));
    const mine = tasks.filter((t) => peopleOf(t.data.assignee).includes(name));
    return { name, all: mine.length, done: mine.filter((t) => t.data.status === '完了').length, role: me?.data.role, photo: me?.data.photos?.[0] };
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="col-span-2 flex items-center gap-5 rounded-2xl bg-white p-4 sm:col-span-1 sm:flex-col sm:text-center"><Ring value={rate} size={104} label="全体の進み具合"><b className="num text-[26px] leading-none">{rate}<span className="text-sm">%</span></b></Ring><p><b className="block text-[17px]">全体</b><span className="num text-[15px] text-ink-soft">{tasks.length}件のうち{done}件が完了</span></p></div>
          {people.map((p) => (
            <Link key={p.name} href={`/tasks/?who=${encodeURIComponent(p.name)}`} className="flex flex-col items-center rounded-2xl bg-white p-4 text-center hover:bg-forest-pale">
              <Ring value={p.all ? (p.done / p.all) * 100 : 0} size={88} label={`${p.name}の進み具合`}>
                {p.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(p.photo)} alt="" className="h-[66px] w-[66px] rounded-full object-cover" /> : <span aria-hidden="true" className="flex h-[66px] w-[66px] items-center justify-center rounded-full bg-forest-pale text-2xl font-bold text-forest">{p.name[0]}</span>}
              </Ring>
              <b className="mt-2 text-[17px]">{p.name}</b>
              {p.role && <span className="text-[13px] leading-snug text-ink-soft">{p.role}</span>}
              <span className="num mt-1 text-[15px]">{p.done} / {p.all}件</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between px-1"><h2 className="text-[22px] font-bold">木が世界へ届くまで</h2><Link href="/flow/" className="btn-text">お金の流れ</Link></div>
        <ol className="grid grid-cols-4 gap-2">
          {([['forest', '秋田の木'], ['craft', '職人がつくる'], ['store', '私たちが売る'], ['globe', '世界へ届く']] as const).map(([art, l]) => <li key={art} className="text-center"><Thumb name={art} className="aspect-square h-auto w-full rounded-2xl" /><span className="mt-1.5 block text-[13px] font-medium leading-snug">{l}</span></li>)}
        </ol>
      </section>

      <nav aria-label="話し合うこと" className="grid grid-cols-3 gap-3">
        {([['/meeting/', '打ち合わせ', 'talk', ''], ['/decisions/', '決めること', 'contract', `${decisions}件`], ['/questions/', '質問', 'question', `${questions}件`]] as const).map(([href, l, art, n]) => <Link key={href} href={href} className="relative overflow-hidden rounded-2xl bg-white text-center hover:bg-forest-pale"><Scene name={art} className="h-[84px] w-full" />{n && <span className="num absolute right-2 top-2 rounded-full bg-sun px-2 text-xs font-bold leading-6 text-white">{n}</span>}<span className="flex min-h-[44px] items-center justify-center px-1 text-[15px] font-medium">{l}</span></Link>)}
      </nav>
      {form.node}
    </div>
  );
}
