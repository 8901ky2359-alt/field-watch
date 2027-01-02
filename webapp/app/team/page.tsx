'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Scene } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import People from '@/components/People';
import { Photo, photoFor } from '@/components/Photo';
import { ImportFile } from '@/components/Shell';
import { StepArt } from '@/components/StepArt';
import TaskRow, { dueText } from '@/components/TaskRow';
import { Badge, Bar, LineButtons, Lines, parseBlocks } from '@/components/ui';
import type { Item } from '@/lib/kinds';
import { isAfter, roadmap } from '@/lib/road';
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
  const main = steps.filter((s) => !isAfter(s.step)).length;
  const num = (i: number) => (i < 20 ? String.fromCharCode(0x2460 + i) : `${i + 1}.`);
  // 済んだこと → 現在地 → これからやること → 販売を始めたあと
  const placeOf = (i: number) => (i === now ? '現在地' : now < 0 || i < now ? '済んだこと' : isAfter(steps[i].step) ? '販売を始めたあと' : 'これからやること');
  const groups: { name: string; from: number; list: typeof steps }[] = [];
  steps.forEach((s, i) => { const name = placeOf(i), last = groups.at(-1); if (last?.name === name) last.list.push(s); else groups.push({ name, from: i, list: [s] }); });
  const lineText = () => `【BLOCKY 販売スタートまでの流れ】\n${groups.filter((g) => g.name !== '販売を始めたあと').map((g) => `\n【${g.name}】\n${g.list.map(({ step, when, finished }, k) => `${num(g.from + k)} ${step.data.title}${when && !finished ? `（${when}）` : ''}`).join('\n')}`).join('\n')}${next ? `\n\n次にやること：${next.data.title}（${next.data.assignee || '担当なし'}）` : ''}\n\n時期はまだ案です。\n${location.origin}/`;
  const edit = (item: Item<'section'>) => <button className="btn-text ml-auto shrink-0" onClick={() => form.open({ kind: 'section', item })}>編集</button>;

  return (
    <div className="mx-auto max-w-4xl space-y-16">
      <header>
        <Photo name="hero" eager className="-mx-4 -mt-5 aspect-[16/8] w-[calc(100%+2rem)] max-w-none sm:mx-0 sm:mt-0 sm:aspect-[16/6] sm:w-full" />
        <p className="text-[15px] font-bold tracking-[.22em] text-wood">BLOCKY</p>
        <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">ロードマップ</h1>
        {steps.length > 0 && <>
          <div className="mt-4"><Bar value={all ? (done / all) * 100 : 0} label="全体の進み具合" /></div>
          <p className="num mt-2 text-[15px] text-ink-soft">{now < 0 ? '全部終わりました' : now < main ? `${main}ステップ中の${now + 1}つ目` : '販売を始めたあと'}・やること{all}件中{done}件完了</p>
          {next && <button className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-forest p-4 text-left text-white" onClick={() => form.open({ kind: 'task', item: next })}><span className="min-w-0 grow"><span className="block text-sm text-white/85">次にやること</span><span className="block text-[19px] font-bold leading-snug">{next.data.title}</span><span className="block text-[15px] text-white/85">{next.data.assignee || '担当なし'}　{dueText(next.data.due)}</span></span><span aria-hidden="true" className="text-2xl">›</span></button>}
        </>}
      </header>

      {!steps.length && <section className="panel space-y-3"><h2 className="text-xl font-bold">ロードマップのデータを追加してください</h2><p>受け取ったデータファイルを選ぶと、ここにロードマップが表示されます。自分たちで書きかえた内容は残ります。</p><ImportFile /></section>}

      {steps.length > 0 && (
        <section aria-label="ロードマップ" className="!mt-10">
          {groups.map((g) => (
            <div key={`${g.name}${g.from}`} className="mt-9 first:mt-0">
              <h2 className="mb-3 text-[21px] font-bold text-forest sm:text-2xl">{g.name}</h2>
              <ol className="space-y-3 sm:space-y-4">
                {g.list.map(({ step: s, tasks: ts, done: d, when, finished }, k) => {
                  const i = g.from + k, isNow = i === now, isOpen = open.includes(s.id), after = isAfter(s);
                  const blocks = parseBlocks(s.data.body);
                  const what = blocks.find((b) => !b.heading)?.lines ?? [];
                  return (
                    <li key={s.id} className="relative pl-11 sm:pl-20">
                      {k < g.list.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-[42px] h-full border-l-[3px] border-dotted border-[#d9c3a8] sm:left-[26px] sm:top-[60px]" />}
                      <span aria-hidden="true" className={`num absolute left-0 top-[26px] z-10 flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-bold sm:top-[34px] sm:h-14 sm:w-14 sm:text-2xl ${isNow ? 'bg-wood text-white ring-[5px] ring-forest-pale' : finished ? 'bg-[#d9c3a8] text-forest' : 'border-[3px] border-[#d9c3a8] bg-white text-forest'}`}>{after ? '' : i + 1}</span>
                      <div className={`overflow-hidden rounded-2xl ${isNow ? 'bg-white ring-[3px] ring-wood' : 'bg-card'}`}>
                        <button aria-expanded={isOpen} aria-controls={`step-${s.id}`} className="flex min-h-[84px] w-full items-stretch text-left sm:min-h-[124px]" onClick={() => flip(s.id)}>
                          <StepArt title={s.data.title} className="h-auto w-[104px] shrink-0 sm:w-[176px]" />
                          <span className="flex min-w-0 grow flex-col justify-center py-2.5 pl-3 sm:pl-6"><span className="text-[17px] font-bold leading-snug sm:text-[24px]">{!after && <span className="sr-only">{i + 1}. </span>}{s.data.title}</span>
                            <span className="num mt-0.5 text-[14px] font-medium text-wood-dark sm:text-[17px]">{finished ? <span className="text-ink-soft">完了</span> : <>{isNow && <span className="mr-2 inline-block rounded-full bg-wood px-2.5 text-xs font-bold leading-6 text-white">現在地</span>}{when || '時期は未定'}</>}</span></span>
                          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="#a8672a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`mx-2.5 shrink-0 self-center transition-transform ${isOpen ? 'rotate-180' : ''}`}><path d="M4 7l6 6 6-6" /></svg>
                        </button>
                        {isOpen && (
                          <div id={`step-${s.id}`} className="space-y-3 border-t border-line px-3 pb-2 pt-4 sm:px-6">
                            <p className="text-[16px] leading-relaxed">{what.join(' ')}</p>
                            {blocks.filter((b) => b.heading && !/できたら/.test(b.heading)).map((b) => <div key={b.heading} className={/なぜ/.test(b.heading) ? 'border-l-4 border-wood pl-3' : 'rounded-2xl bg-wood-pale p-4'}><h3 className="text-sm font-bold text-wood-dark">{b.heading}</h3><div className="text-[16px] leading-relaxed"><Lines lines={b.lines} /></div></div>)}
                            <p className="num text-[15px] font-bold">やること {ts.length}件中{d}件完了</p>
                            <ul className="group-list border border-line !bg-white">{ts.map((t) => <TaskRow key={t.id} plain task={t} busy={busy === t.id} onToggle={() => check(t)} onOpen={() => form.open({ kind: 'task', item: t })} />)}</ul>
                            {blocks.filter((b) => /できたら/.test(b.heading)).map((b) => <div key={b.heading} className="flex gap-2 text-[16px]"><b className="shrink-0 text-wood-dark">{b.heading}</b><Lines lines={b.lines} /></div>)}
                            <div className="flex justify-between"><button className="btn-text" onClick={() => form.open({ kind: 'task', preset: { step: s.id } })}>＋ やることを足す</button>{edit(s)}</div>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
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
