"use client";

import { useState } from "react";
import {
  breakEven,
  growthNeeded,
  money,
  monthsFromNow,
  monthsToTarget,
  runway,
  unitEconomics,
} from "@/lib/tools/finance";
import { toolBySlug } from "./registry";
import {
  BigStat,
  Bars,
  MiniStat,
  NumberField,
  ProofBar,
  ToolShell,
} from "./kit";

const months = (n: number) => `${n} ${n === 1 ? "month" : "months"}`;

export function RunwayTool() {
  const [cash, setCash] = useState(120_000);
  const [expenses, setExpenses] = useState(14_000);
  const [revenue, setRevenue] = useState(3_000);
  const [growth, setGrowth] = useState(8);
  const r = runway({ cash, expenses, revenue, growth });
  const alive = r.months === null;

  const headline = alive
    ? r.aliveAt === 0
      ? "Profitable today"
      : `Default alive in ${months(r.aliveAt!)}`
    : months(r.months!);
  const summary = alive
    ? r.aliveAt === 0
      ? `Revenue already covers our ${money(expenses)}/mo burn. Default alive.`
      : `At ${growth}% monthly growth, revenue overtakes our burn in ${months(r.aliveAt!)} (${monthsFromNow(r.aliveAt!)}) with money still in the bank. Default alive.`
    : `${months(r.months!)} of runway: cash hits zero around ${monthsFromNow(r.months!)} unless something changes.`;

  return (
    <ToolShell
      tool={toolBySlug("runway")!}
      inputs={
        <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
          <NumberField
            label="Cash in the bank"
            prefix="$"
            value={cash}
            onChange={setCash}
            step={1000}
          />
          <NumberField
            label="Monthly expenses"
            prefix="$"
            value={expenses}
            onChange={setExpenses}
            step={500}
          />
          <NumberField
            label="Monthly revenue"
            prefix="$"
            value={revenue}
            onChange={setRevenue}
            step={100}
          />
          <NumberField
            label="Revenue growth"
            suffix="% / mo"
            value={growth}
            onChange={setGrowth}
            step={0.5}
            hint="Month over month."
          />
        </div>
      }
      result={
        <>
          <div className="p-6 max-[760px]:p-5">
            <BigStat
              label={alive ? "you are" : "runway"}
              value={headline}
              tone={
                alive
                  ? "text-mint-text"
                  : r.months! < 6
                    ? "text-rose-text"
                    : "text-ink"
              }
              sub={
                alive
                  ? r.aliveAt
                    ? `Revenue passes burn in ${monthsFromNow(r.aliveAt)}.`
                    : "Revenue already covers burn."
                  : `Zero cash around ${monthsFromNow(r.months!)}.`
              }
            />
            <div className="mt-6">
              <Bars
                values={r.series}
                hue={alive ? "bg-mint" : "bg-gold"}
                label="Cash in the bank, month by month"
              />
              <p className="m-0 mt-2 flex justify-between font-mono text-[11px] text-faint">
                <span>now</span>
                <span>cash, month by month</span>
                <span>+{r.series.length - 1}mo</span>
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <MiniStat
                label="net burn today"
                value={money(Math.max(0, expenses - revenue))}
              />
              <MiniStat
                label="revenue in 12 months"
                value={`${money(revenue * Math.pow(1 + growth / 100, 12))}/mo`}
              />
            </div>
          </div>
          <ProofBar
            text={summary}
            postText={`Ran the numbers on BuildWithMe's runway calculator: ${summary}`}
          />
        </>
      }
      notes={
        <>
          <p>
            Each month, cash changes by revenue minus expenses, then revenue
            grows by your growth rate. Expenses stay flat.
          </p>
          <p>
            <strong className="text-text">Default alive</strong> means revenue
            catches up with expenses before the money runs out, so you could
            survive without raising again.
          </p>
        </>
      }
    />
  );
}

