'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorText, PageHead, useCopy, LineButtons } from '@/components/ui';
import { stamp } from '@/lib/format';
import { useStore } from '@/lib/store';
import { APPEAL, INTENT, nameOf, OLD_USE, PRICE, RIVAL, SOURCE, sourceName, USE, WANT, wantsIt, wantsNews, WOOD, type Answer } from '@/lib/survey';

const linkFor = (from: string) => `${location.origin}/survey/${from ? `?from=${encodeURIComponent(from)}` : ''}`;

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

  // 「サロン」は全店の合計。店ごとのリンクから届いたら、その店も選べるようにする
  const at = (a: Answer, k: string) => k === 'all' || a.source === k || (k === 'salon' && a.source.startsWith('salon-'));
  const shops = [...new Set((all ?? []).map((a) => a.source).filter((x) => x.startsWith('salon-')))].sort();
  const places: [string, string][] = [['all', 'すべて'], ...SOURCE.map(([k, l]) => [k, l] as [string, string]), ...shops.map((k) => [k, k.slice(6)] as [string, string])];
  const list = (all ?? []).filter((a) => at(a, from));
  const n = (f: (a: Answer) => boolean) => list.filter(f).length;
  const news = n(wantsNews), want = n(wantsIt), fresh = n((a) => !!a.want);
  const rows = (o: readonly (readonly [string, string])[], f: (a: Answer, k: string) => boolean) => o.map(([k, l]) => [l, n((a) => f(a, k))] as [string, number]);
  const woods = rows(WOOD, (a, k) => a.wood === k), wants = rows(WANT, (a, k) => a.want === k);
  const appeals = rows(APPEAL, (a, k) => !!a.appeals?.includes(k)), rivals = rows(RIVAL, (a, k) => a.rival === k), uses = rows(USE, (a, k) => !!a.want && a.uses.includes(k));
  const block = (title: string, r: [string, number][]) => ['', `■${title}`, ...r.map(([l, v]) => `・${l} ${v}人`)];
  const summary = () => [`【BLOCKY アンケート】${from === 'all' ? '' : sourceName(from)}`, `回答 ${list.length}人／欲しい ${want}人／案内を希望 ${news}人`, ...block('好きな木', woods), ...block('欲しい気持ち', wants), ...block('惹かれたところ', appeals), ...block('使い道', uses), ...block('贈り物で迷うもの', rivals)].join('\n');

  async function remove(a: Answer) {
    if (!s.ensureEditor() || !confirm('この回答を消しますか？ 元には戻せません。')) return;
    try { await s.deleteAnswer(a.id); s.notify('消しました'); load(); } catch (e) { s.notify((e as Error).message); }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHead title="アンケート">{!!list.length && <LineButtons text={summary} />}</PageHead>
      <a href="#share" className="btn !mt-3">アンケートのURLを見る</a>
      <ErrorText>{error}</ErrorText>
      {all === null ? !error && <p className="py-10 text-center text-ink-soft">読み込み中…</p> : <>
        <div className="chips" role="group" aria-label="どこで答えたか">{places.map(([k, l]) => <button key={k} type="button" aria-pressed={from === k} onClick={() => setFrom(k)} className={`min-h-[44px] rounded-full px-4 text-[15px] ${from === k ? 'bg-forest font-semibold text-white' : 'bg-card'}`}>{l} {all.filter((a) => at(a, k)).length}</button>)}</div>
        <dl className="num grid grid-cols-3 gap-2 text-center">{[['回答', list.length], ['欲しい', want], ['案内を希望', news]].map(([l, v]) => <div key={l} className="flex flex-col-reverse rounded-2xl bg-card py-4"><dt className="text-[13px] text-ink-soft">{l}</dt><dd className="text-[30px] font-bold leading-tight">{v}<span className="ml-0.5 text-[15px] font-medium">人</span></dd></div>)}</dl>
        {!list.length ? <p className="panel text-center text-[15px]">まだ答えはありません。下のURLかQRコードを見せて、答えてもらいましょう。</p> : <>
          <Bars title="好きな木" rows={woods} total={list.length} />
          {fresh > 0 && <>
            <Bars title="欲しい気持ち" note="値段はまだ見せていません" rows={wants} total={fresh} />
            <Bars title="惹かれたところ" note="複数回答" rows={appeals} total={fresh} />
            <Bars title="使い道" note="複数回答" rows={uses} total={fresh} />
            <Bars title="贈り物で迷うもの" rows={rivals} total={fresh} />
          </>}
          <section><h2 className="mb-1 text-xl font-bold">ひとりずつの答え</h2>
            {!s.editor && <p className="mb-3 text-[15px] text-ink-soft">名前・連絡先・刻む文字・ひとことは、編集用のパスワードで入った人だけが見られます。<button className="btn-text ml-1" onClick={() => s.setLoginOpen(true)}>編集できるようにする</button></p>}
            <ul className="group-list">{list.map((a) => <li key={a.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-3"><b>{a.want ? nameOf(WANT, a.want) : nameOf(INTENT, a.intent ?? '')}</b><span className="num text-[13px] text-ink-soft">{stamp(a.at)}・{sourceName(a.source)}</span></div>
              <p className="text-[15px]">{nameOf(WOOD, a.wood)} ／ {a.uses.map((u) => nameOf(OLD_USE, u)).join('・')}{a.appeals && ` ／ 惹かれた：${a.appeals.map((x) => nameOf(APPEAL, x)).join('・')}`}{a.rival && ` ／ 迷う：${nameOf(RIVAL, a.rival)}`}{(a.guess ?? a.price) !== undefined && ` ／ ${nameOf(PRICE, a.guess ?? a.price ?? '')}`}{a.word && ` ／ 刻む文字「${a.word}」`}</p>
              {a.reason && <p className="mt-1 whitespace-pre-wrap break-words rounded-xl bg-white px-3 py-2 text-[15px]">{a.reason}</p>}
              <div className="flex items-center justify-between gap-3"><p className="min-w-0 break-words text-[15px] text-ink-soft">{a.contact ? <>案内先：{a.name && `${a.name}さん `}<span className="select-all">{a.contact}</span></> : a.via === 'line' ? 'LINEで案内を希望' : a.via === 'insta' ? 'Instagramで案内を希望' : a.hasContact ? '案内を希望' : ''}</p>{s.editor && <button className="btn-text shrink-0 text-ink-soft" onClick={() => remove(a)}>消す</button>}</div>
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
  const [shop, setShop] = useState('');
  const [qr, setQr] = useState('');
  // 答えを読み込んだあとに出てくる欄なので、ここへのリンクで来たときは自分で移動する
  useEffect(() => { if (location.hash === '#share') document.getElementById('share')?.scrollIntoView(); }, []);
  const named = from === 'salon' ? shop.replace(/[^\p{L}\p{N}ー]/gu, '').slice(0, 20) : '';
  const to = named ? `salon-${named}` : from;
  useEffect(() => {
    let live = true;
    import('qrcode-generator').then(({ default: make }) => { const q = make(0, 'M'); q.addData(linkFor(to)); q.make(); if (live) setQr(q.createDataURL(8, 32)); });
    return () => { live = false; };
  }, [to]);
  return (
    <section id="share" className="panel scroll-mt-6 text-center"><h2 className="text-xl font-bold">アンケートのURL</h2>
      <p className="mb-4 text-[15px] text-ink-soft">見せる場所ごとに分けると、どこで人気かが分かります。</p>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="見せる場所">{SOURCE.map(([k, l]) => <button key={k} type="button" aria-pressed={from === k} onClick={() => setFrom(k)} className={`min-h-[44px] rounded-full px-4 text-[15px] ${from === k ? 'bg-forest font-semibold text-white' : 'bg-white'}`}>{l}</button>)}</div>
      {from === 'salon' && <label className="mx-auto mt-4 block max-w-sm text-left text-[15px]">サロンの名前（入れると、店ごとに数えます）<input className="field mt-1" maxLength={20} placeholder="例：はな" value={shop} onChange={(e) => setShop(e.target.value)} /></label>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {qr && <img src={qr} alt={`${sourceName(to)}用のQRコード`} className="mx-auto mt-5 w-56 rounded-2xl" />}
      <p className="mt-4 select-all break-all rounded-xl bg-white px-3 py-2.5 text-[15px]">{typeof window !== 'undefined' && linkFor(to)}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2"><button className="btn-main" onClick={() => copy(linkFor(to), 'リンクをコピーしました')}>リンクをコピー</button><LineButtons text={() => `木のヨガブロックを作っています。1分のアンケートに答えていただけるとうれしいです。\n${linkFor(to)}`} /><a className="btn" href={typeof window === 'undefined' ? '/survey/' : linkFor(to)} target="_blank" rel="noopener">ページを見る</a></div>
    </section>
  );
}
