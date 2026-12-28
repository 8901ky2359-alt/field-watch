// 収益シミュレーションの計算。画面から独立させ、tests/sim.test.ts で検証している。
export type Values = {
  priceUsd: number; fx: number; blocksPerYear: number; capacityPerMonth: number;
  /** 0 = 製造費の見積額で計算 / 1 = 製造元への支払額で計算 */
  useMakerPay: number; unitCost: number; makerPay: number;
  adPerUnit: number; shippingPerUnit: number; feePct: number; agentPct: number; otherPct: number; reservePct: number;
  furniturePrice: number; furniturePerYear: number; ownerPct: number; furnitureCostPct: number; furnitureReservePct: number;
  shareA: number; shareB: number; years: number;
};

export const DEFAULTS: Values = {
  priceUsd: 0, fx: 150, blocksPerYear: 0, capacityPerMonth: 0, useMakerPay: 0, unitCost: 0, makerPay: 0,
  adPerUnit: 0, shippingPerUnit: 0, feePct: 0, agentPct: 0, otherPct: 0, reservePct: 0,
  furniturePrice: 0, furniturePerYear: 0, ownerPct: 0, furnitureCostPct: 0, furnitureReservePct: 0,
  shareA: 50, shareB: 50, years: 5,
};

export type Split = { sales: number; maker: number; expenses: number; reserve: number; profit: number; a: number; b: number };

const pct = (v: number, p: number) => (v * p) / 100;

function split(sales: number, maker: number, expenses: number, reserve: number, v: Values): Split {
  const profit = sales - maker - expenses - reserve;
  return { sales, maker, expenses, reserve, profit, a: pct(profit, v.shareA), b: pct(profit, v.shareB) };
}
const scale = (s: Split, n: number) => Object.fromEntries(Object.entries(s).map(([k, x]) => [k, x * n])) as Split;
const add = (x: Split, y: Split) => Object.fromEntries(Object.keys(x).map((k) => [k, x[k as keyof Split] + y[k as keyof Split]])) as Split;

/** 目標 need を1つあたり per で満たすのに必要な数。満たせないときは null */
const unitsFor = (need: number, per: number) => (need <= 0 ? 0 : per > 0 ? Math.ceil(need / per - 1e-9) : null);

export function simulate(v: Values, target: number) {
  const price = v.priceUsd * v.fx;
  const block = split(
    price,
    v.useMakerPay ? v.makerPay : v.unitCost,
    v.adPerUnit + v.shippingPerUnit + pct(price, v.feePct + v.agentPct + v.otherPct),
    pct(price, v.reservePct), v,
  );
  const f = v.furniturePrice;
  const furniture = split(f, pct(f, v.ownerPct), pct(f, v.furnitureCostPct), pct(f, v.furnitureReservePct), v);
  const blockYear = scale(block, v.blocksPerYear);
  const furnitureYear = scale(furniture, v.furniturePerYear);
  const year = add(blockYear, furnitureYear);
  const total = scale(year, v.years);

  const person = (key: 'a' | 'b') => ({
    perYear: year[key],
    total: total[key],
    rate: (total[key] / target) * 100,
    years: year[key] > 0 ? target / year[key] : null,
    // 家具を計画どおり売った前提で、期間内に必要なブロック数
    blocksWithFurniture: unitsFor(target - furnitureYear[key] * v.years, block[key]),
    blocksOnly: unitsFor(target, block[key]),
    furnitureOnly: unitsFor(target, furniture[key]),
    effectivePct: year.sales > 0 ? (year[key] / year.sales) * 100 : 0,
  });

  return {
    block, furniture, blockYear, furnitureYear, year, total,
    monthSales: year.sales / 12,
    blocksPerMonth: v.blocksPerYear / 12,
    overCapacity: v.capacityPerMonth > 0 && v.blocksPerYear / 12 > v.capacityPerMonth,
    shareOk: Math.abs(v.shareA + v.shareB - 100) < 1e-9,
    a: person('a'), b: person('b'),
  };
}

export const requiredSales = (target: number, ratePct: number) => target / (ratePct / 100);

/** ブロック1個あたりの、使うお金の内訳と、赤字にならない最低の売値 */
export function costs(v: Values) {
  const price = v.priceUsd * v.fx, make = v.useMakerPay ? v.makerPay : v.unitCost;
  const ratePct = v.feePct + v.agentPct + v.otherPct + v.reservePct;
  const fixed = make + v.shippingPerUnit + v.adPerUnit;
  return {
    make, shipping: v.shippingPerUnit, ad: v.adPerUnit, fee: pct(price, v.feePct + v.agentPct + v.otherPct), reserve: pct(price, v.reservePct),
    minPrice: ratePct < 100 ? fixed / (1 - ratePct / 100) : null,
  };
}
