'use client';

import { useCallback, useEffect, useState } from 'react';
import { stamp } from '@/lib/format';
import { FIELDS, KIND_LABEL, type Item } from '@/lib/kinds';
import { useStore, type Change, type HistoryEntry } from '@/lib/store';
import { SIM_LABEL } from '@/lib/simFields';
import { ErrorText } from './ui';

const ACTION: Record<string, string> = { create: '追加', update: '更新', delete: '削除', import: '読み込み' };

function label(e: HistoryEntry, c: Change) {
  if (e.kind === 'import') return c.field;
  if (e.kind === 'scenario') {
    const [group, key] = c.field.split('.');
    if (key) return `${SIM_LABEL[key as keyof typeof SIM_LABEL] ?? key}${group === 'basis' ? '（根拠）' : ''}`;
    return c.field === 'name' ? '名前' : '補足';
  }
  return FIELDS[e.kind].find((f) => f.name === c.field)?.label ?? c.field;
}
const show = (v: unknown, c: Change, items: Item[]) => {
  if (c.field === 'step' && v) return items.flatMap((i) => (i.id === v ? [(i.data as { title: string }).title] : []))[0] ?? '（消えたステップ）';
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '（空）';
  if (Array.isArray(v)) return `${v.length}${c.field === 'tasks' ? '件' : '枚'}`;
  const s = typeof v === 'number' ? v.toLocaleString() : String(v);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
};

export default function History({ itemId }: { itemId?: string }) {
  const { history, items } = useStore();
  const [rows, setRows] = useState<HistoryEntry[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (before = 0) => {
    setError('');
    try {
      const next = await history(itemId, before);
      setRows((r) => (before && r ? [...r, ...next] : next));
      setMore(next.length === 50);
    } catch (e) { setError((e as Error).message); }
  // history はデータ更新のたびに作り直されるため、対象が変わったときだけ読む
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="space-y-2"><ErrorText>{error}</ErrorText><button className="btn" onClick={() => load()}>もう一度読み込む</button></div>;
  if (!rows) return <p className="py-3 text-sm text-ink-soft">読み込み中…</p>;
  if (!rows.length) return <p className="py-3 text-sm text-ink-soft">まだ変更はありません。</p>;
  return (
    <>
      <ol className="divide-y divide-line">
        {rows.map((e) => (
          <li key={e.id} className="py-3 text-sm">
            <p className="num text-xs text-ink-soft">{stamp(e.at)}　{e.by}</p>
            <p className="font-medium">{e.kind !== 'import' && `${KIND_LABEL[e.kind]}を${ACTION[e.action]}：`}{e.title}</p>
            {e.action === 'update' && (
              <ul className="mt-1 space-y-0.5 text-ink-soft">
                {e.changes.map((c) => <li key={c.field} className="break-words">{label(e, c)}：{show(c.from, c, items)} → <span className="text-ink">{show(c.to, c, items)}</span></li>)}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {more && <button className="btn mt-3" onClick={() => load(rows[rows.length - 1].id)}>さらに表示</button>}
    </>
  );
}