export function MrrGoalTool() {
  const [current, setCurrent] = useState(1_200);
  const [target, setTarget] = useState(10_000);
  const [growth, setGrowth] = useState(15);
  const [deadline, setDeadline] = useState(12);
  const n = monthsToTarget(current, target, growth);
  const needed = growthNeeded(current, target, deadline);
  const path = Array.from(
    { length: Math.min(36, (n ?? 24) + 1) },
    (_, i) => current * Math.pow(1 + growth / 100, i),
  );
  const summary =
    n === null
      ? `At ${growth}% a month, ${money(current)} MRR won't reach ${money(target)} within ten years.`
      : n === 0
        ? `Already past ${money(target)} MRR.`
        : `${money(current)} → ${money(target)} MRR in ${months(n)} at ${growth}% monthly growth (${monthsFromNow(n)}).`;

  return (
    <ToolShell
      tool={toolBySlug("mrr-goal")!}
      inputs={
        <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
          <NumberField
            label="MRR today"
            prefix="$"
            value={current}
            onChange={setCurrent}
            step={100}
          />
          <NumberField
            label="Target MRR"
            prefix="$"
            value={target}
            onChange={setTarget}
            step={1000}
          />
          <NumberField
            label="Monthly growth"
            suffix="% / mo"
            value={growth}
            onChange={setGrowth}
            step={1}
          />
          <NumberField
            label="Or: hit it within"
            suffix="months"
            value={deadline}
            onChange={setDeadline}
            min={1}
          />
        </div>
      }
      result={
        <>
          <div className="p-6 max-[760px]:p-5">
            <BigStat
              label="you hit target in"
              value={n === null ? "10+ years" : n === 0 ? "Done" : months(n)}
              tone="text-mint-text"
              sub={n ? monthsFromNow(n) : undefined}
            />
            <div className="mt-6">
              <Bars values={path} label="Projected MRR, month by month" />
              <p className="m-0 mt-2 flex justify-between font-mono text-[11px] text-faint">
                <span>{money(current, true)}</span>
                <span>{money(path[path.length - 1], true)}</span>
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <MiniStat
                label={`growth for ${deadline}mo`}
                value={needed === null ? "—" : `${needed.toFixed(1)}% / mo`}
              />
              <MiniStat label="target ARR" value={money(target * 12, true)} />
            </div>
          </div>
          <ProofBar
            text={summary}
            postText={`Goal set: ${summary} Holding myself to it on Ship week.`}
            label="Post the goal"
          />
        </>
      }
      notes={
        <p>
          Compound growth: MRR × (1 + growth)<sup>months</sup>. The growth
          needed for a deadline is (target ÷ today)<sup>1/months</sup> − 1.
          Early-stage growth is lumpy; use this to set a goal, then track the
          real number weekly.
        </p>
      }
    />
  );
}

export function RamenTool() {
  const [price, setPrice] = useState(19);
  const [variableCost, setVariableCost] = useState(3);
  const [fixedCosts, setFixedCosts] = useState(250);
  const [salary, setSalary] = useState(3_000);
  const r = breakEven({ price, variableCost, fixedCosts, salary });
  const summary = r
    ? `At ${money(price)}/mo, I need ${r.breakEven} paying customers to break even and ${r.ramen} to be ramen profitable.`
    : "";

  return (
    <ToolShell
      tool={toolBySlug("ramen")!}
      inputs={
        <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
          <NumberField
            label="Price per customer"
            prefix="$"
            suffix="/ mo"
            value={price}
            onChange={setPrice}
          />
          <NumberField
            label="Cost per customer"
            prefix="$"
            suffix="/ mo"
            value={variableCost}
            onChange={setVariableCost}
            hint="Hosting, APIs, payment fees."
          />
          <NumberField
            label="Fixed costs"
            prefix="$"
            suffix="/ mo"
            value={fixedCosts}
            onChange={setFixedCosts}
            hint="Tools, domains, software."
          />
          <NumberField
            label="What you need to live on"
            prefix="$"
            suffix="/ mo"
            value={salary}
            onChange={setSalary}
            step={100}
          />
        </div>
      }
      result={
        r ? (
          <>
            <div className="p-6 max-[760px]:p-5">
              <BigStat
                label="ramen profitable at"
                value={`${r.ramen.toLocaleString()} customers`}
                tone="text-gold-text"
                sub={`Break-even comes first, at ${r.breakEven.toLocaleString()}.`}
              />
              <div className="mt-6" aria-hidden="true">
                <div className="flex h-3 overflow-hidden rounded-full bg-white/6">
                  <span
                    className="h-full bg-gold/50"
                    style={{
                      width: `${(r.breakEven / Math.max(1, r.ramen)) * 100}%`,
                    }}
                  />
                  <span className="h-full flex-1 bg-gold" />
                </div>
                <p className="m-0 mt-2 flex justify-between font-mono text-[11px] text-faint">
                  <span>0</span>
                  <span>break-even {r.breakEven}</span>
                  <span>ramen {r.ramen}</span>
                </p>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <MiniStat label="margin / customer" value={money(r.margin)} />
                <MiniStat label="MRR at ramen" value={money(r.ramen * price)} />
              </div>
            </div>
            <ProofBar
              text={summary}
              postText={`${summary} Counting up from here.`}
            />
          </>
        ) : (
          <div className="p-6">
            <BigStat
              label="ramen profitable at"
              value="Never"
              tone="text-rose-text"
              sub="Each customer costs more than they pay. Raise the price or cut the cost per customer."
            />
          </div>
        )
      }
      notes={
        <p>
          Each customer contributes price minus their cost. Break-even customers
          = fixed costs ÷ margin. Ramen profitable = (fixed costs + what you
          live on) ÷ margin, rounded up. Taxes aren&rsquo;t included.
        </p>
      }
    />
  );
}

