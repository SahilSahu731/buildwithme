import { describe, expect, it } from "vitest";
import {
  breakEven,
  equitySplit,
  growthNeeded,
  monthsToTarget,
  runway,
  safeDilution,
  unitEconomics,
} from "@/lib/tools/finance";

describe("runway", () => {
  it("counts whole months until the money runs out", () => {
    const r = runway({ cash: 50_000, expenses: 10_000, revenue: 0, growth: 0 });
    expect(r.months).toBe(5);
    expect(r.aliveAt).toBeNull();
  });

  it("spots default alive when revenue catches up in time", () => {
    const r = runway({
      cash: 60_000,
      expenses: 10_000,
      revenue: 5_000,
      growth: 15,
    });
    expect(r.months).toBeNull();
    expect(r.aliveAt).toBe(5); // 5000 * 1.15^5 ≈ 10,057
  });
});

describe("growth", () => {
  it("finds months to a target and the growth a deadline needs", () => {
    expect(monthsToTarget(1_000, 10_000, 20)).toBe(13);
    expect(monthsToTarget(1_000, 500, 20)).toBe(0);
    expect(growthNeeded(1_000, 4_000, 2)).toBeCloseTo(100);
  });
});

describe("breakEven", () => {
  it("covers fixed costs, then fixed costs plus a salary", () => {
    expect(
      breakEven({ price: 20, variableCost: 4, fixedCosts: 400, salary: 3_000 }),
    ).toEqual({ margin: 16, breakEven: 25, ramen: 213 });
    expect(
      breakEven({ price: 5, variableCost: 6, fixedCosts: 1, salary: 0 }),
    ).toBeNull();
  });
});

describe("unitEconomics", () => {
  it("derives LTV, LTV:CAC and payback", () => {
    const u = unitEconomics({ arpa: 50, grossMargin: 80, churn: 4, cac: 300 })!;
    expect(u.ltv).toBeCloseTo(1_000);
    expect(u.ratio).toBeCloseTo(3.33, 1);
    expect(u.payback).toBeCloseTo(7.5);
  });
});

describe("safeDilution", () => {
  it("sells amount over cap and shrinks everyone else pro rata", () => {
    const d = safeDilution({
      safes: [{ amount: 500_000, cap: 5_000_000 }],
      founders: 90,
      pool: 10,
    })!;
    expect(d.sold).toBeCloseTo(10);
    expect(d.founders).toBeCloseTo(81);
    expect(d.pool).toBeCloseTo(9);
  });
});

describe("equitySplit", () => {
  it("splits evenly for equal scores and always sums to 100", () => {
    const even = { idea: 5, time: 5, build: 5, sell: 5, capital: 5, risk: 5 };
    expect(equitySplit([even, even])).toEqual([50, 50]);
    const three = equitySplit([
      { idea: 10, time: 10, build: 8, sell: 2, capital: 5, risk: 9 },
      { idea: 0, time: 10, build: 2, sell: 9, capital: 0, risk: 9 },
      { idea: 0, time: 3, build: 6, sell: 1, capital: 10, risk: 1 },
    ]);
    expect(three.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    expect(three[0]).toBeGreaterThan(three[2]);
  });
});
