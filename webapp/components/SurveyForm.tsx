'use client';

import { useEffect, useRef, useState } from 'react';
import { INTENT, PRICE, USE, WOOD } from '@/lib/survey';
import Block3D, { type Wood } from './Block3D';
import WoodPick from './WoodPick';

const DONE = 'blocky-survey-done';
const newId = () => crypto.randomUUID();
const empty = { wood: '', uses: [] as string[], price: '', intent: '', notify: false, name: '', contact: '', website: '' };

export default function SurveyForm() {
  const [show, setShow] = useState<Wood>('rings');
  const [a, setA] = useState(empty);
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState('');
  const id = useRef(''), sending = useRef(false);
  useEffect(() => { try { if (localStorage.getItem(DONE)) setState('done'); } catch { /* 保存できない端末 */ } }, []);
  const set = (v: Partial<typeof empty>) => { setA((x) => ({ ...x, ...v })); setError(''); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const missing = !a.wood ? 'q1' : !a.uses.length ? 'q2' : !a.price ? 'q3' : !a.intent ? 'q4' : a.notify && a.contact.trim().length < 3 ? 'q5' : '';
    if (missing) {
      setError(missing === 'q5' ? 'ご案内を受け取る連絡先を入れてください' : `${missing.slice(1)}番の質問に、まだ答えていません`);
      document.getElementById(missing)?.scrollIntoView({ block: 'center' });
      return;
    }
    sending.current = true; setState('busy');
    id.current ||= newId(); // 送り直しても1件として数える
    try {
      const res = await fetch('/api/survey', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...a, id: id.current, source: new URLSearchParams(location.search).get('from') ?? '' }) });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) throw new Error(body?.message ?? '送れませんでした。もう一度お試しください');
      try { localStorage.setItem(DONE, '1'); } catch { /* 保存できない端末 */ }
      setState('done'); scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof TypeError ? '通信できませんでした。電波を確認して、もう一度お試しください' : (err as Error).message); setState('ask');
    } finally { sending.current = false; }
  }

  if (state === 'done') return (
    <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/block-rings.webp" alt="" className="w-64" />
      <h1 className="mt-4 text-[32px] font-bold leading-tight" role="status">ありがとうございます。</h1>
      <p className="mt-4 text-[17px] text-ink-soft">いただいた声をもとに、値段と形を決めていきます。ご案内を希望された方には、販売が始まるときにご連絡します。</p>
      <button className="btn-text mt-8" onClick={() => { id.current = ''; setA(empty); setState('ask'); scrollTo(0, 0); }}>別の方が答える</button>
    </main>
  );

  return (
    <main className="pb-16">
      <header className="mx-auto max-w-3xl px-5 pt-10 text-center">
        <p className="font-bold tracking-[.18em] text-forest">BLOCKY</p>
        <h1 className="mt-5 text-[38px] font-bold leading-[1.2] tracking-tight sm:text-6xl">木のヨガブロック、<br />作っています。</h1>
        <p className="mt-4 text-[17px] text-ink-soft">値段も形も、これから決めます。<br />あなたの声を聞かせてください。</p>
        <Block3D wood={show} className="-mx-5 mt-2 h-[36vh] min-h-[260px] max-h-[520px]" />
        <WoodPick label="見る木の種類" value={show} onChange={setShow} />
        <p className="pt-2 text-[15px] text-ink-soft">横になぞると、回ります。</p>
        <a href="#q1" className="btn-main mt-6 min-h-[52px] rounded-full px-8 text-[17px]">1分のアンケートへ</a>
      </header>
      <form onSubmit={send} noValidate className="mx-auto mt-14 max-w-xl space-y-12 px-5">
        <Ask n={1} title="どれが一番好きですか？">
          <div className="grid grid-cols-3 gap-2">{WOOD.map(([k, l]) => (
            <Pick key={k} name="wood" on={a.wood === k} onPick={() => set({ wood: k })} tall>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/img/block-${k}.webp`} alt="" className="w-full mix-blend-multiply" /><span className="block px-1 pb-3 text-[14px] leading-snug">{l}</span>
            </Pick>))}</div>
        </Ask>
        <Ask n={2} title="何に使いたいですか？" note="いくつでも選べます">
          <div className="grid grid-cols-2 gap-2">{USE.map(([k, l]) => <Pick key={k} multi name="uses" on={a.uses.includes(k)} onPick={() => set({ uses: a.uses.includes(k) ? a.uses.filter((x) => x !== k) : [...a.uses, k] })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={3} title="1個いくらまでなら、買いたいですか？">
          <div className="grid gap-2 sm:grid-cols-2">{PRICE.map(([k, l]) => <Pick key={k} name="price" on={a.price === k} onPick={() => set({ price: k })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={4} title="販売が始まったら、買いたいですか？">
          <div className="grid gap-2">{INTENT.map(([k, l]) => <Pick key={k} name="intent" on={a.intent === k} onPick={() => set({ intent: k })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={5} title="できあがったら、ご案内しますか？" note="希望する方だけ">
          <Pick multi name="notify" on={a.notify} onPick={() => set({ notify: !a.notify })}>案内を受け取る</Pick>
          {a.notify && <div className="mt-4 space-y-4">
            <label className="block text-[15px]">お名前（ニックネームでも大丈夫です）<input className="field mt-1" maxLength={50} autoComplete="name" value={a.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label className="block text-[15px]">メールアドレス、またはInstagramのアカウント<input className="field mt-1" maxLength={100} autoCapitalize="none" autoComplete="email" value={a.contact} onChange={(e) => set({ contact: e.target.value })} /></label>
            <p className="text-[14px] text-ink-soft">名前と連絡先は、このブロックの販売のご案内だけに使います。ほかの人には渡しません。</p>
          </div>}
        </Ask>
        <label className="absolute -left-[9999px]" aria-hidden="true">website<input tabIndex={-1} autoComplete="off" value={a.website} onChange={(e) => set({ website: e.target.value })} /></label>
        <div>
          <p role="alert" className="mb-3 text-center text-[15px] text-alert empty:hidden">{error}</p>
          <button className="btn-main min-h-[56px] w-full rounded-full text-[18px]" disabled={state === 'busy'}>{state === 'busy' ? '送っています…' : '送る'}</button>
          <p className="mt-4 text-center text-[13px] text-ink-soft">画像は完成イメージです。まだ販売はしていません。</p>
        </div>
      </form>
    </main>
  );
}

const Ask = ({ n, title, note, children }: { n: number; title: string; note?: string; children: React.ReactNode }) => (
  <fieldset id={`q${n}`} className="min-w-0 scroll-mt-6"><legend className="mb-4 text-[22px] font-bold leading-snug"><span className="mr-2 text-wood">{n}</span>{title}{note && <span className="mt-0.5 block text-[14px] font-normal text-ink-soft">{note}</span>}</legend>{children}</fieldset>
);

function Pick({ name, on, onPick, multi, tall, children }: { name: string; on: boolean; onPick(): void; multi?: boolean; tall?: boolean; children: React.ReactNode }) {
  return (
    <label className={`relative block cursor-pointer overflow-hidden rounded-2xl text-center text-[16px] font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-wood ${tall ? '' : 'flex min-h-[54px] items-center justify-center px-3 py-2'} ${on ? 'bg-forest-pale text-forest ring-2 ring-inset ring-wood' : 'bg-card'}`}>
      <input type={multi ? 'checkbox' : 'radio'} name={name} checked={on} onChange={onPick} className="sr-only" />
      {on && <span aria-hidden="true" className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-wood text-[12px] text-white">✓</span>}
      {children}
    </label>
  );
}
