'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { blank, FIELDS, KIND_LABEL, type Field, type Item, type Kind } from '@/lib/kinds';
import { photoUrl, shrink } from '@/lib/image';
import { ApiError, useItems, useStore } from '@/lib/store';
import { day } from '@/lib/format';
import { roadOf, stepOf } from '@/lib/road';
import { Badge, Chevron, ErrorText, Lines, Modal, Segment } from './ui';
import History from './History';

type FormKind = Exclude<Kind, 'scenario'>;
export type FormTarget = { kind: FormKind; item?: Item; preset?: Record<string, unknown>; /** 開いたときに変えておく項目 */ set?: Record<string, unknown> };

/** どの画面からも同じ編集フォームを開くための入口 */
export function useForm() {
  const [target, setTarget] = useState<FormTarget | null>(null);
  const { ensureEditor, editor } = useStore();
  return {
    // 既にある内容は、編集用のパスワードがなくても見られる
    open: (t: FormTarget) => { if (t.item || ensureEditor()) setTarget(t); },
    node: target && (!editor && target.item) ? <ReadView target={target} onClose={() => setTarget(null)} /> : target && <ItemForm key={target.item?.id ?? 'new'} target={target} onClose={() => setTarget(null)} />,
  };
}

const WRITABLE = ['task', 'decision', 'question'];
const WriteLink = ({ item }: { item: Item }) => <Link href={`/write/?about=${item.id}`} className="btn w-full">これについて文章をつくる</Link>;

