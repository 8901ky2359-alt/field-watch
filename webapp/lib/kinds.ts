import type { Values } from './sim';

export type TaskStatus = '未着手' | '進行中' | '確認待ち' | '完了';
export type Task = { title: string; assignee: string; category: string; priority: '高' | '中' | '低'; due: string; status: TaskStatus; note: string; photos?: string[]; /** ロードマップのどのステップか（空ならステップ側の一覧に従う） */ step?: string; order: number | null };
export type Decision = { title: string; detail: string; assignee: string; due: string; status: '未決' | '検討中' | '決定済み'; result: string; order: number | null };
export type Question = { title: string; body: string; from: string; to: string; due: string; status: '未回答' | '回答済み'; answer: string };
export type Product = {
  name: string; category: string; maker: string; wood: string; size: string; weight: string; cost: number | null; price: number | null;
  currency: 'JPY' | 'USD'; ownerPay: number | null; moneyNote: string; status: string; description: string; background: string; photos: string[]; order: number | null;
};
export type Meeting = { title: string; date: string; type: string; participants: string; agenda: string; decisions: string; next: string; note: string };
export type Section = { title: string; page: 'plan' | 'org' | 'dashboard' | 'flow' | 'about' | 'vision' | 'step' | 'road' | 'legal'; tab: string; layout: 'text' | 'cards' | 'timeline' | 'tags'; certainty: string; body: string; /** ロードマップのステップに入るやること */ tasks?: string[]; order: number | null };
export type Member = { name: string; role: string; group: 'core' | 'maker' | 'external'; duties: string; share: string; photos?: string[]; order: number | null };
export type Goal = { title: string; phase: string; partnerA: string; partnerB: string; target: number; actualSales: number | null; actualA: number | null; actualB: number | null; asOf: string; note: string };
export type Basis = '仮定' | '見積' | '確定' | '実績';
export type Scenario = { name: string; note: string; values: Partial<Values>; basis: Partial<Record<keyof Values, Basis>>; order: number | null };

export type DataOf = { task: Task; decision: Decision; question: Question; product: Product; meeting: Meeting; section: Section; member: Member; goal: Goal; scenario: Scenario };
export type Kind = keyof DataOf;
export type Item<K extends Kind = Kind> = { id: string; kind: K; data: DataOf[K]; version: number; createdAt: string; updatedAt: string; updatedBy: string };

export type Field = {
  name: string; label: string; type: 'text' | 'long' | 'select' | 'date' | 'num' | 'photos';
  options?: string[] | [string, string][]; suggest?: boolean; required?: boolean; hint?: string; half?: boolean;
  /** ボタンで選ぶ */ seg?: boolean; /** 担当者をボタンで選べるようにする */ people?: boolean; /** 「くわしい項目」にたたむ */ more?: boolean;
};

export const KIND_LABEL: Record<Kind | 'import', string> = {
  task: 'やること', decision: '決めること', question: '質問', product: '商品', meeting: '議事録', section: '資料', member: 'メンバー', goal: '目標と実績', scenario: '試算', import: 'データ',
};

export const TASK_STATUSES: TaskStatus[] = ['未着手', '進行中', '確認待ち', '完了'];
export const DECISION_STATUSES = ['未決', '検討中', '決定済み'];

