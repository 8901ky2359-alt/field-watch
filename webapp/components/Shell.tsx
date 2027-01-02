'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { ErrorText, Modal } from './ui';

const TABS = [['/team/', 'ホーム'], ['/roadmap/', 'ロードマップ'], ['/tasks/', 'やること'], ['/voices/', 'アンケート'], ['/more/', 'メニュー']] as const;
/** 絵の名前は Art.tsx のもの。/ と /survey/ は、お客さんと同じ画面を別のタブで開く */
export const MORE = [
  ['お客さんに見せる画面', [['/', '販売サイト', 'store'], ['/survey/', 'アンケートの画面', 'phone'], ['/buy/', '購入のテスト', 'truck'], ['/products/', '商品の管理', 'block']]],
  ['話し合う・伝える', [['/decisions/', '決めること', 'contract'], ['/questions/', '質問', 'question'], ['/meeting/', '打ち合わせ', 'talk'], ['/meetings/', '議事録・更新履歴', 'book'], ['/write/', '文章をつくる', 'letter']]],
  ['お金と事業', [['/money/', 'お金の試算', 'money'], ['/simulator/', 'くわしい試算', 'chart'], ['/flow/', 'お金と販売の流れ', 'pie'], ['/org/', 'チーム', 'people'], ['/plan/', 'くわしい事業計画', 'goal']]],
] as const;
export const isPublic = (href: string) => href === '/' || href === '/survey/';

const ICON: Record<string, string> = {
  '/team/': 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', '/roadmap/': 'M5 5h.01M5 12h.01M5 19h.01M10 5h10M10 12h10M10 19h10', '/tasks/': 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6',
  '/voices/': 'M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5', '/more/': 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const s = useStore();
  const page = path.replace(/\/?$/, '/');
  const here = ['/thanks/', '/legal/'].includes(page) ? '/buy/' : page; // 購入の流れは、ひとつの画面として扱う
  const isTab = TABS.some(([h]) => h === here);
  // パスワードを確かめるまでは、お客さんが開いている場合もあるので、メニューの名前も出さない
  const member = s.status === 'ready';
  const side = (href: string, label: string) => <Link key={href} href={href} target={isPublic(href) ? '_blank' : undefined} aria-current={here === href ? 'page' : undefined} className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-[15px] ${here === href ? 'bg-forest font-semibold text-white' : 'hover:bg-[#efeae3]'}`}>{ICON[href] && <Icon d={ICON[href]} />}{label}</Link>;

  return (
    <div className={member ? 'lg:grid lg:min-h-screen lg:grid-cols-[240px_minmax(0,1fr)]' : ''}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">本文へ移動</a>
      {member && <aside className="hidden border-r border-line lg:block">
        <nav aria-label="メイン" className="sticky top-0 h-screen overflow-y-auto px-3 py-7">
          <p className="mb-5 px-3 text-xl font-bold tracking-[.16em] text-forest">BLOCKY</p>
          {TABS.slice(0, 4).map(([h, l]) => side(h, l))}
          {MORE.map(([title, links]) => <div key={title} className="mt-5"><p className="mb-1 px-3 text-xs text-ink-soft">{title}</p>{links.map(([h, l]) => side(h, l))}</div>)}
        </nav>
      </aside>}
      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-44 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-8 lg:py-10">
        {!isTab && s.status === 'ready' && <Link href="/more/" className="mb-1 inline-flex min-h-[44px] items-center gap-1 pr-4 text-[17px] text-forest-mid lg:hidden"><Icon d="M15 5l-7 7 7 7" />メニュー</Link>}
        {s.stale && <p role="status" className="mb-5 rounded bg-wood-pale px-4 py-3 text-sm text-wood-dark">最新の情報を取得できていません。電波を確認してください。</p>}
        {s.status === 'loading' ? <p className="py-20 text-center text-ink-soft">読み込み中…</p>
          : s.status === 'error' ? <div className="panel mx-auto max-w-md space-y-4 text-center"><p>{s.error}</p><button className="btn-main" onClick={s.reload}>もう一度読み込む</button></div>
            : s.status === 'locked' ? <Unlock />
              : s.items.length === 0 ? <Setup /> : children}
      </main>
      {member && <nav aria-label="メニュー" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {TABS.map(([href, label]) => {
          const on = href === here || (href === '/more/' && !isTab);
          return <Link key={href} href={href} aria-current={href === here ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[11px] ${on ? 'font-semibold text-forest' : 'text-[#6e6a66]'}`}><Icon d={ICON[href]} bold={on} />{label}</Link>;
        })}
      </nav>}
      {s.loginOpen && <Login />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-40 z-50 lg:bottom-6 flex justify-center">
        {s.toast && <p className="rounded bg-forest-dark px-5 py-3 text-sm text-white shadow-lg">{s.toast}</p>}
      </div>
    </div>
  );
}

