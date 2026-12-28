'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Scene } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import People from '@/components/People';
import { Photo, photoFor } from '@/components/Photo';
import { ImportFile } from '@/components/Shell';
import TaskRow, { dueText } from '@/components/TaskRow';
import { Badge, Bar, LineButtons, Lines, parseBlocks } from '@/components/ui';
import type { Item } from '@/lib/kinds';
import { day } from '@/lib/format';
import { roadmap } from '@/lib/road';
import { useItems, useToggleTask } from '@/lib/store';

const Head = ({ title, sub }: { title: string; sub?: string }) => <div className="mb-5"><h2 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h2>{sub && <p className="mt-2 text-[17px] text-ink-soft">{sub}</p>}</div>;

export default function Roadmap() {
  const sections = useItems('section');
  const tasks = useItems('task');
  const decisions = useItems('decision').filter((d) => d.data.status !== '決定済み').length;
  const questions = useItems('question').filter((q) => q.data.status === '未回答').length;
  const form = useForm();
  const about = sections.find((s) => s.data.page === 'about');
  const visions = sections.filter((s) => s.data.page === 'vision');
  const { steps, now } = roadmap(sections, tasks);
  const { toggle, busy } = useToggleTask();
  // 最初は「いまここ」だけ開く。null は、まだ自分で開け閉めしていない状態
  const [opened, setOpened] = useState<string[] | null>(null);
  const open = opened ?? (steps[now] ? [steps[now].step.id] : []);
  const flip = (id: string) => setOpened(open.includes(id) ? open.filter((x) => x !== id) : [...open, id]);
  const all = steps.reduce((n, s) => n + s.tasks.length, 0), done = steps.reduce((n, s) => n + s.done, 0);
  const next = steps[now]?.tasks.find((t) => t.data.status !== '完了');
  const check = (t: Item<'task'>) => { setOpened(open); toggle(t); };
  const lineText = () => `【BLOCKY ロードマップ】\n${steps.map(({ step, tasks: ts, done: d, until, finished }, i) => `${finished ? '✓' : i === now ? '▶' : '・'} ${i + 1}. ${step.data.title}（${d}/${ts.length}件${until && !finished ? `・${day(until)}まで` : ''}）`).join('\n')}${next ? `\n\n次にやること：${next.data.title}（${next.data.assignee || '担当なし'}）` : ''}\n\n${location.origin}/`;
  const edit = (item: Item<'section'>) => <button className="btn-text ml-auto shrink-0" onClick={() => form.open({ kind: 'section', item })}>編集</button>;

  return (
    <div className="mx-auto max-w-4xl space-y-16">
      <header>
        <Photo name="hero" eager className="-mx-4 -mt-5 aspect-[16/8] w-[calc(100%+2rem)] max-w-none sm:mx-0 sm:mt-0 sm:aspect-[16/6] sm:w-full" />
        <p className="text-[15px] font-bold tracking-[.22em] text-wood">BLOCKY</p>
        <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">ロードマップ</h1>
        {steps.length > 0 && <>
          <div className="mt-4"><Bar value={all ? (done / all) * 100 : 0} label="全体の進み具合" /></div>
          <p className="num mt-2 text-[15px] text-ink-soft">{now < 0 ? '全部終わりました' : `${steps.length}ステップ中の${now + 1}つ目`}・やること{all}件中{done}件完了</p>
          {next && <button className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-forest p-4 text-left text-white" onClick={() => form.open({ kind: 'task', item: next })}><span className="min-w-0 grow"><span className="block text-sm text-white/85">次にやること</span><span className="block text-[19px] font-bold leading-snug">{next.data.title}</span><span className="block text-[15px] text-white/85">{next.data.assignee || '担当なし'}　{dueText(next.data.due)}</span></span><span aria-hidden="true" className="text-2xl">›</span></button>}
        </>}
      </header>

      {!steps.length && <section className="panel space-y-3"><h2 className="text-xl font-bold">ロードマップのデータを追加してください</h2><p>新しい blocky-seed.json を選ぶと、ここにロードマップが表示されます。今あるデータは変わりません。</p><ImportFile /></section>}

      {steps.length > 0 && (
        <section aria-label="ロードマップ" className="!mt-10">
          <ol>
            {steps.map(({ step: s, tasks: ts, done: d, until, finished }, i) => {
              const isNow = i === now, isOpen = open.includes(s.id);
              const blocks = parseBlocks(s.data.body);
              const what = blocks.find((b) => !b.heading)?.lines ?? [];
              return (
                <li key={s.id} className="relative pb-7 pl-[52px] last:pb-0 sm:pl-20">
                  {i < steps.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[18px] top-5 w-[3px] sm:left-[27px] ${finished ? 'bg-wood' : 'bg-[repeating-linear-gradient(#d9c3a8_0_8px,transparent_8px_15px)]'}`} />}
                  <span aria-hidden="true" className={`num absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold sm:h-14 sm:w-14 sm:text-2xl ${finished || isNow ? 'bg-wood text-white' : 'border-[3px] border-[#d9c3a8] bg-white text-wood-dark'} ${isNow ? 'ring-[6px] ring-forest-pale' : ''}`}>{finished ? '✓' : i + 1}</span>
                  <button aria-expanded={isOpen} aria-controls={`step-${s.id}`} className="block w-full text-left" onClick={() => flip(s.id)}>
                    <span className="flex min-h-[40px] items-center gap-2"><span className="grow text-[21px] font-bold leading-snug sm:text-[26px]">{s.data.title}</span><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#a8672a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}><path d="M4 7l6 6 6-6" /></svg></span>
                    <span className="block text-[16px] leading-relaxed text-ink-soft">{what.join(' ')}</span>
                    <span className="num mt-1 block text-[15px] font-medium text-wood-dark">{finished ? '完了' : until ? `${day(until)}まで` : '時期は未定'}　{d} / {ts.length}件{isNow && <span className="ml-3 inline-block rounded-full bg-wood px-2.5 text-xs font-bold leading-6 text-white">いまここ</span>}</span>
                  </button>
                  {isOpen && (
                    <div id={`step-${s.id}`} className="mt-3 space-y-3">
                      {blocks.filter((b) => b.heading && !/できたら/.test(b.heading)).map((b) => <div key={b.heading} className={/なぜ/.test(b.heading) ? 'border-l-4 border-wood pl-3' : 'rounded-2xl bg-wood-pale p-4'}><h3 className="text-sm font-bold text-wood-dark">{b.heading}</h3><div className="text-[16px] leading-relaxed"><Lines lines={b.lines} /></div></div>)}
                      <ul className="group-list">{ts.map((t) => <TaskRow key={t.id} plain task={t} busy={busy === t.id} onToggle={() => check(t)} onOpen={() => form.open({ kind: 'task', item: t })} />)}</ul>
                      {blocks.filter((b) => /できたら/.test(b.heading)).map((b) => <div key={b.heading} className="flex gap-2 text-[16px]"><b className="shrink-0 text-wood-dark">{b.heading}</b><Lines lines={b.lines} /></div>)}
                      <div className="flex justify-between"><button className="btn-text" onClick={() => form.open({ kind: 'task', preset: { step: s.id } })}>＋ やることを足す</button>{edit(s)}</div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="mt-6 flex items-center justify-between"><p className="text-sm text-ink-soft">時期はまだ仮の予定です。</p><LineButtons small text={lineText} /></div>
        </section>
      )}

      <section><Head title="ふたりがやること" /><People /></section>

      <nav aria-label="話し合うこと" className="grid grid-cols-3 gap-3">
        {([['/meeting/', '打ち合わせ', 'talk', ''], ['/decisions/', '決めること', 'contract', `${decisions}件`], ['/questions/', '質問', 'question', `${questions}件`]] as const).map(([href, l, art, n]) => <Link key={href} href={href} className="relative overflow-hidden rounded-2xl bg-card text-center hover:bg-forest-pale"><Scene name={art} className="h-[84px] w-full" />{n && <span className="num absolute right-2 top-2 rounded-full bg-sun px-2 text-xs font-bold leading-6 text-white">{n}</span>}<span className="flex min-h-[44px] items-center justify-center px-1 text-[15px] font-medium">{l}</span></Link>)}
      </nav>

      {visions.length > 0 && (
        <section>
          <Head title="めざす姿" sub="まだぼんやりした理想です。絵を見ながら話して、書きかえていきます。" />
          {visions.map((v) => (
            <div key={v.id}>
              <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0" role="group" aria-label="めざす姿の画像" tabIndex={0}>
                {parseBlocks(v.data.body).filter((b) => b.heading).map((b) => <figure key={b.heading} className="w-[86%] shrink-0 snap-start overflow-hidden rounded-3xl bg-card sm:w-auto"><Photo name={photoFor(b.heading)} className="aspect-[4/3] w-full" /><figcaption className="p-5"><h3 className="text-xl font-bold">{b.heading}</h3><div className="mt-1 text-ink-soft"><Lines lines={b.lines} /></div></figcaption></figure>)}
              </div>
              <ul className="mt-6 space-y-3">{parseBlocks(v.data.body).filter((b) => !b.heading).flatMap((b) => b.lines).filter((l) => l.startsWith('- ')).map((l) => <li key={l} className="flex gap-3 text-[18px] font-medium leading-snug"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0"><circle cx="12" cy="12" r="11" fill="#f3e8da" /><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#a8672a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>{l.slice(2)}</li>)}</ul>
              <div className="flex items-center"><Badge>{v.data.certainty}</Badge>{edit(v)}</div>
            </div>
          ))}
        </section>
      )}

      {about && (
        <section>
          <Head title="これは何？" />
          <p className="text-[22px] font-bold leading-relaxed sm:text-2xl">{about.data.title}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {parseBlocks(about.data.body).map((b, i) => <div key={i} className="flex items-center gap-4 overflow-hidden rounded-3xl bg-card sm:block"><Photo name={photoFor(b.heading)} className="aspect-square w-[38%] shrink-0 sm:aspect-[4/3] sm:w-full" /><div className="py-3 pr-4 sm:p-5"><h3 className="text-lg font-bold">{b.heading}</h3><div className="text-[15px] text-ink-soft"><Lines lines={b.lines} /></div></div></div>)}
          </div>
          <div className="flex">{edit(about)}</div>
        </section>
      )}
      {form.node}
    </div>
  );
}
