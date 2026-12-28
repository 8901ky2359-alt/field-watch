'use client';

import Link from 'next/link';
import { Scene } from '@/components/Art';
import { MORE } from '@/components/Shell';
import { PageHead } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function More() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <PageHead title="その他" />
      {MORE.map(([title, links]) => (
        <section key={title}><h2 className="mb-2 px-4 text-[15px] text-ink-soft">{title}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{links.map(([href, l, art]) => <li key={href}><Link href={href} className="block overflow-hidden rounded-2xl bg-white hover:bg-forest-pale"><Scene name={art} /><span className="flex min-h-[48px] items-center px-3 text-[15px] font-medium leading-snug">{l}</span></Link></li>)}</ul>
        </section>
      ))}
      <section><h2 className="mb-2 px-4 text-[15px] text-ink-soft">編集</h2>
        <div className="group-list">{s.editor ? <><p className="flex min-h-[54px] items-center px-4 text-[17px]">{s.editor.name}さんとして編集中</p><button className="min-h-[54px] w-full px-4 text-left text-[17px] text-alert hover:bg-paper" onClick={s.logout}>編集を終了</button></> : <button className="min-h-[54px] w-full px-4 text-left text-[17px] font-medium text-forest-mid hover:bg-paper" onClick={() => s.setLoginOpen(true)}>編集コードを入れる</button>}</div>
      </section>
    </div>
  );
}
