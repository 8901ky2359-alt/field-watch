// worker/lib/survey.js の選択肢と合わせる
type Options = readonly (readonly [string, string])[];
export const WOOD = [['rings', '秋田杉の年輪'], ['hinoki', '檜'], ['clt', 'CLT（重ねた板）']] as const;
export const APPEAL = [['rings', '年輪の模様'], ['engrave', '言葉を刻める'], ['akita', '秋田の木'], ['gift', '贈り物にできる'], ['none', '特にない']] as const;
export const USE = [['yoga', 'ヨガ'], ['interior', '部屋に飾る'], ['gift', '大切な人に贈る'], ['shop', 'お店やサロンに置く'], ['none', '思いつかない']] as const;
export const RIVAL = [['flower', '花'], ['food', 'お酒や食べ物'], ['name', '名入れのペンやグラス'], ['daily', 'タオルなどの日用品'], ['none', '思いつかない']] as const;
export const WANT = [['5', '絶対欲しい'], ['4', 'たぶん欲しい'], ['3', 'どちらともいえない'], ['2', 'たぶんいらない'], ['1', 'いらない']] as const;
export const SOURCE = [['salon', 'サロン'], ['sns', 'SNS'], ['teacher', 'ヨガの先生'], ['site', '販売ページ'], ['', 'そのほか']] as const;
/** 販売ページで選んだ内容を、アンケートへ渡す置き場所（同じ画面の中だけ） */
export const PICKED = 'blocky-picked';
/** 送ったあとに出る「案内を受け取る」ボタンの行き先。空の間は、押すと「準備中」と出る */
export const NEWS = [
  { via: 'line', label: 'LINEで案内を受け取る', url: process.env.NEXT_PUBLIC_LINE_URL || '', color: 'bg-[#06A847]' },
  { via: 'insta', label: 'Instagramで案内を受け取る', url: process.env.NEXT_PUBLIC_INSTA_URL || '', color: 'bg-forest' },
] as const;

// 前の質問の選択肢。届いた答えを読むためだけに残す
export const OLD_USE = [...USE, ['stretch', 'ストレッチ'], ['other', 'その他']] as const;
export const PRICE = [['0', '5,000円より下'], ['5000', '5,000円〜9,999円'], ['10000', '10,000円〜14,999円'], ['15000', '15,000円〜19,999円'], ['20000', '20,000円〜29,999円'], ['30000', '30,000円以上']] as const;
export const INTENT = [['yes', 'ぜひ買いたい'], ['depends', '値段しだい'], ['no', '今はいらない']] as const;
export const ENGRAVE = [['yes', '入れたい'], ['depends', '値段しだい'], ['no', 'なくていい']] as const;

export const nameOf = (list: Options, key: string) => list.find(([k]) => k === key)?.[1] ?? key;
/** salon-はな のような、サロンごとの答えた場所も読めるようにする */
export const sourceName = (s: string) => (s.startsWith('salon-') ? `サロン「${s.slice(6)}」` : nameOf(SOURCE, s));
export type Answer = {
  id: string; at: string; source: string; wood: string; uses: string[]; hasContact: boolean; word?: string; name?: string; contact?: string;
  appeals?: string[]; rival?: string; want?: string; reason?: string; via?: string;
  guess?: string; price?: string; intent?: string; engrave?: string;
};
/** 案内を希望した人（「案内を受け取る」を押したか、前のページで連絡先を残した人） */
export const wantsNews = (a: Answer) => a.hasContact || !!a.via;
export const wantsIt = (a: Answer) => a.want === '5' || a.want === '4' || a.intent === 'yes';