const Icon = ({ d, bold }: { d: string; bold?: boolean }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={bold ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function Login() {
  const s = useStore();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="編集する" onClose={() => s.setLoginOpen(false)}>
      {!s.editConfigured ? <p className="text-sm">編集用のパスワードがまだ設定されていません。サーバーの管理画面で EDIT_CODE（8文字以上）を登録すると、編集できるようになります。</p> : (
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError('');
          try { await s.login({ name: name.trim(), code: code.trim() }); } catch (err) { setError((err as Error).message); setBusy(false); }
        }}>
          <label className="block text-sm font-medium">あなたの名前<input className="field mt-1" required maxLength={50} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block text-sm font-medium">編集用のパスワード<input className="field mt-1" type="password" required autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <p className="text-xs text-ink-soft">名前は更新履歴に残ります。入力内容はこの端末に保存されるので、共用の端末では使い終わったら「編集を終了」を押してください。</p>
          <ErrorText>{error}</ErrorText>
          <button className="btn-main w-full" disabled={busy}>{busy ? '確認中…' : '編集を始める'}</button>
        </form>
      )}
    </Modal>
  );
}

/** 管理者ページの入口。閲覧用と編集用の、どちらのパスワードも同じ欄で受ける */
function Unlock() {
  const s = useStore();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ask, setAsk] = useState(false); // 編集用だと分かったら、名前を聞く
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto flex min-h-[70svh] max-w-sm flex-col justify-center">
      <p className="text-center text-xl font-bold tracking-[.22em] text-wood">BLOCKY</p>
      <h1 className="mt-2 text-center text-[30px] font-bold leading-tight">管理者ページ</h1>
      <form className="mt-8 space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setError(''); setBusy(true);
        try { if (await s.unlock(code.trim(), ask ? name.trim() : undefined) === 'name') setAsk(true); else return; } catch (err) { setError((err as Error).message); }
        setBusy(false);
      }}>
        <label className="block text-[15px] font-medium">パスワード<input className="field mt-1 min-h-[54px]" type="password" required autoComplete="current-password" readOnly={ask} value={code} onChange={(e) => setCode(e.target.value)} /></label>
        {ask ? <label className="block text-[15px] font-medium">あなたの名前<input className="field mt-1 min-h-[54px]" required autoFocus maxLength={50} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /><span className="mt-1 block text-sm font-normal text-ink-soft">だれが書きかえたかを、履歴に残します。</span></label>
          : <p className="text-sm text-ink-soft">閲覧用は見るだけ、編集用は書きかえもできます。</p>}
        <ErrorText>{error}</ErrorText>
        <button className="btn-main min-h-[56px] w-full text-[18px]" disabled={busy}>{busy ? '確認中…' : ask ? '編集できる状態で入る' : '入る'}</button>
      </form>
      <Link href="/" className="mx-auto mt-8 inline-flex min-h-[44px] items-center text-[15px] text-ink-soft hover:underline">販売サイトへ</Link>
    </div>
  );
}

function Setup() {
  return (
    <div className="panel mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-bold">初期データを読み込む</h1>
      <p className="text-sm">まだデータがありません。受け取った初期データのファイル（blocky-seed.json）を選ぶと、タスク・事業計画・商品などが登録され、全員の画面に表示されます。</p>
      <ImportFile />
    </div>
  );
}

/** データファイルを読み込む。自分たちで書きかえた内容は、そのまま残る */
export function ImportFile() {
  const s = useStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      {!s.editor ? <button className="btn-main" onClick={() => s.setLoginOpen(true)}>編集できるようにする</button> : (
        <label className="block text-sm font-medium">データファイル
          <input type="file" accept=".json,application/json" disabled={busy} className="mt-2 block min-h-[44px] w-full py-2" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setError('');
            try {
              let body; try { body = JSON.parse(await file.text()); } catch { throw new Error('このファイルは読み込めません。受け取った .json ファイルを選んでください'); }
              const r = await s.importItems(body?.items);
              s.notify(r.added || r.updated ? `${r.added}件を追加、${r.updated}件を更新しました` : '新しいデータはありませんでした'); setBusy(false);
            } catch (err) { setError((err as Error).message); setBusy(false); }
          }} />
        </label>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
