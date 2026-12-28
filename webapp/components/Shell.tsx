'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { ErrorText, Modal } from './ui';

const TABS = [['/', 'ホーム'], ['/tasks/', 'やること'], ['/write/', '文章'], ['/more/', 'その他']] as const;
export const MORE = [
  ['話し合う', [['/meeting/', '打ち合わせ', '上から順に話して、議事録までつくる'], ['/decisions/', '決めること', 'まだ決まっていないこと'], ['/questions/', '質問', '聞きたいことと、その答え'], ['/meetings/', '議事録・更新履歴', 'これまでの記録']]],
  ['商品とお金', [['/products/', '商品', '価格・サイズ・写真'], ['/flow/', 'お金と販売の流れ', 'いくらで作り、どう売るか'], ['/simulator/', '収益シミュレーター', '数字を変えて試算する']]],
  ['事業のこと', [['/org/', 'チーム', '誰が何を担当するか'], ['/plan/', '事業計画', '目指す姿と進め方']]],
] as const;

const ICON: Record<string, string> = {
  '/': 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', '/tasks/': 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6', '/write/': 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', '/more/': 'M5 12h.01M12 12h.01M19 12h.01',
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const s = useStore();
  const here = path.replace(/\/?$/, '/');
  const isTab = TABS.some(([h]) => h === here);
  const side = (href: string, label: string) => <Link key={href} href={href} aria-current={here === href ? 'page' : undefined} className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-[15px] ${here === href ? 'bg-forest font-semibold text-white' : 'hover:bg-[#e3e7e1]'}`}>{ICON[href] && <Icon d={ICON[href]} />}{label}</Link>;

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[240px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">本文へ移動</a>
      <aside className="hidden border-r border-line lg:block">
        <nav aria-label="メイン" className="sticky top-0 h-screen overflow-y-auto px-3 py-7">
          <p className="mb-5 px-3 text-xl font-bold tracking-[.16em] text-forest">BLOCKY</p>
          {TABS.slice(0, 3).map(([h, l]) => side(h, l))}
          {MORE.map(([title, links]) => <div key={title} className="mt-5"><p className="mb-1 px-3 text-xs text-ink-soft">{title}</p>{links.map(([h, l]) => side(h, l))}</div>)}
        </nav>
      </aside>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-44 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-8 lg:py-10">
        {!isTab && s.status === 'ready' && <Link href="/more/" className="mb-1 inline-flex min-h-[44px] items-center gap-1 pr-4 text-[17px] text-forest-mid lg:hidden"><Icon d="M15 5l-7 7 7 7" />その他</Link>}
        {s.stale && <p role="status" className="mb-5 rounded bg-wood-pale px-4 py-3 text-sm text-wood-dark">最新の情報を取得できていません。電波を確認してください。</p>}
        {s.status === 'loading' ? <p className="py-20 text-center text-ink-soft">読み込み中…</p>
          : s.status === 'error' ? <div className="panel mx-auto max-w-md space-y-4 text-center"><p>{s.error}</p><button className="btn-main" onClick={s.reload}>もう一度読み込む</button></div>
            : s.status === 'locked' ? <Unlock />
              : s.items.length === 0 ? <Setup /> : children}
      </main>
      <nav aria-label="メニュー" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {TABS.map(([href, label]) => {
          const on = href === here || (href === '/more/' && !isTab);
          return <Link key={href} href={href} aria-current={href === here ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-xs ${on ? 'font-semibold text-forest' : 'text-[#66716a]'}`}><Icon d={ICON[href]} bold={on} />{label}</Link>;
        })}
      </nav>
      {s.loginOpen && <Login />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-40 z-50 lg:bottom-6 flex justify-center">
        {s.toast && <p className="rounded bg-forest-dark px-5 py-3 text-sm text-white shadow-lg">{s.toast}</p>}
      </div>
    </div>
  );
}

const Icon = ({ d, bold }: { d: string; bold?: boolean }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={bold ? 2.4 : d.includes('h.01') ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function Login() {
  const s = useStore();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="編集する" onClose={() => s.setLoginOpen(false)}>
      {!s.editConfigured ? <p className="text-sm">編集コードがまだ設定されていません。サーバーの管理画面で EDIT_CODE（8文字以上）を登録すると、編集できるようになります。</p> : (
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError('');
          try { await s.login({ name: name.trim(), code: code.trim() }); } catch (err) { setError((err as Error).message); setBusy(false); }
        }}>
          <label className="block text-sm font-medium">あなたの名前<input className="field mt-1" required maxLength={50} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block text-sm font-medium">編集コード<input className="field mt-1" type="password" required autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <p className="text-xs text-ink-soft">名前は更新履歴に残ります。入力内容はこの端末に保存されるので、共用の端末では使い終わったら「編集を終了」を押してください。</p>
          <ErrorText>{error}</ErrorText>
          <button className="btn-main w-full" disabled={busy}>{busy ? '確認中…' : '編集を始める'}</button>
        </form>
      )}
    </Modal>
  );
}

function Unlock() {
  const s = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  return (
    <form className="panel mx-auto max-w-sm space-y-4" onSubmit={async (e) => { e.preventDefault(); setError(''); try { await s.unlock(code.trim()); } catch (err) { setError((err as Error).message); } }}>
      <h1 className="text-lg font-bold">閲覧コードを入力</h1>
      <input className="field" type="password" aria-label="閲覧コード" required value={code} onChange={(e) => setCode(e.target.value)} />
      <ErrorText>{error}</ErrorText>
      <button className="btn-main w-full">開く</button>
    </form>
  );
}

function Setup() {
  const s = useStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="panel mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-bold">初期データを読み込む</h1>
      <p className="text-sm">まだデータがありません。受け取った初期データのファイル（blocky-seed.json）を選ぶと、タスク・事業計画・商品などが登録され、全員の画面に表示されます。</p>
      {!s.editor ? <button className="btn-main" onClick={() => s.setLoginOpen(true)}>編集コードを入力する</button> : (
        <label className="block text-sm font-medium">データファイル
          <input type="file" accept=".json,application/json" disabled={busy} className="mt-2 block w-full" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setError('');
            try {
              let body; try { body = JSON.parse(await file.text()); } catch { throw new Error('このファイルは読み込めません。blocky-seed.json を選んでください'); }
              const r = await s.importItems(body?.items);
              s.notify(`${r.added}件を登録しました`);
            } catch (err) { setError((err as Error).message); setBusy(false); }
          }} />
        </label>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
