'use client';

import { useEffect, useRef, useState } from 'react';
import { APPEAL, NEWS, PICKED, RIVAL, USE, WANT, WOOD } from '@/lib/survey';
import { type Wood } from './Block3D';
import { Big, CTA, Scenes, Story } from './Story';
import Engraver from './Engraver';

const DONE = 'blocky-survey-done';
const newId = () => crypto.randomUUID();
const TELL = '世界に、ひとつの＿＿＿。好きな言葉を刻める、木のヨガブロックです。';
const shareUrl = () => `${location.origin}/survey/?from=sns`;
const LOOK: Record<Wood, string> = { rings: '秋田杉の年輪を、そのままに。', hinoki: '木目もやわらかな、檜の一本。', clt: '板を縦横に重ねた、パズルのような模様。' };
const empty = { wood: '', appeals: [] as string[], uses: [] as string[], rival: '', want: '', reason: '', website: '' };
/** 複数選べる質問。「特にない」「思いつかない」は、ほかの答えと一緒には選べない */
const flip = (list: string[], k: string) => (list.includes(k) ? list.filter((x) => x !== k) : k === 'none' ? ['none'] : [...list.filter((x) => x !== 'none'), k]);

export default function SurveyForm() {
  const [show, setView] = useState<Wood>('rings');
  const [chose, setChose] = useState(false); // 最初に出ている木のままなら、答えに入れない
  const setShow = (w: Wood) => { setView(w); setChose(true); };
  const [word, setWord] = useState('ありがとう');
  const [a, setA] = useState(empty);
  const [tried, setTried] = useState(false); // 見本の文字のままなら、答えに含めない
  const typed = tried ? word.trim() : '';
  const [asking, setAsking] = useState(true);
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState('');
  const [soon, setSoon] = useState(false);
  const id = useRef(''), sending = useRef(false);
  useEffect(() => { try { const last = localStorage.getItem(DONE); if (last) { id.current = last; setState('done'); } } catch { /* 保存できない端末 */ } }, []);
  // 販売ページで選んだ木と、試した文字を引き継ぐ
  useEffect(() => {
    try {
      const got = JSON.parse(sessionStorage.getItem(PICKED) || 'null'); sessionStorage.removeItem(PICKED);
      if (!got) return;
      if (got.wood) setView(got.wood);
      if (got.word) { setWord(got.word); setTried(true); }
      setA((x) => ({ ...x, wood: got.wood || x.wood, appeals: got.word ? ['engrave'] : x.appeals }));
    } catch { /* 保存できない端末 */ }
  }, []);
  // 下に固定したボタンは、最初の画面とアンケートの間だけ出す
  useEffect(() => {
    if (state === 'done' || !form.current) return;
    const seen = new Map<Element, boolean>(), hero = document.getElementById('top')!;
    const io = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting || (e.target === form.current && e.boundingClientRect.top < 0))); setAsking([...seen.values()].some(Boolean)); });
    io.observe(hero); io.observe(form.current);
    return () => io.disconnect();
  }, [state]);
  const set = (v: Partial<typeof empty>) => { setA((x) => ({ ...x, ...v })); setError(''); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    const missing = !a.wood ? 'q1' : !a.appeals.length ? 'q2' : !a.uses.length ? 'q3' : !a.rival ? 'q4' : !a.want ? 'q5' : '';
    if (missing) {
      setError(`${missing.slice(1)}番の質問に、まだ答えていません`);
      document.getElementById(missing)?.scrollIntoView({ block: 'center' });
      return;
    }
    sending.current = true; setState('busy');
    id.current ||= newId(); // 送り直しても1件として数える
    try {
      const res = await fetch('/api/survey', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...a, word: typed, id: id.current, source: new URLSearchParams(location.search).get('from') ?? '' }) });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) throw new Error(body?.message ?? '送信できませんでした。もう一度お試しください');
      try { localStorage.setItem(DONE, id.current); } catch { /* 保存できない端末 */ }
      setState('done'); scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof TypeError ? '通信できませんでした。電波を確認して、もう一度お試しください' : (err as Error).message); setState('ask');
    } finally { sending.current = false; }
  }

  // 押した人数を残してから移る。残せなくても、移動は止めない
  const pick = (via: string) => { fetch(`/api/survey/${id.current}/news`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ via }) }).catch(() => {}); };

  if (state === 'done') return (
    <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/lp-gift.webp" alt="「ありがとう」と刻まれたブロック" className="aspect-square w-72 rounded-3xl object-cover" />
      <h1 className="mt-4 text-[32px] font-bold leading-tight" role="status">ありがとうございます。</h1>
      <p className="mt-4 text-[17px] text-ink-soft">いただいた声を参考に、仕上げていきます。<br />販売が始まるときのご案内は、こちらから。</p>
      <div className="mt-6 grid w-full max-w-sm gap-3">{NEWS.map(({ via, label, url, color }) => {
        const look = `flex min-h-[58px] items-center justify-center rounded-full px-5 text-[18px] font-bold text-white ${color}`;
        return url ? <a key={via} href={url} target="_blank" rel="noopener" onClick={() => pick(via)} className={look}>{label}</a> : <button key={via} type="button" onClick={() => setSoon(true)} className={look}>{label}</button>;
      })}</div>
      <p role="status" className="mt-3 text-[15px] text-ink-soft empty:hidden">{soon && 'ただいま準備中です。もう少しお待ちください。'}</p>
      <p className="mt-9 text-[15px] text-ink-soft">好きそうな人がいたら、教えてください。</p>
      <div className="flex gap-2">{([['LINE', `https://line.me/R/share?text=${encodeURIComponent(`${TELL}\n${shareUrl()}`)}`], ['X', `https://twitter.com/intent/tweet?text=${encodeURIComponent(TELL)}&url=${encodeURIComponent(shareUrl())}`]] as const).map(([l, h]) => <a key={l} href={h} target="_blank" rel="noopener" className="btn-text px-3">{l}で教える</a>)}</div>
      <button className="btn-text mt-3" onClick={() => { id.current = ''; setA(empty); setWord('ありがとう'); setTried(false); setState('ask'); scrollTo(0, 0); }}>別の方が答える</button>
    </main>
  );

  return (
    <main className="overflow-x-clip pb-16">
      <Story wood={show} onWood={setShow} word={word} onWord={(w) => { setWord(w); setTried(true); }} action={<a href="#ask" className={`${CTA} !mt-4 whitespace-nowrap !px-7`} onClick={() => { setTried(true); set({ ...(chose && { wood: show }), appeals: a.appeals.includes('engrave') ? a.appeals : flip(a.appeals, 'engrave') }); }}>この文字で、欲しい</a>} />

      <Scenes />

      <section className="px-5 py-16 text-center">
        <Big>木と言葉を、<br />組み合わせる。</Big>
        <div className="mx-auto mt-4 max-w-xl"><Engraver wood={show} onWood={setShow} word={word} onWord={(w) => { setWord(w); setTried(true); }} /></div>
        <p aria-live="polite" className="mt-4 text-[17px] font-medium">{LOOK[show]}</p>
        <a href="#ask" className={CTA} onClick={() => set({ wood: show })}>これが好き</a>
      </section>

      <section className="bg-forest-dark px-6 py-20 text-center text-white">
        <Big>まずは、10個から。</Big>
        <p className="mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-[#e9dccd]">木材屋さんと相談しながら、<br />最初の10個を準備しています。<br />あなたの声を参考に、仕上げていきます。</p>
      </section>

      <form ref={form} id="ask" onSubmit={send} noValidate className="mx-auto max-w-xl scroll-mt-2 space-y-12 px-5 pt-16">
        <div className="text-center"><Big>「欲しい」を、<br />聞かせてください。</Big><p className="mt-4 text-[17px] text-ink-soft">6つの質問で、1分で終わります。<br />注文ではありません。</p></div>
        <Ask n={1} title="どれが一番好きですか？">
          <div className="grid grid-cols-3 gap-2">{WOOD.map(([k, l]) => (
            <Pick key={k} name="wood" on={a.wood === k} onPick={() => set({ wood: k })} tall>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/img/block-${k}.webp`} alt="" className="w-full mix-blend-multiply" /><span className="block px-1 pb-3 text-[14px] leading-snug">{l}</span>
            </Pick>))}</div>
        </Ask>
        <Ask n={2} title="どこに惹かれましたか？" note={`いくつでも選べます${typed ? `。試した文字「${typed}」も一緒に送ります` : ''}`}>
          <div className="grid grid-cols-2 gap-2">{APPEAL.map(([k, l]) => <Pick key={k} multi name="appeals" on={a.appeals.includes(k)} onPick={() => set({ appeals: flip(a.appeals, k) })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={3} title="どう使いたいですか？" note="いくつでも選べます">
          <div className="grid grid-cols-2 gap-2">{USE.map(([k, l]) => <Pick key={k} multi name="uses" on={a.uses.includes(k)} onPick={() => set({ uses: flip(a.uses, k) })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={4} title="贈り物にするなら、どれと迷いそうですか？">
          <div className="grid grid-cols-2 gap-2">{RIVAL.map(([k, l]) => <Pick key={k} name="rival" on={a.rival === k} onPick={() => set({ rival: k })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={5} title="販売が始まったら、欲しいですか？">
          <div className="grid gap-2">{WANT.map(([k, l]) => <Pick key={k} name="want" on={a.want === k} onPick={() => set({ want: k })}>{l}</Pick>)}</div>
        </Ask>
        <Ask n={6} title="そう思った理由や、ひとこと" note="書きたい方だけ">
          <textarea aria-label="理由や、ひとこと" className="field min-h-[110px]" maxLength={300} value={a.reason} onChange={(e) => set({ reason: e.target.value })} />
        </Ask>
        <label className="absolute -left-[9999px]" aria-hidden="true">website<input tabIndex={-1} autoComplete="off" value={a.website} onChange={(e) => set({ website: e.target.value })} /></label>
        <div>
          <p role="alert" className="mb-3 text-center text-[15px] text-alert empty:hidden">{error}</p>
          <button className="btn-main min-h-[56px] w-full rounded-full text-[18px]" disabled={state === 'busy'}>{state === 'busy' ? '送信しています…' : 'アンケートを送信する'}</button>
          <p className="mt-4 text-center text-[13px] text-ink-soft">画像は完成イメージです。まだ販売はしていません。</p>
        </div>
      </form>
      <a href="#ask" aria-hidden={asking} tabIndex={asking ? -1 : undefined} className={`fixed inset-x-5 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-[56px] max-w-sm items-center justify-center rounded-full bg-forest text-[18px] font-semibold text-white shadow-[0_6px_24px_rgb(60_36_19/.35)] transition ${asking ? 'pointer-events-none translate-y-24 opacity-0' : ''}`}>欲しいと伝える</a>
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