export function UnitEconomicsTool() {
  const [arpa, setArpa] = useState(49);
  const [grossMargin, setGrossMargin] = useState(80);
  const [churn, setChurn] = useState(4);
  const [cac, setCac] = useState(250);
  const u = unitEconomics({ arpa, grossMargin, churn, cac });
  const verdict = !u?.ratio
    ? null
    : u.ratio >= 3
      ? ["Healthy", "text-mint-text"]
      : u.ratio >= 1
        ? ["Thin", "text-gold-text"]
        : ["Losing money per customer", "text-rose-text"];
  const summary = u
    ? `LTV ${money(u.ltv)} · LTV:CAC ${u.ratio ? `${u.ratio.toFixed(1)}:1` : "∞"} · CAC paid back in ${u.payback.toFixed(1)} months.`
    : "";

  return (
    <ToolShell
      tool={toolBySlug("unit-economics")!}
      inputs={
        <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
          <NumberField
            label="Revenue per customer"
            prefix="$"
            suffix="/ mo"
            value={arpa}
            onChange={setArpa}
          />
          <NumberField
            label="Gross margin"
            suffix="%"
            value={grossMargin}
            onChange={(v) => setGrossMargin(Math.min(100, v))}
          />
          <NumberField
            label="Monthly churn"
            suffix="%"
            value={churn}
            onChange={(v) => setChurn(Math.min(100, v))}
            step={0.5}
            hint="Share of customers who leave each month."
          />
          <NumberField
            label="Cost to acquire one"
            prefix="$"
            value={cac}
            onChange={setCac}
            step={10}
            hint="Ads, content, sales time."
          />
        </div>
      }
      result={
        u ? (
          <>
            <div className="p-6 max-[760px]:p-5">
              <BigStat
                label="LTV : CAC"
                value={u.ratio ? `${u.ratio.toFixed(1)} : 1` : "∞"}
                tone={verdict?.[1] ?? "text-ink"}
                sub={
                  verdict
                    ? `${verdict[0]}. Aim for 3:1 or better.`
                    : "Free acquisition. Lucky you."
                }
              />
              <div className="mt-6 grid grid-cols-3 gap-2">
                <MiniStat label="lifetime value" value={money(u.ltv)} />
                <MiniStat
                  label="payback"
                  value={`${u.payback.toFixed(1)} mo`}
                />
                <MiniStat
                  label="avg lifetime"
                  value={`${u.lifetime.toFixed(0)} mo`}
                />
              </div>
            </div>
            <ProofBar
              text={summary}
              postText={`Unit economics check: ${summary}`}
            />
          </>
        ) : (
          <div className="p-6">
            <BigStat
              label="LTV : CAC"
              value="—"
              sub="Add a churn rate and a margin above zero."
            />
          </div>
        )
      }
      notes={
        <>
          <p>LTV = revenue per customer × gross margin ÷ monthly churn.</p>
          <p>
            Payback = CAC ÷ monthly margin per customer. Under 12 months is good
            for self-serve SaaS.
          </p>
        </>
      }
    />
  );
}
