'use client';

import { useEffect, useRef, useState } from 'react';
import { APPEAL, LINE_URL, RIVAL, USE, WANT, WOOD } from '@/lib/survey';
import Block3D, { type Wood } from './Block3D';
import WoodPick from './WoodPick';

const DONE = 'blocky-survey-done';
const newId = () => crypto.randomUUID();
const TELL = '世界に、ひとつの＿＿＿。好きな言葉を刻める、木のヨガブロックです。';
const shareUrl = () => `${location.origin}/survey/?from=sns`;
const WORDS = ['ありがとう', 'おかえり', 'WELCOME', 'Yoga Salon'];
const LOOK: Record<Wood, string> = { rings: '秋田杉の年輪を、そのままに。', hinoki: '木目もやわらかな、檜の一本。', clt: '板を縦横に重ねた、パズルのような模様。' };
const empty = { wood: '', appeals: [] as string[], uses: [] as string[], rival: '', want: '', reason: '', via: '' as '' | 'line' | 'mail', name: '', contact: '', website: '' };
/** 複数選べる質問。「特にない」「思いつかない」は、ほかの答えと一緒には選べない */
const flip = (list: string[], k: string) => (list.includes(k) ? list.filter((x) => x !== k) : k === 'none' ? ['none'] : [...list.filter((x) => x !== 'none'), k]);

