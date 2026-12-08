"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiPlusBold as Plus,
  PiXBold as Remove,
} from "react-icons/pi";
import {
  equityFactors,
  equitySplit,
  money,
  safeDilution,
  type EquityFactor,
} from "@/lib/tools/finance";
import { toolBySlug } from "./registry";
import {
  BigStat,
  MiniStat,
  NumberField,
  ProofBar,
  ToolShell,
  fieldClass,
} from "./kit";

const founderColors = ["bg-iris", "bg-mint", "bg-gold", "bg-azure"];
const founderText = [
  "text-iris-text",
  "text-mint-text",
  "text-gold-text",
  "text-azure-text",
];

type Founder = { name: string; scores: Record<EquityFactor, number> };
const blank = (name: string, n: number): Founder => ({
  name,
  scores: Object.fromEntries(equityFactors.map(([k]) => [k, n])) as Record<
    EquityFactor,
    number
  >,
});

export function EquitySplitTool() {
  const [founders, setFounders] = useState<Founder[]>([
    {
      name: "You",
      scores: { idea: 8, time: 10, build: 9, sell: 3, capital: 5, risk: 8 },
    },
    {
      name: "Cofounder",
      scores: { idea: 2, time: 10, build: 3, sell: 9, capital: 5, risk: 8 },
    },
  ]);
  const split = equitySplit(founders.map((f) => f.scores));
  const update = (i: number, next: Partial<Founder>) =>
    setFounders((fs) => fs.map((f, j) => (j === i ? { ...f, ...next } : f)));
  const summary = founders
    .map((f, i) => `${f.name || `Founder ${i + 1}`} ${split[i]}%`)
    .join(" · ");

  return (
    <ToolShell
      tool={toolBySlug("equity-split")!}
      inputs={
        <div>
          <div className="mb-5 flex flex-wrap gap-2">
            {founders.map((f, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span
                  className={`size-2.5 shrink-0 rounded-full ${founderColors[i]}`}
                />
                <input
                  aria-label={`Founder ${i + 1} name`}
                  value={f.name}
                  maxLength={24}
                  onChange={(e) => update(i, { name: e.target.value })}
                  className={`${fieldClass} w-32 py-1.5 text-[14px]`}
                />
                {founders.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove ${f.name || `founder ${i + 1}`}`}
                    onClick={() =>
                      setFounders((fs) => fs.filter((_, j) => j !== i))
                    }
                    className="grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-hover hover:text-ink"
                  >
                    <Remove size={12} />
                  </button>
                )}
              </div>
            ))}
            {founders.length < 4 && (
              <button
                type="button"
                onClick={() =>
                  setFounders((fs) => [
                    ...fs,
                    blank(`Founder ${fs.length + 1}`, 5),
                  ])
                }
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface-raised hover:text-ink"
              >
                <Plus size={12} /> Add founder
              </button>
            )}
          </div>
          <div className="grid gap-4">
            {equityFactors.map(([key, label, weight]) => (
              <fieldset key={key} className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2 flex w-full justify-between text-[13px] text-muted">
                  <span>{label}</span>
                  <span className="font-mono text-[11.5px] text-faint">
                    weight {weight}
                  </span>
                </legend>
                <div className="grid gap-1.5">
                  {founders.map((f, i) => (
                    <label key={i} className="flex items-center gap-3">
                      <span
                        className={`w-20 truncate font-mono text-[12px] ${founderText[i]}`}
                      >
                        {f.name || `Founder ${i + 1}`}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        value={f.scores[key]}
                        aria-label={`${f.name || `Founder ${i + 1}`}: ${label}`}
                        onChange={(e) =>
                          update(i, {
                            scores: {
                              ...f.scores,
                              [key]: Number(e.target.value),
                            },
                          })
                        }
                        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-(--color-brand)"
                      />
                      <span className="w-5 text-right font-mono text-[12px] text-text tabular-nums">
                        {f.scores[key]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>
      }
      result={
        <>
          <div className="p-6 max-[760px]:p-5">
            <p className="m-0 font-mono text-[12px] text-faint">
              suggested split
            </p>
            <div
              className="mt-4 flex h-14 overflow-hidden rounded-2xl"
              aria-hidden="true"
            >
              {split.map((pct, i) => (
                <span
                  key={i}
                  className={`grid place-items-center font-mono text-[14px] font-medium text-black transition-[width] duration-500 ease-(--ease-out-expo) ${founderColors[i]}`}
                  style={{ width: `${pct}%` }}
                >
                  {pct >= 12 ? `${Math.round(pct)}%` : ""}
                </span>
              ))}
            </div>
            <ul className="m-0 mt-5 grid list-none gap-2 p-0">
              {founders.map((f, i) => (
                <li key={i} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[15px] text-text">
                    <i
                      className={`size-2.5 rounded-full ${founderColors[i]}`}
                    />
                    {f.name || `Founder ${i + 1}`}
                  </span>
                  <span className="font-mono text-[22px] tracking-[-0.03em] tabular-nums">
                    {split[i]}%
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl bg-black/20 px-4 py-3 text-[13px] leading-relaxed text-muted">
              Whatever you pick, vest it: four years with a one-year cliff is
              the norm. And before you sign anything,{" "}
              <Link
                href="/together"
                className="inline-flex items-center gap-1 text-iris-text hover:underline"
              >
                ship together for 14 days first <ArrowRight size={12} />
              </Link>
            </div>
          </div>
          <ProofBar
            text={`Equity split: ${summary}`}
            postText={`Worked through our cofounder split on BuildWithMe: ${summary}. Four-year vesting, one-year cliff.`}
            label="Post the split"
          />
        </>
      }
      notes={
        <>
          <p>
            Each factor has a weight out of 100. Within a factor, the weight is
            shared in proportion to everyone&rsquo;s scores, so two people
            scoring 10 and 5 on &ldquo;builds the product&rdquo; get 13.3 and
            6.7 of its 20 points.
          </p>
          <p>
            It&rsquo;s a conversation starter, not a contract. Equal splits are
            common and fine when commitment is equal; talk to a lawyer before
            signing.
          </p>
        </>
      }
    />
  );
}

export function SafeTool() {
  const [safes, setSafes] = useState([
    { amount: 250_000, cap: 6_000_000 },
    { amount: 100_000, cap: 8_000_000 },
  ]);
  const [founders, setFounders] = useState(90);
  const [pool, setPool] = useState(10);
  const d = safeDilution({ safes, founders, pool });
  const raised = safes.reduce((a, s) => a + s.amount, 0);
  const summary = d
    ? `Raising ${money(raised)} on post-money SAFEs sells ${d.sold.toFixed(1)}% of the company; founders keep ${d.founders.toFixed(1)}% before the priced round.`
    : "";

  return (
    <ToolShell
      tool={toolBySlug("safe")!}
      inputs={
        <div className="grid gap-5">
          {safes.map((s, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_1fr_auto] items-end gap-3"
            >
              <NumberField
                label={`SAFE ${i + 1} amount`}
                prefix="$"
                value={s.amount}
                step={25_000}
                onChange={(v) =>
                  setSafes((xs) =>
                    xs.map((x, j) => (j === i ? { ...x, amount: v } : x)),
                  )
                }
              />
              <NumberField
                label="Post-money cap"
                prefix="$"
                value={s.cap}
                step={500_000}
                onChange={(v) =>
                  setSafes((xs) =>
                    xs.map((x, j) => (j === i ? { ...x, cap: v } : x)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Remove SAFE ${i + 1}`}
                disabled={safes.length === 1}
                onClick={() => setSafes((xs) => xs.filter((_, j) => j !== i))}
                className="mb-1 grid size-9 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-0"
              >
                <Remove size={13} />
              </button>
            </div>
          ))}
          {safes.length < 5 && (
            <button
              type="button"
              onClick={() =>
                setSafes((xs) => [...xs, { amount: 50_000, cap: 8_000_000 }])
              }
              className="inline-flex w-fit items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface-raised hover:text-ink"
            >
              <Plus size={12} /> Add a SAFE
            </button>
          )}
          <div className="grid grid-cols-2 gap-4 border-t border-white/6 pt-5">
            <NumberField
              label="Founders own today"
              suffix="%"
              value={founders}
              onChange={(v) => setFounders(Math.min(100, v))}
            />
            <NumberField
              label="Option pool today"
              suffix="%"
              value={pool}
              onChange={(v) => setPool(Math.min(100 - founders, v))}
            />
          </div>
        </div>
      }
      result={
        d ? (
          <>
            <div className="p-6 max-[760px]:p-5">
              <BigStat
                label="founders keep"
                value={`${d.founders.toFixed(1)}%`}
                sub={`You sell ${d.sold.toFixed(1)}% for ${money(raised)}.`}
              />
              <div
                className="mt-6 flex h-10 overflow-hidden rounded-xl"
                aria-hidden="true"
              >
                <span
                  className="bg-brand"
                  style={{ width: `${d.founders}%` }}
                />
                <span className="bg-gold/70" style={{ width: `${d.pool}%` }} />
                {d.investors.map((p, i) => (
                  <span
                    key={i}
                    className={i % 2 ? "bg-azure/60" : "bg-azure"}
                    style={{ width: `${p}%` }}
                  />
                ))}
                <span className="flex-1 bg-white/10" />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <MiniStat
                  label="founders"
                  value={`${d.founders.toFixed(1)}%`}
                />
                <MiniStat label="option pool" value={`${d.pool.toFixed(1)}%`} />
                {d.investors.map((p, i) => (
                  <MiniStat
                    key={i}
                    label={`SAFE ${i + 1}`}
                    value={`${p.toFixed(1)}%`}
                  />
                ))}
              </div>
            </div>
            <ProofBar text={summary} postText={summary} label="Post it" />
          </>
        ) : (
          <div className="p-6">
            <BigStat
              label="founders keep"
              value="—"
              tone="text-rose-text"
              sub="Those SAFEs would sell 100% or more of the company. Check the caps."
            />
          </div>
        )
      }
      notes={
        <>
          <p>
            A post-money SAFE converts into amount ÷ post-money cap of the
            company. Everyone else, founders and pool, shrinks in proportion.
          </p>
          <p>
            This ignores discounts, pro rata rights and the priced round itself,
            which dilutes everyone again. An estimate for planning, not legal or
            financial advice.
          </p>
        </>
      }
    />
  );
}
