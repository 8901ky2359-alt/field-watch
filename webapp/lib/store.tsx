'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { byOrder } from './format';
import type { Answer } from './survey';
import type { DataOf, Item, Kind } from './kinds';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string> = {}) { super(message); }
}
type Editor = { name: string; code: string };
export type Change = { field: string; from: unknown; to: unknown };
export type HistoryEntry = { id: number; itemId: string; kind: Kind | 'import'; action: string; title: string; changes: Change[]; by: string; at: string };

const EDITOR_KEY = 'blocky-editor';
const VIEW_KEY = 'blocky-view-code';

type Store = {
  items: Item[]; status: 'loading' | 'ready' | 'locked' | 'error'; error: string; stale: boolean; editConfigured: boolean;
  editor: Editor | null; loginOpen: boolean; toast: string;
  setLoginOpen(v: boolean): void; login(e: Editor): Promise<void>; logout(): void; 
  /** 管理者ページに入る。編集用のパスワードなのに名前がまだのときは、入らずに 'name' を返す */
  unlock(code: string, name?: string): Promise<'ok' | 'name'>; leave(): void;
  reload(): Promise<void>; notify(msg: string): void;
  /** 編集できる状態なら true。まだなら編集用パスワードの入力画面を開く */
  ensureEditor(): boolean;
  create<K extends Kind>(kind: K, data: unknown): Promise<Item<K>>;
  update<K extends Kind>(item: Item<K>, data: DataOf[K] | unknown): Promise<Item<K>>;
  remove(item: Item): Promise<void>;
  importItems(items: unknown): Promise<{ added: number; updated: number; skipped: number }>;
  uploadPhoto(blob: Blob): Promise<string>;
  payMode(): Promise<'off' | 'test' | 'live'>;
  checkout(order: { productId: string; quantity: number; price: number; attempt: string }): Promise<{ url: string }>;
  listAnswers(): Promise<Answer[]>;
  deleteAnswer(id: string): Promise<unknown>;
  checkoutResult(id: string): Promise<{ paid: boolean; amount: number }>;
  history(item?: string, before?: number): Promise<HistoryEntry[]>;
};
const Ctx = createContext<Store | null>(null);

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, v: string | null) => { try { v === null ? localStorage.removeItem(key) : localStorage.setItem(key, v); } catch { /* プライベートブラウズ等 */ } };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [status, setStatus] = useState<Store['status']>('loading');
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [editConfigured, setEditConfigured] = useState(true);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [toast, setToast] = useState('');
  const editorRef = useRef<Editor | null>(null);
  const viewRef = useRef('');
  const loaded = useRef(false);
  const writes = useRef(0);

  const saveEditor = useCallback((e: Editor | null) => {
    editorRef.current = e; setEditor(e); write(EDITOR_KEY, e && JSON.stringify(e));
  }, []);

  const call = useCallback(async (path: string, init: RequestInit = {}, as?: Editor) => {
    const who = as ?? editorRef.current;
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (who) { headers['x-edit-code'] = encodeURIComponent(who.code); headers['x-editor'] = encodeURIComponent(who.name); }
    if (viewRef.current) headers['x-view-code'] = encodeURIComponent(viewRef.current);
    let res: Response;
    try { res = await fetch(path, { ...init, headers }); } catch { throw new ApiError(0, 'offline', '通信できませんでした。電波を確認して、もう一度お試しください'); }
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) {
      throw new ApiError(res.status, body?.error ?? 'bad_response', body?.message ?? 'サーバーから正しい応答がありませんでした', body?.fields);
    }
    return body;
  }, []);

  const reload = useCallback(async () => {
    const at = writes.current;
    try {
      const body = await call('/api/state');
      if (at !== writes.current) return; // 取得中に保存した内容を古いデータで戻さない
      setItems(body.items); setEditConfigured(body.editConfigured); setStatus('ready'); setStale(false); loaded.current = true;
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        // 無効になったコードを送り続けない
        saveEditor(null); viewRef.current = ''; write(VIEW_KEY, null); loaded.current = false; setItems([]); setStatus('locked');
      } else if (loaded.current) setStale(true);
      else { setError(err.message); setStatus('error'); }
    }
  }, [call, saveEditor]);

  useEffect(() => {
    viewRef.current = read(VIEW_KEY) ?? '';
    try { const e = JSON.parse(read(EDITOR_KEY) ?? 'null'); if (e?.name && e?.code) { editorRef.current = e; setEditor(e); } } catch { /* 壊れた保存値は無視 */ }
    reload();
    const tick = () => { if (document.visibilityState === 'visible' && loaded.current) reload(); };
    const timer = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    // 旧アプリのキャッシュを片付ける sw.js を受け取らせる
    navigator.serviceWorker?.getRegistrations().then((rs) => rs.forEach((r) => r.update().catch(() => {}))).catch(() => {});
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [reload]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  // 支払いとアンケートは、共有データの編集ではないので、画面の更新に左右されないよう分けておく
  const pay = useMemo(() => ({
    async payMode() { return (await call('/api/checkout')).mode; },
    checkout: (order: unknown) => call('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(order) }),
    listAnswers: async () => (await call('/api/survey')).answers as Answer[],
    deleteAnswer: (id: string) => call(`/api/survey/${id}`, { method: 'DELETE' }),
    checkoutResult: (id: string) => call(`/api/checkout?id=${encodeURIComponent(id)}`),
  }), [call]);

  const store = useMemo<Store>(() => {
    const edit = async (path: string, init: RequestInit) => {
      try {
        const body = await call(path, init);
        writes.current++;
        return body;
      } catch (e) {
        const err = e as ApiError;
        if (err.status === 401) { saveEditor(null); setLoginOpen(true); }
        if (err.status === 409 || err.status === 404) await reload();
        throw e;
      }
    };
    const send = (path: string, method: string, body: unknown) => edit(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return {
      ...pay,
      items, status, error, stale, editConfigured, editor, loginOpen, toast, setLoginOpen, reload, notify: setToast,
      async login(e) { await call('/api/auth', { method: 'POST' }, e); saveEditor(e); setLoginOpen(false); setToast('編集できるようになりました'); },
      logout() { saveEditor(null); setToast('編集モードを終了しました'); },
      async unlock(code, name) {
        viewRef.current = code;
        const body = await call('/api/state').catch((e) => { viewRef.current = ''; throw e; });
        if (body.canEdit && !name) { viewRef.current = ''; return 'name'; }
        if (body.canEdit && name) saveEditor({ name, code });
        write(VIEW_KEY, code); setItems(body.items); setEditConfigured(body.editConfigured); loaded.current = true; setStatus('ready');
        return 'ok';
      },
      leave() { saveEditor(null); viewRef.current = ''; write(VIEW_KEY, null); loaded.current = false; setItems([]); setStatus('locked'); },
      ensureEditor() { if (editorRef.current) return true; setLoginOpen(true); return false; },
      async create(kind, data) {
        const { item } = await send('/api/items', 'POST', { kind, data });
        setItems((xs) => [...xs, item]);
        return item;
      },
      async update(old, data) {
        const { item } = await send(`/api/items/${old.id}`, 'PUT', { data, version: old.version });
        setItems((xs) => xs.map((x) => (x.id === item.id ? item : x)));
        return item;
      },
      async remove(item) {
        await edit(`/api/items/${item.id}?version=${item.version}`, { method: 'DELETE' });
        setItems((xs) => xs.filter((x) => x.id !== item.id));
      },
      async importItems(list) { const r = await send('/api/import', 'POST', { items: list }); await reload(); return r; },
      async uploadPhoto(blob) { return (await edit('/api/image', { method: 'POST', headers: { 'content-type': blob.type }, body: blob })).key; },
      async history(item = '', before = 0) { return (await call(`/api/history?item=${encodeURIComponent(item)}&before=${before}`)).history; },
    };
  }, [items, status, error, stale, editConfigured, editor, loginOpen, toast, call, pay, reload, saveEditor]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider がありません');
  return s;
}
export function useItems<K extends Kind>(kind: K): Item<K>[] {
  const { items } = useStore();
  return useMemo(() => (items.filter((i) => i.kind === kind) as Item<K>[]).sort(byOrder), [items, kind]);
}

export function useToggleTask() {
  const store = useStore();
  const [busy, setBusy] = useState('');
  async function toggle(t: Item<'task'>) {
    if (!store.ensureEditor() || busy) return;
    setBusy(t.id);
    const status = t.data.status === '完了' ? '未着手' : '完了';
    try { await store.update(t, { ...t.data, status }); store.notify(status === '完了' ? '完了にしました' : '未着手に戻しました'); } catch (e) { store.notify((e as Error).message); }
    setBusy('');
  }
  return { toggle, busy };
}
