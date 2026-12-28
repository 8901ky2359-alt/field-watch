// worker/lib/survey.js の選択肢と合わせる
export const WOOD = [['rings', '秋田杉の年輪'], ['hinoki', '檜'], ['clt', 'CLT（重ねた板）']] as const;
export const USE = [['yoga', 'ヨガ'], ['stretch', 'ストレッチ'], ['interior', 'インテリア'], ['gift', '贈り物'], ['other', 'その他']] as const;
export const PRICE = [['0', '5,000円より下'], ['5000', '5,000円〜9,999円'], ['10000', '10,000円〜14,999円'], ['15000', '15,000円〜19,999円'], ['20000', '20,000円〜29,999円'], ['30000', '30,000円以上']] as const;
export const INTENT = [['yes', 'ぜひ買いたい'], ['depends', '値段しだい'], ['no', '今はいらない']] as const;
export const ENGRAVE = [['yes', '入れたい'], ['depends', '値段しだい'], ['no', 'なくていい']] as const;
export const SOURCE = [['salon', 'サロン'], ['sns', 'SNS'], ['teacher', 'ヨガの先生'], ['', 'そのほか']] as const;
export const nameOf = (list: readonly (readonly [string, string])[], key: string) => list.find(([k]) => k === key)?.[1] ?? key;
export type Answer = { id: string; at: string; source: string; wood: string; uses: string[]; guess?: string; price?: string; intent: string; engrave?: string; word?: string; hasContact: boolean; name?: string; contact?: string };
