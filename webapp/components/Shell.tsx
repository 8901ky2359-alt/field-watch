'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { ErrorText, Modal } from './ui';

export const NAV = [
  ['/', 'ダッシュボード'], ['/tasks/', 'タスク'], ['/decisions/', '意思決定'], ['/plan/', '事業計画'],
  ['/simulator/', '収益シミュレーター'], ['/products/', '商品'], ['/org/', '組織図'], ['/meetings/', '議事録・更新履歴'],
] as const;

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const s = useStore();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);

  const links = (
    <nav aria-label="メイン">
      <ul>
        {NAV.map(([href, label]) => {
          const on = path.replace(/\/?$/, '/') === href;
          return (
            <li key={href}>
              <Link href={href} onClick={() => setMenu(false)} aria-current={on ? 'page' : undefined}
                className={`flex min-h-[46px] items-center rounded px-4 text-[15px] ${on ? 'bg-white font-bold text-forest' : 'text-white/85 hover:bg-white/10 hover:text-white'}`}>{label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
  const account = (
    <div className="px-4 text-sm text-white/80">
      {s.editor ? <><p>{s.editor.name}さんが編集中</p><button className="min-h-[44px] underline underline-offset-4" onClick={s.logout}>編集を終了</button></>
        : <button className="min-h-[44px] w-full rounded border border-white/40 text-white hover:bg-white/10" onClick={() => { setMenu(false); s.setLoginOpen(true); }}>編集する</button>}
    </div>
  );

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">本文へ移動</a>
      <aside className="hidden bg-forest lg:block">
        <div className="sticky top-0 flex h-screen flex-col justify-between overflow-y-auto px-3 py-7">
          <div><p className="mb-7 px-4 text-xl font-bold tracking-[.18em] text-white">BLOCKY</p>{links}</div>
          {account}
        </div>
      </aside>
      <header className="sticky top-0 z-30 bg-forest pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="flex h-14 items-center justify-between pl-4 pr-1">
          <Link href="/" className="text-lg font-bold tracking-[.18em] text-white">BLOCKY</Link>
          <button className="flex h-12 items-center gap-2 px-3 text-sm text-white" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
            <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={menu ? 'M4 4l12 12M16 4L4 16' : 'M2 5h16M2 10h16M2 15h16'} /></svg>
            {menu ? '閉じる' : 'メニュー'}
          </button>
        </div>
        {menu && <div id="menu" className="absolute inset-x-0 max-h-[calc(100dvh-3.5rem)] space-y-4 overflow-y-auto border-t border-white/15 bg-forest px-2 py-4 shadow-xl">{links}{account}</div>}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
        {s.stale && <p role="status" className="mb-5 rounded bg-wood-pale px-4 py-3 text-sm text-wood-dark">最新の情報を取得できていません。電波を確認してください。</p>}
        {s.status === 'loading' ? <p className="py-20 text-center text-ink-soft">読み込み中…</p>
          : s.status === 'error' ? <div className="panel mx-auto max-w-md space-y-4 text-center"><p>{s.error}</p><button className="btn-main" onClick={s.reload}>もう一度読み込む</button></div>
            : s.status === 'locked' ? <Unlock />
              : s.items.length === 0 ? <Setup /> : children}
      </main>
      {s.loginOpen && <Login />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
        {s.toast && <p className="rounded bg-forest-dark px-5 py-3 text-sm text-white shadow-lg">{s.toast}</p>}
      </div>
    </div>
  );
}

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