export const FIELDS: Record<Exclude<Kind, 'scenario'>, Field[]> = {
  task: [
    { name: 'title', label: '何を', type: 'text', required: true },
    { name: 'assignee', label: '誰が', type: 'text', people: true },
    { name: 'due', label: 'いつまでに', type: 'date' },
    { name: 'status', label: '進み具合', type: 'select', options: TASK_STATUSES, seg: true },
    { name: 'note', label: 'メモ', type: 'long' },
    { name: 'photos', label: '写真', type: 'photos' },
    { name: 'step', label: 'ロードマップのステップ', type: 'select', options: [], more: true },
    { name: 'priority', label: '優先順位', type: 'select', options: ['高', '中', '低'], half: true, more: true },
    { name: 'category', label: '分野', type: 'text', suggest: true, half: true, more: true },
  ],
  decision: [
    { name: 'title', label: '何を決める', type: 'text', required: true },
    { name: 'detail', label: '検討内容', type: 'long' },
    { name: 'assignee', label: '誰が決める', type: 'text', people: true },
    { name: 'due', label: 'いつまでに', type: 'date' },
    { name: 'status', label: '状態', type: 'select', options: DECISION_STATUSES, seg: true },
    { name: 'result', label: '決定内容', type: 'long', hint: '「決定済み」にするときは必ず入力してください' },
  ],
  question: [
    { name: 'title', label: '質問', type: 'text', required: true },
    { name: 'from', label: '質問する人', type: 'text', suggest: true, half: true },
    { name: 'to', label: '答えてほしい人', type: 'text', suggest: true, half: true },
    { name: 'body', label: '詳しい内容', type: 'long' },
    { name: 'due', label: 'いつまでに', type: 'date' },
    { name: 'status', label: '状態', type: 'select', options: ['未回答', '回答済み'], seg: true },
    { name: 'answer', label: '回答', type: 'long', hint: '回答を書いたら、状態を「回答済み」にしてください' },
  ],
  product: [
    { name: 'name', label: '商品・作品名', type: 'text', required: true },
    { name: 'photos', label: '写真', type: 'photos' },
    { name: 'status', label: '販売状況', type: 'select', options: ['企画中', '確認中', '試作中', '販売準備中', '販売中', '売約済み', '停止'], half: true },
    { name: 'category', label: 'カテゴリー', type: 'text', suggest: true, half: true, more: true },
    { name: 'price', label: '希望販売価格', type: 'num', half: true },
    { name: 'currency', label: '販売価格の通貨', type: 'select', options: [['JPY', '円'], ['USD', 'ドル']], half: true },
    { name: 'cost', label: '原価（円）', type: 'num', half: true },
    { name: 'ownerPay', label: '所有者への支払額（円）', type: 'num', half: true, more: true },
    { name: 'moneyNote', label: '金額の補足', type: 'text', hint: '見積・仮定・確定の区別や価格帯など', more: true },
    { name: 'maker', label: '製造元・職人', type: 'text', suggest: true, half: true, more: true },
    { name: 'wood', label: '木材の種類', type: 'text', suggest: true, half: true, more: true },
    { name: 'size', label: 'サイズ', type: 'text', half: true, more: true },
    { name: 'weight', label: '重量', type: 'text', half: true, more: true },
    { name: 'description', label: '商品説明', type: 'long' },
    { name: 'background', label: '製造背景', type: 'long', more: true },
  ],
  meeting: [
    { name: 'title', label: '件名', type: 'text', required: true },
    { name: 'date', label: '日付', type: 'date', required: true, half: true },
    { name: 'type', label: '種類', type: 'select', options: ['打ち合わせ', '連絡・回答', '更新'], half: true },
    { name: 'participants', label: '参加者', type: 'text' },
    { name: 'agenda', label: '議題', type: 'long' },
    { name: 'decisions', label: '決定事項', type: 'long' },
    { name: 'next', label: '次回までのタスク', type: 'long' },
    { name: 'note', label: '更新内容・メモ', type: 'long' },
  ],
  section: [
    { name: 'title', label: '見出し', type: 'text', required: true },
    { name: 'body', label: '本文', type: 'long', hint: '行頭に「### 」で小見出し、「- 」で箇条書きになります' },
    { name: 'certainty', label: '確からしさ', type: 'select', options: ['方針', '仮', '確認済み', '未確認'], half: true },
    { name: 'layout', label: '見せ方', type: 'select', options: [['text', '文章'], ['cards', 'カード（小見出しごと）'], ['timeline', 'タイムライン（小見出しごと）'], ['tags', 'タグ（箇条書き）']], half: true },
    { name: 'page', label: '表示するページ', type: 'select', options: [['plan', '事業計画'], ['org', 'チーム'], ['flow', 'お金と販売の流れ'], ['dashboard', 'ホーム'], ['road', 'ロードマップ：ステップ'], ['about', 'ロードマップ：これは何？'], ['vision', 'ロードマップ：めざす姿'], ['step', '以前のステップ（表示しない）'], ['legal', 'お店：販売者について']], half: true },
    { name: 'tab', label: 'タブ名（事業計画のみ）', type: 'text', suggest: true, half: true },
    { name: 'order', label: '並び順', type: 'num', half: true },
  ],
  member: [
    { name: 'name', label: '名前・組織名', type: 'text', required: true },
    { name: 'photos', label: '写真（1枚目を顔写真として表示）', type: 'photos' },
    { name: 'role', label: '役職', type: 'text' },
    { name: 'group', label: '区分', type: 'select', options: [['core', '共同事業者'], ['maker', '製造'], ['external', '外部パートナー候補']], half: true },
    { name: 'order', label: '並び順', type: 'num', half: true },
    { name: 'duties', label: '責任範囲', type: 'long', hint: '1行に1つずつ' },
    { name: 'share', label: '利益配分の基本方針', type: 'text' },
  ],
  goal: [
    { name: 'title', label: '目標', type: 'text', required: true },
    { name: 'phase', label: '現在のフェーズ', type: 'text' },
    { name: 'target', label: '1人あたりの目標額（円）', type: 'num', required: true },
    { name: 'partnerA', label: '共同事業者A', type: 'text', half: true },
    { name: 'partnerB', label: '共同事業者B', type: 'text', half: true },
    { name: 'actualA', label: 'Aの累計分配利益・実績（円）', type: 'num', half: true },
    { name: 'actualB', label: 'Bの累計分配利益・実績（円）', type: 'num', half: true },
    { name: 'actualSales', label: '累計販売総額・実績（円）', type: 'num', half: true },
    { name: 'asOf', label: '実績の集計日', type: 'date', half: true },
    { name: 'note', label: '補足', type: 'long' },
  ],
};

/** 選択肢の並び順のまま空のデータを作る */
export function blank(kind: Exclude<Kind, 'scenario'>): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  for (const f of FIELDS[kind]) {
    if (f.type === 'num') d[f.name] = null;
    else if (f.type === 'photos') d[f.name] = [];
    else if (f.type === 'select') { const o = f.options![0]; d[f.name] = Array.isArray(o) ? o[0] : o; }
    else d[f.name] = '';
  }
  if (kind === 'task') d.priority = '中';
  return d;
}
