'use client';

import Link from 'next/link';
import { Scene } from '@/components/Art';
import { ImportFile, isPublic, MORE } from '@/components/Shell';
import { Chevron, PageHead } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function More() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <PageHead title="メニュー" />
      {MORE.map(([title, links]) => (
        <section key={title}><h2 className="mb-2 px-4 text-[15px] text-ink-soft">{title}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{links.map(([href, l, art]) => <li key={href}><Link href={href} target={isPublic(href) ? '_blank' : undefined} className="block overflow-hidden rounded-2xl bg-card hover:bg-forest-pale"><Scene name={art} /><span className="flex min-h-[48px] items-center px-3 text-[15px] font-medium leading-snug">{l}</span></Link></li>)}</ul>
        </section>
      ))}
      <details className="group"><summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1 px-4 text-[15px] text-ink-soft [&::-webkit-details-marker]:hidden">データファイルを読み込む<Chevron /></summary><div className="panel"><p className="mb-3 text-[15px]">新しい内容を追加・更新します。自分たちで書きかえたところや、つけたチェックは残ります。</p><ImportFile /></div></details>
      <section><h2 className="mb-2 px-4 text-[15px] text-ink-soft">ログイン</h2>
        <div className="group-list">{s.editor ? <><p className="flex min-h-[54px] items-center px-4 text-[17px]">{s.editor.name}さんとして編集中</p><button className="min-h-[54px] w-full px-4 text-left text-[17px] text-alert hover:bg-paper" onClick={s.logout}>編集を終了</button></> : <button className="min-h-[54px] w-full px-4 text-left text-[17px] font-medium text-forest-mid hover:bg-paper" onClick={() => s.setLoginOpen(true)}>編集できるようにする</button>}<button className="min-h-[54px] w-full px-4 text-left text-[17px] hover:bg-paper" onClick={s.leave}>ログアウト</button></div>
      </section>
    </div>
  );
}
