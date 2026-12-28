'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorText, PageHead, useCopy, LineButtons } from '@/components/ui';
import { stamp } from '@/lib/format';
import { useStore } from '@/lib/store';
import { ENGRAVE, INTENT, nameOf, PRICE, SOURCE, USE, WOOD, type Answer } from '@/lib/survey';

const STEPS = ['5000', '10000', '15000', '20000', '30000'];
const linkFor = (from: string) => `${location.origin}/survey/${from ? `?from=${from}` : ''}`;

export default function Voices() {
  const s = useStore();
  const { listAnswers } = s;
  const [all, setAll] = useState<Answer[] | null>(null);
  const [error, setError] = useState('');
  const [from, setFrom] = useState('all');
  const load = useCallback(async () => { try { setAll(await listAnswers()); setError(''); } catch (e) { setError((e as Error).message); } }, [listAnswers]);
  useEffect(() => {
    load();
    const tick = () => { if (document.visibilityState === 'visible') load(); };
    const t = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [load, s.editor]);

  const list = (all ?? []).filter((a) => from === 'all' || a.source === from);
  const n = (f: (a: Answer) => boolean) => list.filter(f).length;
  const want = (step: string) => n((a) => a.intent !== 'no' && Number(a.price) >= Number(step));
  const contacts = n((a) => a.hasContact);
  const rows = (o: readonly (readonly [string, string])[], f: (a: Answer, k: string) => boolean) => o.map(([k, l]) => [l, n((a) => f(a, k))] as [string, number]);
  const engraved = n((a) => !!a.engrave);
  const woods = rows(WOOD, (a, k) => a.wood === k), intents = rows(INTENT, (a, k) => a.intent === k);
  const prices = STEPS.map((p) => [`${Number(p).toLocaleString()}円`, want(p)] as [string, number]);
  const summary = () => [`【BLOCKY アンケート】${from === 'all' ? '' : nameOf(SOURCE, from)}`, `回答 ${list.length}人／案内を希望 ${contacts}人`, '', '■好きな木', ...woods.map(([l, v]) => `・${l} ${v}人`), '', '■この値段でも買いたい人', ...prices.map(([l, v]) => `・${l} ${v}人`), '', '■買いたい気持ち', ...intents.map(([l, v]) => `・${l} ${v}人`), '', '■刻印', ...rows(ENGRAVE, (a, k) => a.engrave === k).map(([l, v]) => `・${l} ${v}人`)].join('\n');

  async function remove(a: Answer) {
    if (!s.ensureEditor() || !confirm('この回答を消しますか？ 元には戻せません。')) return;
    try { await s.deleteAnswer(a.id); s.notify('消しました'); load(); } catch (e) { s.notify((e as Error).message); }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHead title="アンケートの答え">{!!list.length && <LineButtons text={summary} />}</PageHead>
      <ErrorText>{error}</ErrorText>
      {all === null ? !error && <p className="py-10 text-center text-ink-soft">読み込み中…</p> : <>
        <div className="chips" role="group" aria-label="どこで答えたか">{[['all', 'すべて'] as const, ...SOURCE].map(([k, l]) => <button key={k} type="button" aria-pressed={from === k} onClick={() => setFrom(k)} className={`min-h-[44px] rounded-full px-4 text-[15px] ${from === k ? 'bg-forest font-semibold text-white' : 'bg-card'}`}>{l} {all.filter((a) => k === 'all' || a.source === k).length}</button>)}</div>
        <dl className="num grid grid-cols-3 gap-2 text-center">{[['回答', list.length], ['ぜひ買いたい', n((a) => a.intent === 'yes')], ['案内を希望', contacts]].map(([l, v]) => <div key={l} className="flex flex-col-reverse rounded-2xl bg-card py-4"><dt className="text-[13px] text-ink-soft">{l}</dt><dd className="text-[30px] font-bold leading-tight">{v}<span className="ml-0.5 text-[15px] font-medium">人</span></dd></div>)}</dl>
        {!list.length ? <p className="panel text-center text-[15px]">まだ答えはありません。下のリンクかQRコードを見せて、答えてもらいましょう。</p> : <>
          <Bars title="好きな木" rows={woods} total={list.length} />
          <Bars title="この値段でも買いたい人" note="「今はいらない」と答えた人は入れていません" rows={prices} total={list.length} />
          <Bars title="買いたい気持ち" rows={intents} total={list.length} />
          {engraved > 0 && <Bars title="刻印" rows={rows(ENGRAVE, (a, k) => a.engrave === k)} total={engraved} />}
          <Bars title="使い道" note="複数回答" rows={rows(USE, (a, k) => a.uses.includes(k))} total={list.length} />
          <section><h2 className="mb-1 text-xl font-bold">ひとりずつの答え</h2>
            {!s.editor && contacts > 0 && <p className="mb-3 text-[15px] text-ink-soft">名前・連絡先・刻む文字は、編集コードを入れた人だけが見られます。<button className="btn-text ml-1" onClick={() => s.setLoginOpen(true)}>編集コードを入れる</button></p>}
            <ul className="group-list">{list.map((a) => <li key={a.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-3"><b>{nameOf(INTENT, a.intent)}</b><span className="num text-[13px] text-ink-soft">{stamp(a.at)}・{nameOf(SOURCE, a.source)}</span></div>
              <p className="text-[15px]">{nameOf(WOOD, a.wood)} ／ {nameOf(PRICE, a.price)} ／ {a.uses.map((u) => nameOf(USE, u)).join('・')}{a.engrave && ` ／ 刻印 ${nameOf(ENGRAVE, a.engrave)}`}{a.word && `「${a.word}」`}</p>
              <div className="flex items-center justify-between gap-3"><p className="min-w-0 break-words text-[15px] text-ink-soft">{a.contact ? <>案内先：{a.name && `${a.name}さん `}<span className="select-all">{a.contact}</span></> : a.hasContact ? '案内を希望' : ''}</p>{s.editor && <button className="btn-text shrink-0 text-ink-soft" onClick={() => remove(a)}>消す</button>}</div>
            </li>)}</ul>
          </section>
        </>}
        <Share />
      </>}
    </div>
  );
}

const Bars = ({ title, note, rows, total }: { title: string; note?: string; rows: [string, number][]; total: number }) => (
  <section><h2 className="text-xl font-bold">{title}</h2>{note && <p className="text-[13px] text-ink-soft">{note}</p>}
    <dl className="num mt-3 space-y-3">{rows.map(([l, v]) => <div key={l} title={`${l}：${total}人のうち${v}人`}>
      <div className="flex justify-between text-[15px]"><dt>{l}</dt><dd><b>{v}人</b><span className="ml-2 inline-block w-10 text-right text-ink-soft">{Math.round((v / total) * 100)}%</span></dd></div>
      <div aria-hidden="true" className="mt-1 h-3 rounded bg-[#f1ebe2]"><div className="h-3 rounded bg-wood" style={{ width: `${(v / total) * 100}%` }} /></div>
    </div>)}</dl>
  </section>
);

function Share() {
  const copy = useCopy();
  const [from, setFrom] = useState('salon');
  const [qr, setQr] = useState('');
  useEffect(() => {
    let live = true;
    import('qrcode-generator').then(({ default: make }) => { const q = make(0, 'M'); q.addData(linkFor(from)); q.make(); if (live) setQr(q.createDataURL(8, 32)); });
    return () => { live = false; };
  }, [from]);
  return (
    <section className="panel text-center"><h2 className="text-xl font-bold">答えてもらう</h2>
      <p className="mb-4 text-[15px] text-ink-soft">見せる場所ごとに分けると、どこで人気かが分かります。</p>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="見せる場所">{SOURCE.map(([k, l]) => <button key={k} type="button" aria-pressed={from === k} onClick={() => setFrom(k)} className={`min-h-[44px] rounded-full px-4 text-[15px] ${from === k ? 'bg-forest font-semibold text-white' : 'bg-white'}`}>{l}</button>)}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt={`${nameOf(SOURCE, from)}用のQRコード`} className="mx-auto mt-5 w-56 rounded-2xl" />}
      <div className="mt-4 flex flex-wrap justify-center gap-2"><button className="btn-main" onClick={() => copy(linkFor(from), 'リンクをコピーしました')}>リンクをコピー</button><LineButtons text={() => `木のヨガブロックを作っています。1分のアンケートに答えていただけるとうれしいです。\n${linkFor(from)}`} /><a className="btn" href={typeof window === 'undefined' ? '/survey/' : linkFor(from)} target="_blank" rel="noopener">ページを見る</a></div>
    </section>
  );
}
