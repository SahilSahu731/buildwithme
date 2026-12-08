"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiTerminalWindowDuotone as Terminal,
  PiToolboxDuotone as Toolbox,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Feed } from "@/components/feed/feed";
import { addDays, previewShip, weekOf, weekProgress } from "@/lib/ship";
import { BuildShorts } from "./build-shorts";
import { ShipTicker } from "./ship-ticker";

const DAY = 86_400_000;

function greeting(hour: number) {
  return hour < 5
    ? "Up late"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
}

/**
 * The community's commit graph: every goal shipped in the last twelve weeks,
 * one cell per day, Monday at the top. It lights up column by column.
 */
function CommunityGraph({ now }: { now: Date }) {
  const { data } = useWorkspace();
  const { cells, total } = useMemo(() => {
    const start = Date.parse(`${addDays(weekOf(now), -7 * 11)}T00:00:00Z`);
    const counts = new Array<number>(84).fill(0);
    let total = 0;
    for (const g of previewShip(data).goals) {
      if (g.status !== "shipped" || !g.doneAt) continue;
      const i = Math.floor((Date.parse(g.doneAt) - start) / DAY);
      if (i >= 0 && i < 84) {
        counts[i]++;
        total++;
      }
    }
    const today = Math.floor((now.getTime() - start) / DAY);
    return {
      total,
      cells: counts.map((n, i) => ({ n, future: i > today })),
    };
  }, [data, now]);
  const level = (n: number) =>
    n === 0
      ? "bg-white/6"
      : n === 1
        ? "bg-mint/45"
        : n === 2
          ? "bg-mint/75"
          : "bg-mint";

  return (
    <figure className="m-0 shrink-0 rounded-2xl bg-black/25 p-4 shadow-[inset_0_1px_0_#ffffff0a] max-[1180px]:hidden">
      <div
        className="grid grid-flow-col grid-rows-7 gap-[3px]"
        role="img"
        aria-label={`${total} goals shipped by the community in the last 12 weeks`}
      >
        {cells.map((c, i) => (
          <span
            key={i}
            className={`size-[11px] rounded-[3px] ${c.future ? "bg-transparent" : level(c.n)}`}
            style={{
              animation: `block-in 0.45s var(--ease-out-expo) ${Math.floor(i / 7) * 55 + (i % 7) * 12}ms both`,
            }}
          />
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-3 font-mono text-[11px] text-faint">
        <span>12 weeks</span>
        <span>
          <span className="text-mint-text">{total}</span> ships
        </span>
      </figcaption>
    </figure>
  );
}

/** The intro: who this is for (visitors) or where your week stands (members). */
function Hero() {
  const { data, me, demo } = useWorkspace();
  // Clock-based text renders after mount, so server and client agree.
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  const ship = previewShip(data);
  const week = weekOf(now ?? new Date(0));
  const shippedThisWeek = ship.goals.filter(
    (g) => g.week === week && g.status === "shipped",
  ).length;
  const next = ship.goals.find(
    (g) => g.userId === me.id && g.week === week && g.status === "planned",
  );
  const left = now ? Math.max(1, Math.ceil(7 - weekProgress(now) * 7)) : null;

  return (
    <section
      aria-labelledby="home-title"
      className="relative mb-5 overflow-hidden rounded-[28px] bg-surface shadow-card"
    >
      <div className="blueprint pointer-events-none absolute inset-0 mask-b-from-20%" />
      <div className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-brand/12 blur-3xl" />
      <div className="relative flex items-center gap-8 p-8 max-[760px]:p-6">
        <div className="min-w-0 flex-1 animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
          <p
            className="m-0 mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[12.5px] text-muted"
            suppressHydrationWarning
          >
            <Terminal size={15} className="text-brand-text" />
            {demo ? (
              <>
                <span className="text-text">~/buildwithme</span>
                <span className="text-faint">$</span>
                <span>
                  {now ? `${shippedThisWeek} goals shipped this week` : "…"}
                </span>
              </>
            ) : (
              <>
                <span className="text-text">~/home</span>
                <span className="text-faint">·</span>
                <span>
                  {left !== null &&
                    `${left} ${left === 1 ? "day" : "days"} left this week`}
                </span>
              </>
            )}
            <span
              aria-hidden="true"
              className="inline-block h-[1.05em] w-[0.5em] bg-brand-text/80 [animation:caret_1s_steps(1)_infinite]"
            />
          </p>
          {demo ? (
            <h1
              id="home-title"
              className="m-0 mb-3 text-[46px] leading-[1] font-medium tracking-[-0.055em] max-[760px]:text-[36px]"
            >
              Stop building{" "}
              <span className="relative inline-block text-faint">
                alone.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 h-2.5 w-full text-brand"
                >
                  <path
                    d="M3 8 C 50 2, 120 2, 197 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    pathLength={1}
                    className="[stroke-dasharray:1] animate-[draw_1.1s_var(--ease-out-expo)_0.5s_both] motion-reduce:animate-none"
                  />
                </svg>
              </span>
            </h1>
          ) : (
            <h1
              id="home-title"
              className="m-0 mb-3 text-[40px] leading-[1.04] font-medium tracking-[-0.05em] max-[760px]:text-[32px]"
              suppressHydrationWarning
            >
              {greeting(now?.getHours() ?? 12)}, {me.name.split(" ")[0]}.{" "}
              <span className="text-faint">What ships this week?</span>
            </h1>
          )}
          <p className="m-0 mb-6 max-w-120 text-[15.5px] leading-relaxed text-muted">
            {demo ? (
              <>
                Commit on Monday, ship by Sunday, and trade honest feedback with
                people who build too.{" "}
                <span className="text-text">Proof of work, not posts.</span>
              </>
            ) : next ? (
              <>
                Next up: <span className="text-text">{next.text}</span>. Ship it
                with a link and your streak keeps going.
              </>
            ) : (
              "Commit to one small goal. Specific beats ambitious."
            )}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={demo ? "/login" : "/ship"}
              className="group/cta inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[14.5px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
            >
              {demo
                ? "Start your first week"
                : next
                  ? "Ship it"
                  : "Plan your week"}
              <ArrowRight
                size={15}
                className="transition-transform group-hover/cta:translate-x-0.5"
              />
            </Link>
            <Link
              href="/tools"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-surface-raised px-4.5 text-[14.5px] font-medium text-text transition-colors hover:bg-surface-hover"
            >
              <Toolbox size={16} className="text-gold-text" />
              Free founder tools
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex min-h-11 items-center px-2 text-[14px] text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              How it works
            </Link>
          </div>
        </div>
        {now && <CommunityGraph now={now} />}
      </div>
    </section>
  );
}

/**
 * Home: the builder's home base. A short intro, the live ship log, this
 * week's build shorts, then the feed. The right sidebar carries your week,
 * trending projects and top builders.
 */
export function Home() {
  return (
    <div className="min-w-0">
      <Hero />
      <ShipTicker />
      <BuildShorts />
      <Feed embedded />
    </div>
  );
}