function ReadView({ target: { kind, item }, onClose }: { target: FormTarget; onClose(): void }) {
  const { setLoginOpen } = useStore();
  const d = item!.data as Record<string, unknown>;
  return (
    <Modal wide title={KIND_LABEL[kind]} onClose={onClose}>
      {!!(d.photos as string[] | undefined)?.length && <div className="mb-4 grid grid-cols-2 gap-2">{(d.photos as string[]).map((k, i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={k} src={photoUrl(k)} alt={`写真${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />)}</div>}
      <dl className="space-y-4">
        {FIELDS[kind].filter((f) => d[f.name] && f.type !== 'photos' && f.name !== 'order' && f.name !== 'layout' && f.name !== 'page' && f.name !== 'step').map((f) => (
          <div key={f.name}><dt className="text-sm text-ink-soft">{f.label}</dt><dd className={f.name === 'title' || f.name === 'name' ? 'text-xl font-bold' : ''}>
            {f.type === 'date' ? day(d[f.name] as string) : f.name === 'status' ? <Badge>{d[f.name] as string}</Badge> : f.type === 'long' ? <Lines lines={(d[f.name] as string).split('\n')} /> : typeof d[f.name] === 'number' ? (d[f.name] as number).toLocaleString() : String(d[f.name])}
          </dd></div>
        ))}
      </dl>
      <div className="mt-6 space-y-2">{WRITABLE.includes(kind) && <WriteLink item={item!} />}<button className="btn-main w-full" onClick={() => setLoginOpen(true)}>編集する</button></div>
    </Modal>
  );
}

function ItemForm({ target, onClose }: { target: FormTarget; onClose(): void }) {
  const store = useStore();
  const { kind, item } = target;
  const [data, setData] = useState<Record<string, unknown>>(() => ({ ...blank(kind), ...target.preset, ...(item?.data as object), ...target.set }));
  const [base, setBase] = useState(item);
  const [initial] = useState(() => JSON.stringify(data));
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [ask, setAsk] = useState<'' | 'delete' | 'discard'>('');

  // 409 のあと最新版が届いていれば、次の保存はその版を元にする
  const latest = base && store.items.find((i) => i.id === base.id);
  const set = (name: string, v: unknown) => { setData((d) => ({ ...d, [name]: v })); setAsk(''); };
  const close = () => { if (busy) return; if (JSON.stringify(data) !== initial && ask !== 'discard') setAsk('discard'); else onClose(); };

  async function run(label: string, fn: () => Promise<unknown>, done: string) {
    setBusy(label); setError(''); setFields({});
    try { await fn(); store.notify(done); onClose(); } catch (e) {
      const err = e as ApiError;
      setFields(err.fields ?? {});
      setError(err.code === 'conflict' ? 'ほかの人が先に更新しました。閉じて最新の内容を確認するか、このまま上書きする場合はもう一度保存してください。' : err.message);
      if (err.code === 'conflict') setBase((b) => b && { ...b, version: -1 });
      setBusy('');
    }
  }
  const current = base && base.version === -1 ? latest : base;

  return (
    <Modal wide title={`${KIND_LABEL[kind]}を${item ? '編集' : '追加'}`} onClose={close}>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (item && !current) { setError('このデータはほかの人が削除しました。'); return; }
        run('save', () => (current ? store.update(current, data) : store.create(kind, data)), '保存しました');
      }}>
        {[false, true].map((more) => {
          const list = FIELDS[kind].filter((f) => !!f.more === more);
          const grid = (
            <div className="grid grid-cols-2 gap-x-3 gap-y-5">
              {list.map((f) => <div key={f.name} className={f.half ? (f.type === 'text' ? 'col-span-2 min-[420px]:col-span-1' : 'col-span-1') : 'col-span-2'}><Input kind={kind} field={f} value={data[f.name]} error={fields[f.name]} onChange={(v) => set(f.name, v)} item={item} /></div>)}
            </div>
          );
          if (!more) return <div key="main">{grid}</div>;
          return list.length > 0 && <details key="more" className="group mt-4" open={list.some((f) => fields[f.name]) || undefined}><summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-[15px] text-ink-soft [&::-webkit-details-marker]:hidden">くわしい項目<Chevron /></summary><div className="pt-2">{grid}</div></details>;
        })}
        {item && WRITABLE.includes(kind) && <div className="mt-5"><WriteLink item={item} /></div>}
        <div className="sticky bottom-0 -mx-4 mt-5 space-y-3 border-t border-line bg-white px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 sm:-mx-5 sm:px-5">
          <ErrorText>{error}</ErrorText>
          {ask ? (
            <div className="flex flex-wrap items-center gap-3 rounded bg-alert-pale p-3 text-sm">
              <span className="grow">{ask === 'delete' ? '削除すると一覧から消えます。よろしいですか？' : '保存していない変更があります。破棄しますか？'}</span>
              <button type="button" className="btn" onClick={() => setAsk('')}>戻る</button>
              <button type="button" className="btn border-alert text-alert" disabled={!!busy} onClick={() => (ask === 'delete' && current ? run('delete', () => store.remove(current), '削除しました') : onClose())}>
                {ask === 'delete' ? '削除する' : '破棄する'}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {item ? <button type="button" className="btn-text text-alert" disabled={!!busy} onClick={() => setAsk('delete')}>削除</button> : <span />}
              <button className="btn-main min-h-[48px] min-w-[10rem] text-base sm:text-sm" disabled={!!busy}>{busy === 'save' ? '保存中…' : '保存する'}</button>
            </div>
          )}
        </div>
      </form>
      {item && <details className="mt-5 border-t border-line pt-3"><summary className="cursor-pointer py-2 text-sm font-medium text-forest">更新履歴</summary><History itemId={item.id} /></details>}
    </Modal>
  );
}

function Input({ kind, field: f, value, error, onChange, item }: { item?: Item; kind: FormKind; field: Field; value: unknown; error?: string; onChange(v: unknown): void }) {
  const id = useId();
  const { items } = useStore();
  const suggestions = useMemo(() => {
    if (!f.suggest) return [];
    const pool = items.flatMap((i) => (i.kind === kind || (f.name === 'assignee' && (i.kind === 'task' || i.kind === 'decision')) ? [(i.data as Record<string, unknown>)[f.name]] : []));
    if (f.name === 'from' || f.name === 'to') pool.push(...items.flatMap((i) => (i.kind === 'member' && (i.data as { group: string }).group === 'core' ? [(i.data as { name: string }).name] : [])));
    return [...new Set(pool.filter((v): v is string => typeof v === 'string' && !!v))];
  }, [items, f, kind]);
  const common = { id, className: 'field', required: f.required, 'aria-invalid': !!error, 'aria-describedby': error || f.hint ? `${id}-help` : undefined };
  const text = (value as string) ?? '';
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-soft">{f.label}{f.required && <span className="ml-1 text-xs font-normal text-alert">必須</span>}</label>
      {f.type === 'long' ? <textarea {...common} rows={f.name === 'body' ? 10 : 3} value={text} onChange={(e) => onChange(e.target.value)} />
        : f.seg ? <Segment label={f.label} options={f.options as string[]} value={text} onChange={onChange} />
        : f.people ? <People common={common} value={text} onChange={onChange} />
        : f.name === 'step' ? <StepSelect common={common} item={item as Item<'task'> | undefined} value={text} onChange={onChange} />
        : f.type === 'select' ? (
          <select {...common} value={text} onChange={(e) => onChange(e.target.value)}>
            {f.options!.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
          </select>
        ) : f.type === 'photos' ? <Photos id={id} value={(value as string[]) ?? []} onChange={onChange} />
          : f.type === 'num' ? <input {...common} type="number" inputMode="decimal" step="any" value={(value as number | null) ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
            : <input {...common} type={f.type === 'date' ? 'date' : 'text'} list={suggestions.length ? `${id}-list` : undefined} value={text} onChange={(e) => onChange(e.target.value)} />}
      {suggestions.length > 0 && <datalist id={`${id}-list`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
      {(error || f.hint) && <p id={`${id}-help`} className={`mt-1 text-xs ${error ? 'text-alert' : 'text-ink-soft'}`}>{error || f.hint}</p>}
    </>
  );
}

function StepSelect({ common, item, value, onChange }: { common: React.SelectHTMLAttributes<HTMLSelectElement>; item?: Item<'task'>; value: string; onChange(v: string): void }) {
  const road = roadOf(useItems('section'));
  const now = road.some((s) => s.id === value) ? value : item ? stepOf({ ...item, data: { ...item.data, step: '' } }, road) : '';
  return <select {...common} value={now} onChange={(e) => onChange(e.target.value)}>{!now && <option value="">入れない</option>}{road.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {s.data.title}</option>)}</select>;
}

function People({ common, value, onChange }: { common: React.InputHTMLAttributes<HTMLInputElement>; value: string; onChange(v: string): void }) {
  const goal = useItems('goal')[0]?.data;
  const names = goal ? [goal.partnerA, goal.partnerB, `${goal.partnerA}・${goal.partnerB}`].filter((n) => n && n !== '・') : [];
  const [other, setOther] = useState(!!value && !names.includes(value));
  return (
    <div className="space-y-2">
      <Segment label="誰が" options={[...names.map((n) => (n.includes('・') ? [n, 'ふたり'] as const : n)), ['ほか', 'ほか'] as const]} value={other ? 'ほか' : value} onChange={(v) => { setOther(v === 'ほか'); onChange(v === 'ほか' ? '' : v); }} />
      {(other || !names.length) && <input {...common} type="text" placeholder="名前" value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

function Photos({ id, value, onChange }: { id: string; value: string[]; onChange(v: string[]): void }) {
  const { uploadPhoto } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((k, i) => (
            <li key={k}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(k)} alt={`写真${i + 1}`} className="aspect-square w-full rounded object-cover" />
              <button type="button" className="btn-text w-full justify-center" onClick={() => onChange(value.filter((x) => x !== k))}>外す</button>
            </li>
          ))}
        </ul>
      )}
      <input id={id} type="file" accept="image/*" multiple disabled={busy || value.length >= 12} className="block w-full text-sm file:mr-3 file:min-h-[44px] file:rounded file:border file:border-solid file:border-forest/30 file:bg-white file:px-4 file:text-forest"
        onChange={async (e) => {
          const input = e.currentTarget;
          const files = [...(input.files ?? [])].slice(0, 12 - value.length);
          setBusy(true); setError('');
          const added = [...value];
          try { for (const f of files) { added.push(await uploadPhoto(await shrink(f))); onChange([...added]); } } catch (err) { setError((err as Error).message); }
          input.value = ''; setBusy(false);
        }} />
      <p className="text-xs text-ink-soft">{busy ? '送信中…' : '最大12枚。写真に含まれる撮影場所の情報は取り除いて保存します'}</p>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
