"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  PiCheckBold as Check,
  PiCrownDuotone as Crown,
  PiMinusBold as No,
  PiScalesDuotone as Fair,
  PiSparkleDuotone as Sparkle,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { FeedbackDialog } from "@/components/layout/feedback-dialog";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";

/*
 * Pricing. Paid plans are not live yet: the paid buttons collect early-access
 * requests through the feedback inbox and take no payment.
 */

type Plan = {
  id: "free" | "pro" | "max";
  name: string;
  monthly: number;
  pitch: string;
  features: string[];
};

const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    pitch: "Everything you need to ship in public, forever.",
    features: [
      "Ship week goals, streaks and the weekly board",
      "All founder tools, unlimited",
      "Feedback swap: earn reviews by giving them",
      "14-day trial sprints",
      "Public project pages and a builder profile",
      "Waitlist up to 100 sign-ups",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 12,
    pitch: "For builders turning a project into a product.",
    features: [
      "Everything in Free",
      "Unlimited projects and build pages",
      "Waitlist up to 2,000, with CSV export",
      "Verified GitHub activity on your profile",
      "Page analytics: who's looking at your build",
      "Custom domain for your build page",
      "See who viewed your builder profile",
    ],
  },
  {
    id: "max",
    name: "Pro Max",
    monthly: 29,
    pitch: "For founders with users, revenue and a raise in sight.",
    features: [
      "Everything in Pro",
      "Stripe-verified MRR badge",
      "Unlimited waitlist, plus email your waitlist",
      "Verified Vercel deploys",
      "A featured launch slot on Explore",
      "Monthly investor update template, prefilled",
      "Up to 3 seats for cofounders",
    ],
  },
];

/** Planned, not built yet: shown with a "soon" tag so nobody pays for a promise. */
const soon = new Set([
  "Waitlist up to 100 sign-ups",
  "Unlimited projects and build pages",
  "Waitlist up to 2,000, with CSV export",
  "Verified GitHub activity on your profile",
  "Page analytics: who's looking at your build",
  "Custom domain for your build page",
  "See who viewed your builder profile",
  "Stripe-verified MRR badge",
  "Unlimited waitlist, plus email your waitlist",
  "Verified Vercel deploys",
  "A featured launch slot on Explore",
  "Monthly investor update template, prefilled",
  "Up to 3 seats for cofounders",
  "Waitlist sign-ups",
  "Verified activity",
  "Build page analytics",
  "Custom domain",
  "Featured launch",
  "Cofounder seats",
]);

function Soon() {
  return (
    <span className="ml-1.5 rounded-full bg-surface-active px-1.5 py-px font-mono text-[10.5px] text-faint">
      soon
    </span>
  );
}

const compare: [
  string,
  string | boolean,
  string | boolean,
  string | boolean,
][] = [
  ["Ship week, streaks, cheers", true, true, true],
  ["Founder tools", "All", "All", "All"],
  ["Feedback swap", "Earn by giving", "Earn by giving", "Earn by giving"],
  ["Trial sprints", true, true, true],
  ["Projects", "Unlimited", "Unlimited", "Unlimited"],
  ["Waitlist sign-ups", "100", "2,000 + export", "Unlimited + email"],
  ["Verified activity", false, "GitHub", "GitHub, Vercel, Stripe MRR"],
  ["Build page analytics", false, true, true],
  ["Custom domain", false, true, true],
  ["Featured launch", false, false, true],
  ["Cofounder seats", false, false, "3"],
];

function Cell({ value }: { value: string | boolean }) {
  if (value === true)
    return (
      <Check
        size={15}
        aria-label="Included"
        className="mx-auto text-mint-text"
      />
    );
  if (value === false)
    return (
      <No size={14} aria-label="Not included" className="mx-auto text-faint" />
    );
  return <span className="text-[13.5px] text-text">{value}</span>;
}

