'use client';

import { Scene, type ArtName } from './Art';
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
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 text-xs font-medium leading-6 ${TONES[children] ?? 'bg-[#eceeea] text-ink-soft'}`}>{children}</span>
);

export function PageHead({ title, lead, art, children }: { title: string; lead?: string; art?: ArtName; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 lg:mb-7 lg:gap-4">
      {art && <Scene name={art} className="h-[132px] w-full rounded-3xl sm:h-[190px]" />}
      <div className="max-w-2xl">
        <h1 className="text-[30px] font-bold tracking-tight lg:text-[34px]">{title}</h1>
        {lead && <p className="mt-1 text-[15px] text-ink-soft">{lead}</p>}
      </div>
      {children && <div className="flex w-full gap-2 empty:hidden sm:w-auto [&>.btn]:grow [&>.btn]:px-3">{children}</div>}
    </div>
  );
}

/** 画面の主な操作。スマホでは親指が届く右下に固定する */
export const AddButton = ({ children, onClick }: { children: string; onClick(): void }) => (
  <button type="button" onClick={onClick} className="btn-main max-lg:fixed max-lg:bottom-[calc(5rem+env(safe-area-inset-bottom))] max-lg:right-4 max-lg:z-20 max-lg:h-14 max-lg:rounded-full max-lg:px-6 max-lg:text-[15px] max-lg:font-bold max-lg:shadow-[0_4px_16px_rgb(0_0_0/.3)]"><span aria-hidden="true" className="mr-1.5 text-xl leading-none lg:hidden">＋</span>{children}</button>
);

/** iPhone風の切り替え */
export function Segment<T extends string>({ options, value, onChange, label }: { options: readonly (T | readonly [T, string])[]; value: T; onChange(v: T): void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-[#e3e7e1] p-1">
      {options.map((o) => { const [v, l] = typeof o === 'string' ? [o, o] : o; return <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`min-h-[44px] min-w-0 flex-1 rounded-[9px] px-1 text-[15px] leading-tight ${v === value ? 'bg-white font-semibold text-forest shadow-sm' : 'text-ink-soft'}`}>{l}</button>; })}
    </div>
  );
}

/** 長い説明をたたむ */
export const More = ({ children, label = 'くわしく' }: { children: React.ReactNode; label?: string }) => <details className="group"><summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1 text-[15px] text-forest-mid [&::-webkit-details-marker]:hidden">{label}<Chevron /></summary><div className="pb-2">{children}</div></details>;

/** 進み具合の輪 */
export function Ring({ value, size, label, children }: { value: number; size: number; label: string; children: React.ReactNode }) {
  const v = Math.max(0, Math.min(100, value)), r = 45, len = 2 * Math.PI * r;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r={r} fill="none" stroke="#e3e7e1" strokeWidth="8" />{v > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke="#2f5a47" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(v / 100) * len} ${len}`} />}</svg>
      <div className="relative">{children}</div>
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
      className={`${wide ? 'max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none sm:max-w-xl' : 'max-w-md'} m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-ink`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white pb-2 pl-4 pr-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:pl-5">
        <h2 className="font-bold">{title}</h2>
        <button type="button" className="btn-text" onClick={onClose}>閉じる</button>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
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
        if (url.length > 7000) { copy(text(), '長いのでコピーしました。LINEに貼り付けてください'); return; }
        if (!window.open(url, '_blank', 'noopener')) notify('LINEを開いています');
      }}>LINEで送る</button>
    </>
  );
}

export function useCopy() {
  const { notify } = useStore();
  return async (text: string, done = 'コピーしました') => {
    try { await navigator.clipboard.writeText(text); notify(done); } catch { notify('コピーできませんでした。文章を長押ししてコピーしてください'); }
  };
}

export const Right = () => <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="#a3aca5" strokeWidth="2.4" aria-hidden="true" className="shrink-0"><path d="M7 4l6 6-6 6" /></svg>;
export const Chevron = () => <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180"><path d="M4 7l6 6 6-6" /></svg>;
