'use client';

import { useEffect, useState } from 'react';
import { Thumb } from '@/components/Art';
import { LineButtons, PageHead, Segment, useCopy } from '@/components/ui';
import { peopleOf } from '@/lib/format';
import { useItems, useStore } from '@/lib/store';
import { PURPOSES, prompt, type About } from '@/lib/writing';

export default function Write() {
  const tasks = useItems('task').filter((t) => t.data.status !== '完了').sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999'));
  const decisions = useItems('decision').filter((d) => d.data.status !== '決定済み');
  const questions = useItems('question');
  const goal = useItems('goal')[0]?.data;
  const { editor, items } = useStore();
  const copy = useCopy();
  const [pid, setPid] = useState('request');
  const [picked, setAbout] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  const [mode, setMode] = useState<'文章' | 'Claude用'>('文章');
  const [edited, setEdited] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('about');
    if (!id) return;
    setAbout(id);
    if (id.includes('question')) setPid('maker');
  }, []);

  const p = PURPOSES.find((x) => x.id === pid)!;
  const partners = [goal?.partnerA, goal?.partnerB].filter((n): n is string => !!n);
  // 開いてすぐ文章が出るよう、期限がいちばん近いものを入れておく。お願い・確認は相手の担当、報告は自分の担当から選ぶ
  const mine = (t: (typeof tasks)[number]) => !!editor && peopleOf(t.data.assignee).some((n) => editor.name.startsWith(n));
  const first = tasks.find((t) => (p.id === 'report' ? mine(t) : !mine(t) && partners.includes(t.data.assignee))) ?? tasks[0];
  const aboutId = p.free ? '' : picked ?? (p.inside ? first?.id ?? '' : '');
  const about = items.find((i) => i.id === aboutId && ['task', 'decision', 'question'].includes(i.kind)) as About | undefined;
  const sender = from ?? editor?.name ?? '';
  // 宛先の候補: 質問の相手 → 担当者（社内向けのとき）
  const guess = about?.kind === 'question' ? about.data.to : p.inside && about && 'assignee' in about.data && partners.includes(about.data.assignee) ? about.data.assignee : '';
  const ctx = { to: to ?? (guess && (p.inside ? partners.some((n) => guess.startsWith(n)) : true) ? guess : ''), from: sender, memo, about, brand: 'BLOCKY' };
  const made = mode === '文章' ? p.text(ctx) : prompt(p, ctx);
  const text = edited ?? made;
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setEdited(null); };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title="文章" lead="選ぶだけで、送る文章ができます。" />
      <div className="grid grid-cols-1 gap-6">
        <section>
          <h2 className="mb-2 px-1 text-xl font-bold">1. 何をする？</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PURPOSES.map((x) => <button key={x.id} aria-pressed={x.id === pid} onClick={() => { change(setPid)(x.id); if (!!x.inside !== !!p.inside) setTo(null); }} className={`flex min-h-[68px] items-center gap-2.5 rounded-2xl p-2 text-left text-[15px] font-medium leading-snug ${x.id === pid ? 'bg-forest text-white' : 'bg-white'}`}><Thumb name={x.art} />{x.label}</button>)}
          </div>
        </section>
        <section>
          <h2 className="mb-2 px-1 text-xl font-bold">2. 内容</h2>
          <div className="space-y-4 rounded-2xl bg-white p-4">
            {pid !== 'sns' && <label className="block text-sm text-ink-soft">誰に<input className="field mt-1" list="write-to" placeholder={p.to || '名前'} value={ctx.to} onChange={(e) => change(setTo)(e.target.value)} /></label>}
            <datalist id="write-to">{partners.map((n) => <option key={n} value={n} />)}</datalist>
            {!p.free && <label className="block text-sm text-ink-soft">何について
              <select className="field mt-1" value={about ? aboutId : ''} onChange={(e) => change(setAbout)(e.target.value)}>
                <option value="">選ばない</option>
                {([['やること', tasks], ['決めること', decisions], ['質問', questions]] as [string, About[]][]).map(([l, xs]) => xs.length > 0 && <optgroup key={l} label={l}>{xs.map((x) => <option key={x.id} value={x.id}>{x.data.title}</option>)}</optgroup>)}
                {about && ![...tasks, ...decisions, ...questions].some((x) => x.id === aboutId) && <option value={aboutId}>{about.data.title}</option>}
              </select>
            </label>}
            <label className="block text-sm text-ink-soft">伝えたいこと（なくても大丈夫）<textarea className="field mt-1" rows={2} value={memo} onChange={(e) => change(setMemo)(e.target.value)} /></label>
            {!editor && <label className="block text-sm text-ink-soft">あなたの名前<input className="field mt-1" value={sender} onChange={(e) => change(setFrom)(e.target.value)} /></label>}
          </div>
        </section>
        <section>
          <h2 className="mb-2 px-1 text-xl font-bold">3. できあがり</h2>
          <Segment label="形式" options={[['文章', 'そのまま送る'], ['Claude用', 'Claudeで仕上げる']] as const} value={mode} onChange={(v) => change(setMode)(v)} />
          <textarea aria-label="できあがった文章" className="mt-3 block w-full rounded-2xl border-0 bg-white p-4 text-base leading-relaxed" rows={Math.min(24, Math.max(9, text.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 22), 1)))} value={text} onChange={(e) => setEdited(e.target.value)} />
          <p className="mt-2 px-1 text-sm text-ink-soft">{mode === '文章' ? 'ここで直接書き直せます。送る前に内容を確かめてください。' : 'コピーして、Claudeの入力欄に貼り付けてください。'}{edited !== null && <button className="ml-2 min-h-[44px] font-medium text-forest-mid underline" onClick={() => setEdited(null)}>元に戻す</button>}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {mode === '文章' ? <><button className="btn-main min-h-[52px]" onClick={() => copy(text)}>コピー</button><LineButtons text={() => text} /></>
              : <><button className="btn-main min-h-[52px]" onClick={() => copy(text, 'コピーしました。Claudeに貼り付けてください')}>コピー</button><a className="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claudeを開く</a></>}
          </div>
        </section>
      </div>
    </div>
  );
}