export function Pricing() {
  const { demo } = useWorkspace();
  const [yearly, setYearly] = useState(true);
  const [ask, setAsk] = useState(false);
  const toggle = useRef<HTMLDivElement>(null);
  const price = (p: Plan) =>
    yearly ? Math.round((p.monthly * 10) / 12) : p.monthly;

  return (
    <div className="mx-auto max-w-280">
      <header className="mb-10 text-center animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
        <p className="m-0 mb-4 font-mono text-[12.5px] text-muted">
          <span className="text-brand-text">›</span> pricing
        </p>
        <h1 className="m-0 text-[52px] leading-[1] font-medium tracking-[-0.055em] max-[760px]:text-[36px]">
          Free to build.{" "}
          <span className="text-faint">Pro when it&rsquo;s a business.</span>
        </h1>
        <p className="mx-auto mt-4 mb-7 max-w-140 text-[16.5px] leading-relaxed text-muted">
          Everything that makes BuildWithMe work is free. Pay for the tools that
          help you grow: waitlists, verified revenue, a featured launch.
        </p>
        <div
          ref={toggle}
          role="radiogroup"
          aria-label="Billing period"
          className="relative mx-auto inline-flex rounded-full bg-surface p-1 shadow-card"
        >
          <SlidingIndicator
            container={toggle}
            selector='[aria-checked="true"]'
            className="rounded-full bg-surface-active"
          />
          {[
            [false, "Monthly"],
            [true, "Yearly · 2 months free"],
          ].map(([value, label]) => (
            <button
              key={String(value)}
              type="button"
              role="radio"
              aria-checked={yearly === value}
              onClick={() => setYearly(value as boolean)}
              className="relative rounded-full px-4 py-1.5 text-[13.5px] text-muted transition-colors aria-checked:text-ink"
            >
              {label as string}
            </button>
          ))}
        </div>
      </header>

      <div className="stagger mb-6 grid grid-cols-3 gap-4 max-[1000px]:grid-cols-1">
        {plans.map((plan) => {
          const max = plan.id === "max";
          return (
            <section
              key={plan.id}
              aria-labelledby={`plan-${plan.id}`}
              className={`relative flex flex-col overflow-hidden rounded-[26px] p-6 shadow-card ${max ? "bg-surface-raised" : "bg-surface"}`}
            >
              {max && (
                <>
                  <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand/18 blur-3xl" />
                  <div className="blueprint pointer-events-none absolute inset-0 mask-b-from-10%" />
                </>
              )}
              <div className="relative flex items-center justify-between">
                <h2
                  id={`plan-${plan.id}`}
                  className="m-0 flex items-center gap-2 text-[18px] font-medium tracking-[-0.02em]"
                >
                  {max && <Crown size={18} className="text-brand-text" />}
                  {plan.id === "pro" && (
                    <Sparkle size={18} className="text-gold-text" />
                  )}
                  {plan.name}
                </h2>
                {max && (
                  <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-mono text-[11.5px] text-brand-text">
                    for founders
                  </span>
                )}
              </div>
              <p className="relative m-0 mt-1.5 min-h-10 text-[14px] leading-snug text-muted">
                {plan.pitch}
              </p>
              <p className="relative m-0 mt-5 flex items-baseline gap-1.5">
                <span className="text-[46px] leading-none font-medium tracking-[-0.05em] tabular-nums">
                  ${price(plan)}
                </span>
                <span className="text-[14px] text-muted">
                  {plan.monthly
                    ? yearly
                      ? "/ mo, billed yearly"
                      : "/ mo"
                    : "forever"}
                </span>
              </p>
              <div className="relative mt-6">
                {plan.id === "free" ? (
                  <Link
                    href={demo ? "/login" : "/ship"}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-surface-active px-5 text-[14.5px] font-medium text-ink transition-colors hover:bg-surface-hover"
                  >
                    {demo ? "Start free" : "You're on Free"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAsk(true)}
                    className={`inline-flex min-h-11 w-full items-center justify-center rounded-xl px-5 text-[14.5px] font-medium transition-colors ${max ? "bg-primary text-primary-ink hover:bg-primary-hover" : "bg-surface-active text-ink hover:bg-surface-hover"}`}
                  >
                    Get early access
                  </button>
                )}
              </div>
              <ul className="relative m-0 mt-6 grid list-none gap-2.5 p-0">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 text-[14px] leading-snug text-text"
                  >
                    <Check
                      size={14}
                      className={`mt-0.5 shrink-0 ${max ? "text-brand-text" : "text-mint-text"}`}
                    />
                    <span>
                      {f}
                      {soon.has(f) && <Soon />}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="m-0 mb-14 text-center font-mono text-[12px] text-faint">
        paid plans aren&rsquo;t live yet · “soon” features are in the works ·
        early access takes no payment
      </p>

      {/* The rule */}
      <section
        aria-labelledby="fair-title"
        className="mb-14 flex items-start gap-5 rounded-[26px] bg-surface p-7 shadow-card max-[760px]:flex-col"
      >
        <span className="grid size-13 shrink-0 place-items-center rounded-2xl gem-mint text-mint-text">
          <Fair size={26} />
        </span>
        <div>
          <h2
            id="fair-title"
            className="m-0 text-[22px] font-medium tracking-[-0.03em]"
          >
            Money buys tools. <span className="text-faint">Never trust.</span>
          </h2>
          <p className="m-0 mt-2 max-w-170 text-[15px] leading-relaxed text-muted">
            No plan buys reviews, cheers, streaks or a &ldquo;Sharp eye&rdquo;
            badge. Feedback swap credits are earned by giving honest reviews, on
            every plan. Proof of work only means something if it can&rsquo;t be
            bought.
          </p>
        </div>
      </section>

      {/* Compare */}
      <section aria-labelledby="compare-title" className="mb-6">
        <h2
          id="compare-title"
          className="m-0 mb-4 text-[20px] font-medium tracking-[-0.03em]"
        >
          Compare plans
        </h2>
        <div className="overflow-x-auto rounded-[22px] bg-surface shadow-card">
          <table className="w-full min-w-150 border-collapse text-left">
            <thead>
              <tr className="font-mono text-[12px] text-faint">
                <th scope="col" className="px-5 py-4 font-normal">
                  feature
                </th>
                {plans.map((p) => (
                  <th
                    key={p.id}
                    scope="col"
                    className="px-5 py-4 text-center font-normal"
                  >
                    {p.name.toLowerCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compare.map(([label, ...cells]) => (
                <tr key={label} className="border-t border-white/5">
                  <th
                    scope="row"
                    className="px-5 py-3 text-[14px] font-normal text-muted"
                  >
                    {label}
                    {soon.has(label) && <Soon />}
                  </th>
                  {cells.map((c, i) => (
                    <td key={i} className="px-5 py-3 text-center">
                      <Cell value={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <FeedbackDialog
        open={ask}
        onClose={() => setAsk(false)}
        path="/pricing"
        intent="pro"
      />
    </div>
  );
}
