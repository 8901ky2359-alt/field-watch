import type { Wood } from '@/components/Block3D';
import type { Item } from './kinds';

const NAMES: Record<Wood, RegExp> = { rings: /年輪/, hinoki: /檜|ひのき|ヒノキ/, clt: /CLT/i };
export const WOOD_KEYS = Object.keys(NAMES) as Wood[];
export const MAX_QUANTITY = 5;
export const woodOf = (name: string) => WOOD_KEYS.find((w) => NAMES[w].test(name));
/** その木のブロックとして売っている商品 */
export const blockFor = (products: Item<'product'>[], wood: Wood) => products.find((p) => woodOf(p.data.name) === wood && !['停止', '売約済み'].includes(p.data.status));
export const yen = (n: number) => `${n.toLocaleString()}円`;
/** 円で値段が入っていれば買える */
export const priceOf = (p?: Item<'product'>) => (p?.data.currency === 'JPY' && Number.isInteger(p.data.price) && p.data.price! >= 50 ? p.data.price! : null);