export default function SurveyForm() {
  const [show, setShow] = useState<Wood>('rings');
  const [word, setWord] = useState('ありがとう');
  const [look, setLook] = useState<{ yaw: number }>();
  const [a, setA] = useState(empty);
  const [tried, setTried] = useState(false); // 見本の文字のままなら、答えに含めない
  const typed = tried ? word.trim() : '';
  const [asking, setAsking] = useState(true);
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState('');
  const id = useRef(''), sending = useRef(false);
  useEffect(() => { try { if (localStorage.getItem(DONE)) setState('done'); } catch { /* 保存できない端末 */ } }, []);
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
    const missing = !a.wood ? 'q1' : !a.appeals.length ? 'q2' : !a.uses.length ? 'q3' : !a.rival ? 'q4' : !a.want ? 'q5' : a.via === 'mail' && a.contact.trim().length < 3 ? 'q7' : '';
    if (missing) {
      setError(missing === 'q7' ? 'ご案内を受け取る連絡先を入れてください' : `${missing.slice(1)}番の質問に、まだ答えていません`);
      document.getElementById(missing)?.scrollIntoView({ block: 'center' });
      return;
    }
    sending.current = true; setState('busy');
    id.current ||= newId(); // 送り直しても1件として数える
    try {
      const res = await fetch('/api/survey', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...a, notify: a.via === 'mail', word: typed, id: id.current, source: new URLSearchParams(location.search).get('from') ?? '' }) });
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
      <img src="/img/lp-gift.webp" alt="「ありがとう」と刻まれたブロック" className="aspect-square w-72 rounded-3xl object-cover" />
      <h1 className="mt-4 text-[32px] font-bold leading-tight" role="status">ありがとうございます。</h1>
      <p className="mt-4 text-[17px] text-ink-soft">いただいた声を参考に、仕上げていきます。{LINE_URL ? '下のボタンで友だちになると、販売開始をお知らせします。' : 'ご案内を希望された方には、販売が始まるときにご連絡します。'}</p>
      {LINE_URL && <a href={LINE_URL} target="_blank" rel="noopener" className="mt-7 flex min-h-[58px] w-full max-w-sm items-center justify-center rounded-full bg-[#06A847] px-6 text-[18px] font-bold text-white">LINEで案内を受け取る</a>}
      <p className="mt-10 text-[15px] text-ink-soft">好きそうな人がいたら、教えてください。</p>
      <div className="mt-2 flex gap-2">{([['LINE', `https://line.me/R/share?text=${encodeURIComponent(`${TELL}\n${shareUrl()}`)}`], ['X', `https://twitter.com/intent/tweet?text=${encodeURIComponent(TELL)}&url=${encodeURIComponent(shareUrl())}`]] as const).map(([l, h]) => <a key={l} href={h} target="_blank" rel="noopener" className="inline-flex min-h-[48px] items-center rounded-full bg-card px-6 text-[16px] font-medium">{l}で教える</a>)}</div>
      <button className="btn-text mt-8" onClick={() => { id.current = ''; setA(empty); setWord('ありがとう'); setTried(false); setState('ask'); scrollTo(0, 0); }}>別の方が答える</button>
    </main>
  );

  return (
    <main className="overflow-x-clip pb-16">
      {/* 画面に留まるブロックの上を、3つの文章が流れる。data-part は、ブロックが文章をよけるための目印 */}
      <div id="top" className="relative">
        <Block3D story wood="rings" word={word} look={look} />
        <div className="pointer-events-none relative -mt-[100svh]">
          <section className={`${STEP} h-[100svh]`}>
            <div data-part>
              <p className="text-[18px] font-bold tracking-[.18em]">BLOCKY</p>
              <h1 aria-label="世界に、ひとつの、あなたの言葉。" className="mt-[3svh] text-[clamp(32px,10.4vw,46px)] font-bold leading-[1.25] tracking-tight min-[820px]:mt-[18svh] min-[820px]:text-[clamp(44px,5.2vw,76px)]">世界に、ひとつの<Blank /></h1>
              <p className="mt-3 text-[20px] font-bold text-forest sm:text-2xl">続きは、あなたが刻む。</p>
              <p className="mt-1 text-[16px] text-ink-soft sm:text-lg">秋田杉の年輪のヨガブロック。</p>
            </div>
            <div data-part className="mt-auto self-center text-center min-[820px]:self-start min-[820px]:text-left">
              <p className="text-[15px] text-ink-soft">横になぞると、回ります。</p>
              <div className="mt-2 flex gap-2" role="group" aria-label="見る向き">{([['正面', 0], ['横', Math.PI / 2], ['うしろ', Math.PI]] as const).map(([l, yaw]) => <button key={l} type="button" onClick={() => setLook({ yaw })} className={CHIP}>{l}</button>)}</div>
            </div>
          </section>
          <section className={`${STEP} h-[150svh] justify-end min-[820px]:pb-[12svh]`}>
            <div className={CARD}><Big small>同じ年輪は、<br />ふたつとない。</Big><p className="mt-4 text-[17px] leading-relaxed text-ink-soft">一年に、ひとすじずつ。木が長い時間をかけて描いた模様です。あなたに届くのは、世界にひとつです。</p></div>
          </section>
          <section className={`${STEP} h-[150svh] justify-end min-[820px]:pb-[12svh]`}>
            <span id="word" className="absolute top-[50svh]" />
            <div data-part className={`${CARD} pointer-events-auto text-center min-[820px]:text-left`}>
              <h2 className="text-[clamp(24px,7.6vw,30px)] font-bold leading-[1.25] tracking-tight sm:text-[44px]">世界に、ひとつの<span className={`block break-all text-wood ${[...word].length > 8 ? 'text-[24px] leading-[1.56] sm:text-[36px] sm:leading-[1.53]' : ''}`}>{word.trim() ? `${word.trim()}。` : '＿＿＿。'}</span></h2>
              <label className="mt-2 block text-[15px] text-ink-soft">刻む文字（12文字まで）<input className="field mt-1 min-h-[52px] text-center text-[20px] font-medium" maxLength={12} enterKeyHint="done" value={word} onChange={(e) => { setWord(e.target.value); setTried(true); }} /></label>
              <div className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] min-[820px]:mx-0 min-[820px]:flex-wrap min-[820px]:px-0" role="group" aria-label="文字の例">{WORDS.map((w) => <button key={w} type="button" aria-pressed={word === w} onClick={() => { setWord(w); setTried(true); }} className={`${CHIP} ${word === w ? 'font-semibold ring-2 ring-inset ring-wood' : ''}`}>{w}</button>)}</div>
              <a href="#ask" className={`${CTA} !mt-4 whitespace-nowrap !px-7`} onClick={() => { setTried(true); set({ appeals: a.appeals.includes('engrave') ? a.appeals : flip(a.appeals, 'engrave') }); }}>この文字で、欲しい</a>
              <p className="mt-2 text-[13px] text-ink-soft">仕上がりのイメージです。刻印は準備中です。</p>
            </div>
          </section>
        </div>
      </div>

      <Scene img="lp-gift" alt="「ありがとう」と刻まれたブロックと、贈り物の箱" title={<>「ありがとう」を、<br />ずっと残る形で。</>}>誕生日に。開店のお祝いに。<br />言葉ごと贈れる、木の贈り物。</Scene>
      <Scene img="lp-home" alt="「おかえり」と刻まれたブロックが、棚に飾られている" title={<>ヨガをしない日も、<br />絵になる。</>} flip>玄関に。棚の上に。サロンの受付に。<br />置くだけで、木のある景色に。</Scene>

      <section className="px-5 py-16 text-center">
        <Big>3つの表情から、<br />選ぶ。</Big>
        <Block3D wood={show} className="-mx-5 mt-2 h-[38vh] min-h-[280px] max-h-[520px]" />
        <WoodPick label="見る木の種類" value={show} onChange={setShow} />
        <p aria-live="polite" className="mt-4 text-[17px] font-medium">{LOOK[show]}</p>
        <p className="mt-1 text-[15px] text-ink-soft">横になぞると、回ります。</p>
        <a href="#ask" className={CTA} onClick={() => set({ wood: show })}>これが好き</a>
      </section>

      <section className="bg-forest-dark px-6 py-20 text-center text-white">
        <Big>まずは、10個から。</Big>
        <p className="mx-auto mt-5 max-w-md text-[17px] leading-relaxed text-[#e9dccd]">木材屋さんと相談しながら、<br />最初の10個を準備しています。<br />あなたの声を参考に、仕上げていきます。</p>
      </section>

      <form ref={form} id="ask" onSubmit={send} noValidate className="mx-auto max-w-xl scroll-mt-2 space-y-12 px-5 pt-16">
        <div className="text-center"><Big>「欲しい」を、<br />聞かせてください。</Big><p className="mt-4 text-[17px] text-ink-soft">7つの質問で、1分で終わります。<br />注文ではありません。</p></div>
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
        <Ask n={7} title="最初の10個のご案内を、先に受け取りますか？" note="希望する方だけ">
          <div className="grid gap-2">
            {LINE_URL && <Pick multi name="via" on={a.via === 'line'} onPick={() => set({ via: a.via === 'line' ? '' : 'line' })}>LINEで受け取る</Pick>}
            <Pick multi name="via" on={a.via === 'mail'} onPick={() => set({ via: a.via === 'mail' ? '' : 'mail' })}>メールかInstagramで受け取る</Pick>
          </div>
          {a.via === 'line' && <p className="mt-4 text-[15px] text-ink-soft">送ったあとに、LINEの友だち追加ボタンが出ます。</p>}
          {a.via === 'mail' && <div className="mt-4 space-y-4">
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
      <a href="#ask" aria-hidden={asking} tabIndex={asking ? -1 : undefined} className={`fixed inset-x-5 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-[56px] max-w-sm items-center justify-center rounded-full bg-forest text-[18px] font-semibold text-white shadow-[0_6px_24px_rgb(60_36_19/.35)] transition ${asking ? 'pointer-events-none translate-y-24 opacity-0' : ''}`}>欲しいと伝える</a>
    </main>
  );
}

