'use client';

import Link from 'next/link';
import { MORE } from '@/components/Shell';
import { PageHead, Right } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function More() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <PageHead title="その他" />
      {MORE.map(([title, links]) => (
        <section key={title}><h2 className="mb-2 px-4 text-[15px] text-ink-soft">{title}</h2>
          <ul className="group-list">{links.map(([href, l, sub]) => <li key={href}><Link href={href} className="flex min-h-[60px] items-center gap-3 px-4 py-2 hover:bg-paper"><span className="grow"><span className="block text-[17px]">{l}</span><span className="block text-sm text-ink-soft">{sub}</span></span><Right /></Link></li>)}</ul>
        </section>
      ))}
      <section><h2 className="mb-2 px-4 text-[15px] text-ink-soft">編集</h2>
        <div className="group-list">{s.editor ? <><p className="flex min-h-[54px] items-center px-4 text-[17px]">{s.editor.name}さんとして編集中</p><button className="min-h-[54px] w-full px-4 text-left text-[17px] text-alert hover:bg-paper" onClick={s.logout}>編集を終了</button></> : <button className="min-h-[54px] w-full px-4 text-left text-[17px] font-medium text-forest-mid hover:bg-paper" onClick={() => s.setLoginOpen(true)}>編集コードを入れる</button>}</div>
      </section>
    </div>
  );
}
