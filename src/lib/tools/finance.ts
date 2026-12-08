/*
 * The maths behind the founder tools. Pure functions, no I/O: every tool
 * runs in the browser and nothing here leaves the device.
 */

const MAX_MONTHS = 120;

export type RunwayInput = {
  /** Cash in the bank today. */
  cash: number;
  /** Monthly spend: salaries, tools, everything. */
  expenses: number;
  /** Monthly revenue today. */
  revenue: number;
  /** Monthly revenue growth, in percent. */
  growth: number;
};
export type RunwayResult = {
  /** Whole months until cash runs out; null if it never does. */
  months: number | null;
  /** First month revenue covers expenses; null if not within ten years. */
  aliveAt: number | null;
  /** Cash at the start of each month, for the chart. */
  series: number[];
};

/**
 * Runway with growing revenue. "Default alive" means revenue catches up with
 * expenses before the money runs out.
 */
export function runway({
  cash,
  expenses,
  revenue,
  growth,
}: RunwayInput): RunwayResult {
  const series = [cash];
  let balance = cash;
  let income = revenue;
  let aliveAt: number | null = income >= expenses ? 0 : null;
  for (let month = 1; month <= MAX_MONTHS; month++) {
    balance += income - expenses;
    income *= 1 + growth / 100;
    if (aliveAt === null && income >= expenses) aliveAt = month;
    if (balance < 0)
      return { months: month - 1, aliveAt: null, series: [...series, 0] };
    series.push(balance);
    if (aliveAt !== null && month >= aliveAt + 6) break;
  }
  return { months: null, aliveAt, series };
}

/** Months to grow MRR from `current` to `target` at `growth` percent a month. */
export function monthsToTarget(
  current: number,
  target: number,
  growth: number,
) {
  if (current <= 0 || growth <= 0) return target <= current ? 0 : null;
  if (target <= current) return 0;
  const months = Math.ceil(
    Math.log(target / current) / Math.log(1 + growth / 100),
  );
  return months > MAX_MONTHS ? null : months;
}

/** Monthly growth, in percent, needed to reach `target` in `months`. */
export function growthNeeded(current: number, target: number, months: number) {
  if (current <= 0 || months <= 0) return null;
  if (target <= current) return 0;
  return (Math.pow(target / current, 1 / months) - 1) * 100;
}

/** Customers needed so that margin covers fixed costs plus what you need to live. */
export function breakEven({
  price,
  variableCost,
  fixedCosts,
  salary,
}: {
  price: number;
  variableCost: number;
  fixedCosts: number;
  salary: number;
}) {
  const margin = price - variableCost;
  if (margin <= 0) return null;
  return {
    margin,
    breakEven: Math.ceil(fixedCosts / margin),
    ramen: Math.ceil((fixedCosts + salary) / margin),
  };
}

/** Lifetime value, LTV:CAC and CAC payback, from monthly figures. */
export function unitEconomics({
  arpa,
  grossMargin,
  churn,
  cac,
}: {
  /** Average revenue per account, per month. */
  arpa: number;
  /** Gross margin, in percent. */
  grossMargin: number;
  /** Monthly logo churn, in percent. */
  churn: number;
  cac: number;
}) {
  const monthlyMargin = arpa * (grossMargin / 100);
  if (churn <= 0 || monthlyMargin <= 0) return null;
  const ltv = monthlyMargin / (churn / 100);
  return {
    ltv,
    ratio: cac > 0 ? ltv / cac : null,
    payback: cac > 0 ? cac / monthlyMargin : 0,
    lifetime: 100 / churn,
  };
}

/**
 * Ownership after post-money SAFEs convert. Each SAFE owns its amount over
 * its post-money cap; founders and the option pool share what is left in
 * their existing proportions. An estimate before a priced round, not advice.
 */
export function safeDilution({
  safes,
  founders,
  pool,
}: {
  safes: { amount: number; cap: number }[];
  /** Founders' share today, in percent of the company. */
  founders: number;
  /** Option pool today, in percent. */
  pool: number;
}) {
  const investors = safes
    .filter((s) => s.amount > 0 && s.cap > 0)
    .map((s) => (s.amount / s.cap) * 100);
  const sold = investors.reduce((a, b) => a + b, 0);
  if (sold >= 100) return null;
  const keep = (100 - sold) / 100;
  const other = Math.max(0, 100 - founders - pool);
  return {
    investors,
    sold,
    founders: founders * keep,
    pool: pool * keep,
    other: other * keep,
  };
}

/** What each factor in an equity split weighs, out of 100. */
export const equityFactors = [
  ["idea", "Came up with the idea", 10],
  ["time", "Full-time commitment", 25],
  ["build", "Builds the product", 20],
  ["sell", "Sells and finds customers", 20],
  ["capital", "Capital put in", 10],
  ["risk", "Risk taken (left a job, no salary)", 15],
] as const;
export type EquityFactor = (typeof equityFactors)[number][0];

/**
 * A weighted split: each founder scores 0 to 10 on each factor; a factor's
 * weight is shared in proportion to the scores. Returns percentages that add
 * up to 100 (rounded to one decimal, remainder to the largest share).
 */
export function equitySplit(scores: Record<EquityFactor, number>[]) {
  if (!scores.length) return [];
  const raw = scores.map(() => 0);
  for (const [key, , weight] of equityFactors) {
    const total = scores.reduce((sum, s) => sum + Math.max(0, s[key]), 0);
    scores.forEach((s, i) => {
      raw[i] += total
        ? (weight * Math.max(0, s[key])) / total
        : weight / scores.length;
    });
  }
  const rounded = raw.map((r) => Math.round(r * 10) / 10);
  const drift =
    Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10) / 10;
  const top = rounded.indexOf(Math.max(...rounded));
  rounded[top] = Math.round((rounded[top] + drift) * 10) / 10;
  return rounded;
}

/** $12,400 · $1.2M · $980 */
export function money(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: compact && Math.abs(value) >= 10_000 ? 1 : 0,
    notation: compact && Math.abs(value) >= 10_000 ? "compact" : "standard",
  }).format(value);
}

/** "in 7 months, March 2027" */
export function monthsFromNow(months: number, now = new Date()) {
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + months, 1),
  );
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