/** タイトルの空欄。例の言葉が順に入り、最後は空欄で止まる */
const FILL = ['', 'ありがとう', 'おかえり', '年輪', ''];
function Blank() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || n >= FILL.length - 1) return;
    const t = setTimeout(() => setN(n + 1), n ? 1900 : 1200);
    return () => clearTimeout(t);
  }, [n]);
  return <span className="flex items-baseline"><span key={n} className="inline-block min-h-[1.3em] min-w-[5.2em] animate-[fill_.6s_ease-out] border-b-[3px] border-wood text-wood">{FILL[n] || '\u00a0'}</span>。</span>;
}

const CTA = 'mt-7 inline-flex min-h-[54px] items-center justify-center rounded-full bg-forest px-9 text-[18px] font-semibold text-white hover:bg-forest-mid';
const STEP = 'relative flex flex-col px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] min-[820px]:px-[6vw]';
const CARD = 'rounded-[28px] bg-white px-6 py-5 min-[820px]:max-w-[460px] min-[820px]:bg-transparent min-[820px]:p-0';
const CHIP = 'pointer-events-auto min-h-[44px] shrink-0 rounded-full bg-[#f3ece3] px-4 text-[15px] font-medium text-forest hover:bg-[#eadfd1]';
const Big = ({ children, small }: { children: React.ReactNode; small?: boolean }) => <h2 className={`${small ? 'text-[clamp(25px,8.2vw,34px)]' : 'text-[34px]'} font-bold leading-[1.25] tracking-tight sm:text-[52px]`}>{children}</h2>;
const Scene = ({ img, alt, title, flip, children }: { img: string; alt: string; title: React.ReactNode; flip?: boolean; children: React.ReactNode }) => (
  <section className="lg:grid lg:grid-cols-2 lg:items-center">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/img/${img}.webp`} alt={alt} loading="lazy" className={`aspect-[4/5] w-full object-cover ${flip ? 'lg:order-2' : ''}`} />
    <div className="px-6 py-14 text-center"><Big>{title}</Big><p className="mt-5 text-[17px] leading-relaxed text-ink-soft">{children}</p></div>
  </section>
);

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
