import test from 'node:test';
import assert from 'node:assert/strict';
import { costs, DEFAULTS, requiredSales, simulate } from '../lib/sim.ts';

const base = {
  ...DEFAULTS, priceUsd: 100, fx: 100, blocksPerYear: 1200, capacityPerMonth: 50, useMakerPay: 1, makerPay: 2000, unitCost: 1000,
  otherPct: 20, reservePct: 10, furniturePrice: 1_000_000, furniturePerYear: 10, ownerPct: 50, furnitureCostPct: 15, furnitureReservePct: 10,
};

test('1個・1点の配分が売上と一致する', () => {
  const r = simulate(base, 1e8);
  assert.deepEqual(r.block, { sales: 10000, maker: 2000, expenses: 2000, reserve: 1000, profit: 5000, a: 2500, b: 2500 });
  assert.equal(r.furniture.a, 125_000);
  for (const s of [r.block, r.furniture, r.year, r.total]) assert.equal(s.maker + s.expenses + s.reserve + s.a + s.b, s.sales);
});

test('月間・年間・累計と目標までの数', () => {
  const r = simulate(base, 1e8);
  assert.equal(r.year.sales, 22_000_000);
  assert.equal(r.monthSales, 22_000_000 / 12);
  assert.equal(r.total.sales, 110_000_000);
  assert.equal(r.a.perYear, 4_250_000);
  assert.equal(r.a.rate, 21.25);
  assert.equal(r.a.blocksOnly, 40_000);
  assert.equal(r.a.furnitureOnly, 800);
  assert.equal(r.a.blocksWithFurniture, 37_500);
  assert.ok(Math.abs(r.a.years! - 23.529) < 0.001);
  assert.equal(r.overCapacity, true);
});

test('製造費は見積額と支払額のどちらか一方だけを引く', () => {
  assert.equal(simulate({ ...base, useMakerPay: 0 }, 1e8).block.maker, 1000);
});

test('実費と率の経費を合算する', () => {
  const r = simulate({ ...base, adPerUnit: 300, shippingPerUnit: 700, feePct: 4, agentPct: 10, otherPct: 0 }, 1e8);
  assert.equal(r.block.expenses, 2400);
});

test('赤字・ゼロ・分配率の誤りを扱う', () => {
  const loss = simulate({ ...base, makerPay: 20000, furniturePerYear: 0, furniturePrice: 0 }, 1e8);
  assert.ok(loss.block.profit < 0);
  assert.equal(loss.a.years, null);
  assert.equal(loss.a.blocksOnly, null);
  assert.equal(loss.a.furnitureOnly, null);
  assert.equal(simulate({ ...base, shareA: 60 }, 1e8).shareOk, false);
  assert.equal(simulate(DEFAULTS, 1e8).a.effectivePct, 0);
});

test('分配率別の必要販売総額', () => {
  assert.equal(requiredSales(1e8, 25), 4e8);
  assert.equal(Math.round(requiredSales(1e8, 15) / 1e6), 667);
});

test('使うお金の内訳と、赤字にならない売値', () => {
  const v = { ...base, shippingPerUnit: 500, adPerUnit: 300 };
  const c = costs(v), r = simulate(v, 1e8);
  assert.equal(c.make + c.shipping + c.ad + c.fee + c.reserve, r.block.maker + r.block.expenses + r.block.reserve);
  assert.ok(Math.abs(c.minPrice! - 4000) < 1e-6);
  assert.ok(Math.abs(simulate({ ...v, priceUsd: 40 }, 1e8).block.profit) < 1e-9);
  assert.equal(costs({ ...v, otherPct: 95 }).minPrice, null);
});
