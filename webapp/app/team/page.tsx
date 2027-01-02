'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Scene, type ArtName } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import { ImportFile } from '@/components/Shell';
import { StepArt } from '@/components/StepArt';
import TaskRow from '@/components/TaskRow';
import { Bar } from '@/components/ui';
import { isAfter, roadmap } from '@/lib/road';
import { useItems, useStore, useToggleTask } from '@/lib/store';
import { wantsIt, wantsNews, type Answer } from '@/lib/survey';

const GOAL = 100; // 木材屋さんとの打ち合わせまでに集めたい、案内を希望する人の数

/** 管理者ページのホーム。今どこで、次に何をするかと、各ページの入口だけを置く */
export default function Home() {
  const s = useStore();
  const { listAnswers } = s;
  const sections = useItems('section'), tasks = useItems('task');
  const decisions = useItems('decision').filter((d) => d.data.status !== '決定済み').length;
  const questions = useItems('question').filter((q) => q.data.status === '未回答').length;
  const [answers, setAnswers] = useState<Answer[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { listAnswers().then(setAnswers, () => setFailed(true)); }, [listAnswers]);
  const { toggle, busy } = useToggleTask();
  const form = useForm();
  const { steps, now } = roadmap(sections, tasks);
  const main = steps.filter((x) => !isAfter(x.step)).length, here = steps[now];
  const left = tasks.filter((t) => t.data.status !== '完了');
  const next = [...left].sort((a, b) => (a.data.due || '9').localeCompare(b.data.due || '9')).slice(0, 5);
  const count = (f: (a: Answer) => boolean) => answers?.filter(f).length ?? 0;
  const news = count(wantsNews);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header className="flex items-end justify-between gap-3">
        <div><p className="text-[15px] font-bold tracking-[.22em] text-wood">BLOCKY</p><h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-5xl">管理者ページ</h1></div>
        <p className="shrink-0 pb-1 text-[14px] text-ink-soft">{s.editor ? `${s.editor.name}さん・編集できます` : <button className="btn-text !text-[14px]" onClick={() => s.setLoginOpen(true)}>編集する</button>}</p>
      </header>

      {!steps.length && <section className="panel space-y-3"><h2 className="text-xl font-bold">データを追加してください</h2><ImportFile /></section>}

      {here && (
        <section aria-label="現在地" className="!mt-6">
          <Link href="/roadmap/" className="block overflow-hidden rounded-3xl border-[3px] border-wood bg-white">
            <span className="flex items-stretch"><StepArt title={here.step.data.title} className="h-auto w-[116px] shrink-0 sm:w-[200px]" />
              <span className="min-w-0 grow px-4 py-4 sm:py-7"><span className="inline-block rounded-full bg-wood px-2.5 text-xs font-bold leading-6 text-white">現在地</span><span className="num ml-2 text-[14px] text-ink-soft">{now < main ? `${now + 1}／${main}ステップ` : '販売を始めたあと'}</span>
                <span className="mt-1 block text-[20px] font-bold leading-snug sm:text-[28px]">{here.step.data.title}</span><span className="num block text-[15px] font-medium text-wood-dark">{here.when || '時期は未定'}</span></span></span>
            <span className="flex min-h-[46px] items-center justify-between border-t border-line px-4 text-[15px] font-medium text-forest-mid">ロードマップを見る<span aria-hidden="true">›</span></span>
          </Link>
        </section>
      )}

      <section>
        <Title href="/voices/" more="結果を見る">アンケート</Title>
        <Link href="/voices/" className="block rounded-3xl bg-card p-5">
          {failed ? <span className="text-[15px] text-ink-soft">読み込めませんでした。押すと、結果のページを開きます。</span> : <>
            <span className="num grid grid-cols-3 text-center">{([['回答', answers?.length], ['欲しい', count(wantsIt)], ['案内を希望', news]] as const).map(([l, v]) => <span key={l} className="flex flex-col-reverse"><span className="text-[13px] text-ink-soft">{l}</span><span className="text-[32px] font-bold leading-tight">{answers ? v : '–'}<span className="ml-0.5 text-[15px] font-medium">人</span></span></span>)}</span>
            <span className="mt-4 block"><Bar value={Math.min(100, (news / GOAL) * 100)} label="案内を希望する人の目標" /></span>
            <span className="num mt-2 block text-[14px] text-ink-soft">案内を希望する人の目標は{GOAL}人{news < GOAL ? `。あと${GOAL - news}人` : '。達成しました'}</span>
          </>}
        </Link>
      </section>

      {tasks.length > 0 && (
        <section>
          <Title href="/tasks/" more="全部見る">次にやること<span className="num ml-2 text-[15px] font-medium text-ink-soft">残り{left.length}件</span></Title>
          {next.length ? <ul className="group-list">{next.map((t) => <TaskRow key={t.id} task={t} busy={busy === t.id} onToggle={() => toggle(t)} onOpen={() => form.open({ kind: 'task', item: t })} />)}</ul> : <p className="panel text-[15px]">やることは、すべて終わっています。</p>}
        </section>
      )}

      <nav aria-label="よく使うページ">
        <Title href="/more/" more="メニュー">よく使うページ</Title>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {([['/', '販売サイト', 'お客さんと同じ画面', 'store'], ['/voices/#share', 'アンケートのURL', 'QRコードも', 'phone'], ['/decisions/', '決めること', `残り${decisions}件`, 'contract'], ['/questions/', '質問', `未回答${questions}件`, 'question'], ['/meeting/', '打ち合わせ', '見ながら話す', 'talk'], ['/money/', 'お金の試算', '値段と利益', 'money']] as [string, string, string, ArtName][]).map(([href, l, sub, art]) => (
            <Link key={href} href={href} target={href === '/' ? '_blank' : undefined} className="overflow-hidden rounded-2xl bg-card hover:bg-forest-pale"><Scene name={art} className="h-[92px] w-full sm:h-[150px]" /><span className="block px-3.5 py-3"><span className="block text-[16px] font-bold leading-snug">{l}</span><span className="num block text-[13px] text-ink-soft">{sub}</span></span></Link>))}
        </div>
      </nav>
      {form.node}
    </div>
  );
}

const Title = ({ href, more, children }: { href: string; more: string; children: React.ReactNode }) => <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-[22px] font-bold">{children}</h2><Link href={href} className="btn-text shrink-0">{more} ›</Link></div>;
