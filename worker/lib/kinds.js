// 保存できるデータの種類と入力規則。項目を増やすときはここと webapp/lib/kinds.ts を更新する。
const str = (max, required) => ({ type: 'str', max, required: !!required });
const one = (...values) => ({ type: 'enum', values });
const num = (min, max) => ({ type: 'num', min, max });
const date = (required) => ({ type: 'date', required: !!required });

export const KINDS = {
  task: {
    title: str(200, true), assignee: str(100), category: str(60), priority: one('高', '中', '低'),
    due: date(), status: one('未着手', '進行中', '確認待ち', '完了'), note: str(4000), photos: { type: 'photos' }, step: str(60), order: num(0, 1e6),
  },
  decision: {
    title: str(200, true), detail: str(4000), assignee: str(100), due: date(),
    status: one('未決', '検討中', '決定済み'), result: str(4000), order: num(0, 1e6),
  },
  question: {
    title: str(200, true), body: str(4000), from: str(50), to: str(100), due: date(),
    status: one('未回答', '回答済み'), answer: str(4000),
  },
  product: {
    name: str(200, true), category: str(60), maker: str(100), wood: str(100), size: str(200), weight: str(100),
    cost: num(0, 1e10), price: num(0, 1e10), currency: one('JPY', 'USD'), ownerPay: num(0, 1e10), moneyNote: str(500),
    status: one('企画中', '確認中', '試作中', '販売準備中', '販売中', '売約済み', '停止'),
    description: str(4000), background: str(4000), photos: { type: 'photos' }, order: num(0, 1e6),
  },
  meeting: {
    title: str(200, true), date: date(true), type: one('打ち合わせ', '連絡・回答', '更新'), participants: str(300),
    agenda: str(6000), decisions: str(6000), next: str(6000), note: str(6000),
  },
  section: {
    title: str(200, true), page: one('plan', 'org', 'dashboard', 'flow', 'about', 'vision', 'step', 'road', 'legal'), tab: str(40),
    layout: one('text', 'cards', 'timeline', 'tags'), certainty: one('方針', '仮', '確認済み', '未確認'),
    body: str(10000), tasks: { type: 'ids' }, order: num(0, 1e6),
  },
  member: {
    name: str(100, true), role: str(200), group: one('core', 'maker', 'external'), duties: str(3000),
    share: str(300), photos: { type: 'photos' }, order: num(0, 1e6),
  },
  goal: {
    title: str(200, true), phase: str(100), partnerA: str(50), partnerB: str(50), target: num(1, 1e12),
    actualSales: num(0, 1e13), actualA: num(-1e13, 1e13), actualB: num(-1e13, 1e13), asOf: date(), note: str(1000),
  },
  scenario: {
    name: str(200, true), note: str(2000), values: { type: 'numbers' }, basis: { type: 'basis' }, order: num(0, 1e6),
  },
};

const BASIS = ['仮定', '見積', '確定', '実績'];
const PHOTO_KEY = /^blocky\/[a-z0-9-]{36}\.(jpg|png|webp)$/;
const isRecord = (v) => v && typeof v === 'object' && !Array.isArray(v);

function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function clean(rule, v) {
  switch (rule.type) {
    case 'str': {
      if (v == null) v = '';
      if (typeof v !== 'string') throw '文字で入力してください';
      v = v.trim();
      if (rule.required && !v) throw '必須です';
      if (v.length > rule.max) throw `${rule.max}文字以内にしてください`;
      return v;
    }
    case 'enum':
      if (v == null || v === '') return rule.values[0];
      if (!rule.values.includes(v)) throw '選択肢にない値です';
      return v;
    case 'num':
      if (v == null || v === '') return null;
      if (typeof v !== 'number' || !Number.isFinite(v)) throw '数値で入力してください';
      if (v < rule.min || v > rule.max) throw '範囲外の数値です';
      return v;
    case 'date':
      if (v == null || v === '') { if (rule.required) throw '必須です'; return ''; }
      if (typeof v !== 'string' || !validDate(v)) throw '正しい日付にしてください';
      return v;
    case 'photos':
      if (v == null) return [];
      if (!Array.isArray(v) || v.length > 12 || v.some((k) => typeof k !== 'string' || !PHOTO_KEY.test(k))) throw '写真の指定が正しくありません（最大12枚）';
      return v;
    case 'ids':
      if (v == null) return [];
      if (!Array.isArray(v) || v.length > 100 || v.some((k) => typeof k !== 'string' || !/^[A-Za-z0-9_-]{1,60}$/.test(k))) throw 'やることの指定が正しくありません';
      return v;
    case 'numbers':
    case 'basis': {
      if (v == null) return {};
      if (!isRecord(v)) throw '形式が正しくありません';
      const entries = Object.entries(v);
      if (entries.length > 60) throw '項目が多すぎます';
      for (const [k, x] of entries) {
        if (!/^[a-zA-Z]{1,40}$/.test(k)) throw '項目名が正しくありません';
        const ok = rule.type === 'basis' ? BASIS.includes(x) : typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1e12;
        if (!ok) throw `${k} の値が正しくありません`;
      }
      return Object.fromEntries(entries);
    }
  }
}

/** 入力を検証し、既知の項目だけにした値を返す。 */
export function validate(kind, input) {
  const rules = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
  if (!rules) return { errors: { kind: '不明な種類です' } };
  if (!isRecord(input)) return { errors: { data: '形式が正しくありません' } };
  const data = {};
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    try { data[field] = clean(rule, input[field]); } catch (e) { if (typeof e !== 'string') throw e; errors[field] = e; }
  }
  if (kind === 'decision' && data.status === '決定済み' && !data.result) errors.result = '決定済みにするには決定内容が必要です';
  if (kind === 'question' && data.status === '回答済み' && !data.answer) errors.answer = '回答済みにするには回答が必要です';
  return Object.keys(errors).length ? { errors } : { data };
}

export const titleOf = (data) => data.title || data.name || '';

export function diff(before, after) {
  const out = [];
  for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (field === 'order') continue;
    const a = before[field], b = after[field];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (a == null && (b === '' || (Array.isArray(b) && !b.length))) continue; // 後から増えた空の欄は変更に数えない
    if (isRecord(a) && isRecord(b)) {
      for (const c of diff(a, b)) out.push({ ...c, field: `${field}.${c.field}` });
    } else out.push({ field, from: a ?? null, to: b ?? null });
  }
  return out;
}
