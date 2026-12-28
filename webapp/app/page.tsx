'use client';

import Link from 'next/link';
import { Scene } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import People from '@/components/People';
import { Photo, photoFor } from '@/components/Photo';
import { ImportFile } from '@/components/Shell';
import { Badge, Bar, Lines, parseBlocks } from '@/components/ui';
import type { Item } from '@/lib/kinds';
import { useItems } from '@/lib/store';

const Head = ({ n, title, sub }: { n: number; title: string; sub?: string }) => <div className="mb-5"><p className="num mb-1 text-[15px] font-bold text-wood">{n}</p><h2 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h2>{sub && <p className="mt-2 text-[17px] text-ink-soft">{sub}</p>}</div>;

export default function Plan() {
  const sections = useItems('section');
  const tasks = useItems('task');
  const decisions = useItems('decision').filter((d) => d.data.status !== '決定済み').length;
  const questions = useItems('question').filter((q) => q.data.status === '未回答').length;
  const form = useForm();
  const about = sections.find((s) => s.data.page === 'about');
  const visions = sections.filter((s) => s.data.page === 'vision');
  const steps = sections.filter((s) => s.data.page === 'step').map((s) => {
    const mine = s.data.tab ? tasks.filter((t) => t.data.category === s.data.tab) : [];
    const done = mine.filter((t) => t.data.status === '完了').length;
    return { s, all: mine.length, done, finished: mine.length > 0 && done === mine.length, blocks: parseBlocks(s.data.body) };
  });
  const now = steps.findIndex((x) => !x.finished);
  const edit = (item: Item<'section'>) => <button className="btn-text ml-auto shrink-0" onClick={() => form.open({ kind: 'section', item })}>編集</button>;

  return (
    <div className="mx-auto max-w-4xl space-y-16">
      <header className="-mx-4 -mt-1 overflow-hidden text-center sm:mx-0">
        <p className="pt-3 text-[15px] font-bold tracking-[.22em] text-wood">BLOCKY</p>
        <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-6xl">From Akita<br />to the World.</h1>
        <Photo name="hero" eager className="aspect-[16/10] w-full sm:aspect-[16/8]" />
      </header>

      {!about && !steps.length && <section className="panel space-y-3"><h2 className="text-xl font-bold">計画のデータを追加してください</h2><p>新しい blocky-seed.json を選ぶと、この下に「めざす姿」と「ステップ」が表示されます。今あるデータは変わりません。</p><ImportFile /></section>}

      {about && (
        <section>
          <Head n={1} title="これは何？" />
          <p className="text-[22px] font-bold leading-relaxed sm:text-2xl">{about.data.title}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {parseBlocks(about.data.body).map((b, i) => <div key={i} className="flex items-center gap-4 overflow-hidden rounded-3xl bg-card sm:block"><Photo name={photoFor(b.heading)} className="aspect-square w-[38%] shrink-0 sm:aspect-[4/3] sm:w-full" /><div className="py-3 pr-4 sm:p-5"><h3 className="text-lg font-bold">{b.heading}</h3><div className="text-[15px] text-ink-soft"><Lines lines={b.lines} /></div></div></div>)}
          </div>
          <div className="flex">{edit(about)}</div>
        </section>
      )}

      {visions.length > 0 && (
        <section>
          <Head n={2} title="めざす姿" sub="まだぼんやりした理想です。絵を見ながら話して、書きかえていきます。" />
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

      <section><Head n={3} title="ふたりがやること" /><People /></section>

      {steps.length > 0 && (
        <section>
          <Head n={4} title="進む順番" sub="点を上から順に進みます。" />
          <ol>
            {steps.map(({ s, all, done, finished, blocks }, i) => {
              const isNow = i === now;
              return (
                <li key={s.id} className="relative pb-10 pl-14 last:pb-0 sm:pl-20">
                  {i < steps.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[19px] top-5 w-[3px] sm:left-[27px] ${finished ? 'bg-wood' : 'bg-[repeating-linear-gradient(#d9c3a8_0_8px,transparent_8px_15px)]'}`} />}
                  <span aria-hidden="true" className={`num absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold sm:h-14 sm:w-14 sm:text-2xl ${finished || isNow ? 'bg-wood text-white' : 'border-[3px] border-[#d9c3a8] bg-white text-wood-dark'} ${isNow ? 'ring-[6px] ring-forest-pale' : ''}`}>{finished ? '✓' : i + 1}</span>
                  <div className="flex items-center gap-2 text-[15px] font-bold text-wood">ステップ{i + 1}{isNow && <span className="rounded-full bg-wood px-2.5 text-xs leading-6 text-white">いまここ</span>}{edit(s)}</div>
                  <h3 className="text-[22px] font-bold leading-snug sm:text-[26px]">{s.data.title}</h3>
                  <dl className="mt-3 space-y-3 rounded-3xl bg-card p-5">
                    {blocks.filter((b) => b.heading).map((b) => <div key={b.heading}><dt className={`text-sm font-bold ${/なぜ/.test(b.heading) ? 'text-wood' : 'text-ink-soft'}`}>{b.heading}</dt><dd className="text-[17px] leading-relaxed"><Lines lines={b.lines} /></dd></div>)}
                    {all > 0 && <div><Bar value={(done / all) * 100} label={`ステップ${i + 1}の進み具合`} /><Link href={`/tasks/?cat=${encodeURIComponent(s.data.tab)}`} className="btn-text num -mb-2">やること {all}件中{done}件完了</Link></div>}
                  </dl>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <nav aria-label="話し合うこと" className="grid grid-cols-3 gap-3">
        {([['/meeting/', '打ち合わせ', 'talk', ''], ['/decisions/', '決めること', 'contract', `${decisions}件`], ['/questions/', '質問', 'question', `${questions}件`]] as const).map(([href, l, art, n]) => <Link key={href} href={href} className="relative overflow-hidden rounded-2xl bg-card text-center hover:bg-forest-pale"><Scene name={art} className="h-[84px] w-full" />{n && <span className="num absolute right-2 top-2 rounded-full bg-sun px-2 text-xs font-bold leading-6 text-white">{n}</span>}<span className="flex min-h-[44px] items-center justify-center px-1 text-[15px] font-medium">{l}</span></Link>)}
      </nav>
      {form.node}
    </div>
  );
}
