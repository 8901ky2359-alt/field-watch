'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { ErrorText, Modal } from './ui';

export const NAV = [
  ['/', 'ホーム'], ['/tasks/', 'やること'], ['/decisions/', '決めること'], ['/questions/', '質問'], ['/meeting/', '打ち合わせ'],
  ['/flow/', 'お金と販売の流れ'], ['/products/', '商品'], ['/plan/', '事業計画'], ['/org/', 'チーム・組織図'],
  ['/simulator/', '収益シミュレーター'], ['/meetings/', '議事録・更新履歴'],
] as const;

const ICON: Record<string, string> = {
  '/': 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', '/tasks/': 'M4 4h16v16H4zM8 12l3 3 5-6', '/decisions/': 'M12 3v18M4 7h16M4 7l-2 7h5zM20 7l-3 7h5z', '/questions/': 'M4 4h16v12H11l-5 5v-5H4z',
};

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
                className={`flex min-h-[44px] items-center rounded px-4 text-[15px] ${on ? 'bg-white font-bold text-forest' : 'text-white/85 hover:bg-white/10 hover:text-white'}`}>{label}</Link>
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
      <header className="bg-forest px-4 pt-[env(safe-area-inset-top)] lg:hidden"><Link href="/" className="flex h-12 items-center text-lg font-bold tracking-[.18em] text-white">BLOCKY</Link></header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-10 max-lg:pb-28">
        {s.stale && <p role="status" className="mb-5 rounded bg-wood-pale px-4 py-3 text-sm text-wood-dark">最新の情報を取得できていません。電波を確認してください。</p>}
        {s.status === 'loading' ? <p className="py-20 text-center text-ink-soft">読み込み中…</p>
          : s.status === 'error' ? <div className="panel mx-auto max-w-md space-y-4 text-center"><p>{s.error}</p><button className="btn-main" onClick={s.reload}>もう一度読み込む</button></div>
            : s.status === 'locked' ? <Unlock />
              : s.items.length === 0 ? <Setup /> : children}
      </main>
      <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
        {menu && <div id="menu" className="max-h-[calc(100dvh-8rem)] space-y-3 overflow-y-auto bg-forest px-2 py-4 shadow-[0_-8px_24px_rgb(0_0_0/.25)]">{links}{account}</div>}
        <nav aria-label="よく使う画面" className="grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
          {NAV.slice(0, 4).map(([href, label]) => {
            const on = path.replace(/\/?$/, '/') === href;
            return <Link key={href} href={href} onClick={() => setMenu(false)} aria-current={on ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? 'font-bold text-forest' : 'text-ink-soft'}`}><Icon d={ICON[href]} />{label}</Link>;
          })}
          <button className="flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] text-ink-soft" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}><Icon d={menu ? 'M5 5l14 14M19 5L5 19' : 'M4 6h16M4 12h16M4 18h16'} />{menu ? '閉じる' : 'メニュー'}</button>
        </nav>
      </div>
      {s.loginOpen && <Login />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 lg:bottom-6 flex justify-center">
        {s.toast && <p className="rounded bg-forest-dark px-5 py-3 text-sm text-white shadow-lg">{s.toast}</p>}
      </div>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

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
