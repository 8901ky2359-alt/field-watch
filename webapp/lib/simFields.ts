import type { Values } from './sim';

type F = [keyof Values, string, string];
export const SIM_GROUPS: { title: string; note?: string; fields: F[] }[] = [
  { title: 'ブロックの販売', fields: [['priceUsd', '販売価格', 'ドル'], ['fx', '為替レート', '円/ドル'], ['blocksPerYear', '年間販売数', '個'], ['capacityPerMonth', '月間製造能力', '個']] },
  { title: 'ブロックの製造費（1個）', note: '選んだほうだけを売上から引きます。', fields: [['unitCost', '製造費の見積額', '円'], ['makerPay', '製造元への支払額', '円']] },
  { title: 'ブロックの経費', fields: [['adPerUnit', '広告費（1個）', '円'], ['shippingPerUnit', '配送費（1個）', '円'], ['feePct', '決済手数料', '%'], ['agentPct', '代理店報酬', '%'], ['otherPct', 'その他の販売・運営経費', '%'], ['reservePct', '事業積立', '%']] },
  { title: '大型家具', fields: [['furniturePrice', '平均販売価格', '円'], ['furniturePerYear', '年間販売数', '点'], ['ownerPct', '木材屋・職人・所有者', '%'], ['furnitureCostPct', '販売・運営経費', '%'], ['furnitureReservePct', '事業積立', '%']] },
  { title: '分配と期間', fields: [['shareA', 'Aの分配率', '%'], ['shareB', 'Bの分配率', '%'], ['years', '目標達成期間', '年']] },
];
export const SIM_LABEL = {
  ...Object.fromEntries(SIM_GROUPS.flatMap((g) => g.fields.map(([k, l]) => [k, `${g.title}・${l}`]))),
  useMakerPay: '製造費の計算方法',
} as Record<keyof Values, string>;
