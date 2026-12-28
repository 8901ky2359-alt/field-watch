'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';

const TONES: Record<string, string> = {
  未回答: 'bg-wood-pale text-wood-dark', 回答済み: 'bg-forest text-white',
  完了: 'bg-forest text-white', 決定済み: 'bg-forest text-white', 確定: 'bg-forest text-white', 実績: 'bg-forest text-white', 確認済み: 'bg-forest text-white', 販売中: 'bg-forest text-white',
  進行中: 'bg-forest-pale text-forest', 検討中: 'bg-forest-pale text-forest', 見積: 'bg-forest-pale text-forest', 方針: 'bg-forest-pale text-forest',
  確認待ち: 'bg-wood-pale text-wood-dark', 仮: 'bg-wood-pale text-wood-dark', 仮定: 'bg-wood-pale text-wood-dark', 未確認: 'bg-wood-pale text-wood-dark',
  期限切れ: 'bg-alert-pale text-alert',
};
export const Badge = ({ children }: { children: string }) => (
  <span className={`inline-block whitespace-nowrap rounded px-2 text-xs font-medium leading-6 ${TONES[children] ?? 'border border-line bg-white text-ink-soft leading-[22px]'}`}>{children}</span>
);

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold sm:text-[28px]">{title}</h1>
        {lead && <p className="mt-1 text-sm text-ink-soft">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export const Bar = ({ value, label }: { value: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-[#dfe6e0]">
    <div className="h-full rounded-full bg-forest" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
);

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="panel text-center text-sm text-ink-soft">{children}</p>;

export function Modal({ title, onClose, children, wide }: { title: string; onClose(): void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${wide ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-md bg-white p-0 text-ink`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white py-2 pl-5 pr-2">
        <h2 className="font-bold">{title}</h2>
        <button type="button" className="btn-text" onClick={onClose}>閉じる</button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export const ErrorText = ({ children }: { children?: string }) => (children ? <p role="alert" className="rounded bg-alert-pale px-3 py-2 text-sm text-alert">{children}</p> : null);

type Block = { heading: string; lines: string[] };
export function parseBlocks(body: string): Block[] {
  const out: Block[] = [{ heading: '', lines: [] }];
  for (const line of body.split('\n')) {
    if (line.startsWith('### ')) out.push({ heading: line.slice(4), lines: [] });
    else out[out.length - 1].lines.push(line);
  }
  return out.filter((b) => b.heading || b.lines.some((l) => l.trim()));
}
export function Lines({ lines }: { lines: string[] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length} className="my-1 list-disc space-y-0.5 pl-5 marker:text-wood">{list.map((l, i) => <li key={i}>{l}</li>)}</ul>);
    list = [];
  };
  for (const l of lines) {
    if (l.startsWith('- ')) list.push(l.slice(2));
    else { flush(); if (l.trim()) out.push(<p key={out.length} className="my-1">{l}</p>); }
  }
  flush();
  return <div className="break-words text-[15px]">{out}</div>;
}

/** LINEの送信画面を開く。URLに載らない長さのときはコピーに切り替える */
export function LineButtons({ text, small }: { text(): string; small?: boolean }) {
  const { notify } = useStore();
  const copy = useCopy();
  const cls = small ? 'btn-text' : 'btn';
  return (
    <>
      <button type="button" className={cls} onClick={() => {
        const url = `https://line.me/R/share?text=${encodeURIComponent(text())}`;
        if (url.length > 7000) { copy(text()); return; }
        if (!window.open(url, '_blank', 'noopener')) notify('LINEを開いています');
      }}>LINEで送る</button>
      <button type="button" className={cls} onClick={() => copy(text())}>文章をコピー</button>
    </>
  );
}

export function useCopy() {
  const { notify } = useStore();
  return async (text: string) => {
    try { await navigator.clipboard.writeText(text); notify('コピーしました。LINEに貼り付けてください'); } catch { notify('コピーできませんでした。文章を長押ししてコピーしてください'); }
  };
}
