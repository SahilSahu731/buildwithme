"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PiArrowRight as ArrowRight,
  PiChatsCircleDuotone as Chats,
  PiCoinsDuotone as Coins,
  PiFlagDuotone as Flag,
  PiLightningDuotone as Bolt,
  PiPlayFill as Play,
  PiPlusBold as Plus,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useCommunity } from "@/components/providers/community-provider";
import {
  SPRINT_DAYS,
  addDays,
  previewShip,
  shipStats,
  sprintMembers,
  weekOf,
  weekProgress,
} from "@/lib/ship";
import {
  REQUEST_COST,
  REVIEWS_PER_REQUEST,
  previewSwap,
  reviewQueue,
  swapCredits,
  unratedReviews,
} from "@/lib/swap";
import { tint, type Tint } from "@/lib/tints";
import { StreakBadge } from "./ship-ui";
import { PromoArt, ShipArt, SwapArt, TogetherArt } from "@/components/ui/art";
import { WeekDemo } from "./week-demo";
import { SectionHeading as Heading, card } from "@/components/ui/page";

type Step = {
  hue: Tint;
  pain: string;
  Art: (props: { className?: string }) => ReactNode;
  title: string;
  body: string;
  status: string;
  href: string;
  cta: string;
};
type Todo = {
  key: string;
  hue: Tint;
  icon: ReactNode;
  title: string;
  body: string;
  href: string;
  cta: string;
};

/** Objections a first-time visitor has, answered plainly. */
const faqs: [string, string][] = [
  [
    "I'm not ready to show anything yet.",
    "Good, nobody is. Goals are about the work, not the polish: “fix the signup bug” counts. Proof is just a link: a commit, a deploy, a screenshot.",
  ],
  [
    "What happens if I miss a week?",
    "Mark the goal missed and carry it into next week. Your streak resets, Monday is a fresh start, and nobody gets pinged about it.",
  ],
  [
    "Why would strangers review my product?",
    `Because they want reviews too. Each review you give earns a credit, ${REQUEST_COST} credits buy a request, and every request collects ${REVIEWS_PER_REQUEST} reviews. Your first request is free.`,
  ],
  [
    "Who sees the feedback I get?",
    "Only you and the reviewer. Profiles show how many reviews someone gave, never what they said.",
  ],
  [
    "Do I need to be looking for a cofounder?",
    `No. Plenty of builders only use Ship week. ${SPRINT_DAYS}-day sprints are there for the day someone's work makes you curious.`,
  ],
];

/** Counts up to a number once it scrolls into view. */
function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1200);
        setShown(Math.round(value * (1 - (1 - p) ** 3)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      setShown(0);
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return <span ref={ref}>{shown}</span>;
}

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
 * How it works: the pitch in full. What BuildWithMe is, a week played out,
 * the three ways side projects die and the fix for each, and straight
 * answers to the questions people ask before joining.
 */
export function HowItWorks() {
  const { data, me, demo } = useWorkspace();
  const { community } = useCommunity();
  // Clock-based text renders after mount, so server and client agree.
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);

  const ship = previewShip(data);
  const swap = previewSwap(data);
  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const person = (id: string) => data.profiles.find((p) => p.id === id);
  const first = (id: string) => person(id)?.name.split(" ")[0] ?? "A builder";
  const week = weekOf();
  const stats = shipStats(ship, me.id);
  const credits = swapCredits(swap, me.id);
  const unrated = unratedReviews(swap, me.id);
  const queue = reviewQueue(swap, me.id, blocked);
  const invite = ship.sprints.find(
    (s) =>
      s.status === "invited" &&
      s.partnerId === me.id &&
      !blocked.has(s.ownerId),
  );
  const mySprint = ship.sprints.find(
    (s) => s.status === "active" && sprintMembers(s).includes(me.id),
  );
  const planned = ship.goals.filter(
    (g) => g.userId === me.id && g.week === week && g.status === "planned",
  );
  const open = [
    ...new Map(
      [...community.profiles, ...data.profiles].map((p) => [p.id, p]),
    ).values(),
  ].filter(
    (p) =>
      p.id !== me.id &&
      !blocked.has(p.id) &&
      community.preferences[p.id]?.available,
  );

  const steps: Step[] = [
    {
      hue: "mint",
      pain: "Week three. The repo goes quiet.",
      Art: ShipArt,
      title: "Say it Monday. Prove it Sunday.",
      body: "Commit to a few small goals, then ship them with a link as proof. A streak people can see is hard to break.",
      status: stats.thisWeekTotal
        ? `${stats.thisWeekShipped} of ${stats.thisWeekTotal} shipped · ${stats.streak}-week streak`
        : "No goals yet this week",
      href: "/ship",
      cta: "Ship week",
    },
    {
      hue: "gold",
      pain: "You launch to silence. Friends say “looks great!”",
      Art: SwapArt,
      title: "Give two reviews. Get three back.",
      body: `Builders spend fifteen minutes in your product and tell you where they got stuck. Every review you give earns a credit; ${REQUEST_COST} credits buy a request. Your first one is free.`,
      status: `${Math.max(0, credits.balance)} ${credits.balance === 1 ? "credit" : "credits"} · ${queue.length} ${queue.length === 1 ? "product needs" : "products need"} review`,
      href: "/swap",
      cta: "Feedback swap",
    },
    {
      hue: "iris",
      pain: "Finding a cofounder feels like a blind date.",
      Art: TogetherArt,
      title: `Try a cofounder for ${SPRINT_DAYS} days.`,
      body: "One shared goal, a deadline, and no equity talk. Decide with evidence, not vibes.",
      status: mySprint
        ? `Sprinting on “${mySprint.title}”`
        : invite
          ? `${first(invite.ownerId)} invited you to a sprint`
          : `${open.length} ${open.length === 1 ? "builder is" : "builders are"} open to a sprint`,
      href: "/together",
      cta: "Together",
    },
  ];

  // Live numbers from the community, for the strip under the hero.
  const shippedThisWeek = ship.goals.filter(
    (g) => g.week === week && g.status === "shipped",
  ).length;
  const pulse = [
    [data.profiles.length, "builders", "azure"],
    [shippedThisWeek, "goals shipped this week", "mint"],
    [swap.reviews.length, "honest reviews given", "gold"],
    [
      ship.sprints.filter((s) => s.status === "active").length,
      "sprints running",
      "iris",
    ],
  ] as const;

  const todos: Todo[] = [];
  if (invite)
    todos.push({
      key: "invite",
      hue: "iris",
      icon: <Bolt size={16} />,
      title: `${first(invite.ownerId)} invited you to a sprint`,
      body: invite.title,
      href: "/together",
      cta: "View invite",
    });
  if (unrated.length)
    todos.push({
      key: "rate",
      hue: "azure",
      icon: <Chats size={16} />,
      title: `Read ${unrated.length} ${unrated.length === 1 ? "review" : "reviews"} of your product`,
      body: "Rate each one so helpful reviewers keep their credit.",
      href: "/swap?view=requests",
      cta: "Read",
    });
  if (!stats.thisWeekTotal)
    todos.push({
      key: "commit",
      hue: "mint",
      icon: <Flag size={16} />,
      title: "Commit to this week's first goal",
      body: "Small and specific beats big and vague.",
      href: "/ship",
      cta: "Commit",
    });
  else if (planned[0])
    todos.push({
      key: "ship",
      hue: "mint",
      icon: <Flag size={16} />,
      title: `Ship “${planned[0].text}”`,
      body:
        planned.length > 1
          ? `${planned.length} goals still open this week.`
          : "Your last open goal this week.",
      href: "/ship",
      cta: "Ship it",
    });
  if (queue[0])
    todos.push({
      key: "review",
      hue: "gold",
      icon: <Coins size={16} />,
      title: `Review ${queue[0].title} for ${first(queue[0].ownerId)}`,
      body: `Earn a credit. ${REQUEST_COST} credits buy you three reviews.`,
      href: "/swap",
      cta: "Review",
    });

  const ratio = stats.thisWeekTotal
    ? stats.thisWeekShipped / stats.thisWeekTotal
    : 0;
  const left = now ? Math.max(1, Math.ceil(7 - weekProgress(now) * 7)) : null;

  return (
    <div className="mx-auto max-w-280">
      {/* 1. What this is, and where you stand. */}
      <section
        aria-labelledby="home-title"
        className="mb-14 grid grid-cols-[minmax(0,1fr)_320px] items-center gap-10 max-[1000px]:grid-cols-1 max-[1000px]:gap-8 max-[760px]:mb-10"
      >
        <div className="min-w-0 animate-[content-reveal_0.8s_var(--ease-out-expo)_both] motion-reduce:animate-none">
          {demo ? (
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-2 text-[13px] text-muted shadow-card">
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[12px] font-medium text-brand-text">
                For solo builders
              </span>
              Indie hackers, side projects, weekend founders
            </p>
          ) : (
            <p className="mb-5 text-[14px] text-muted" suppressHydrationWarning>
              {greeting(now?.getHours() ?? 12)}, {me.name.split(" ")[0]}.
              {left !== null &&
                ` ${left} ${left === 1 ? "day" : "days"} left this week.`}
            </p>
          )}
          <h1
            id="home-title"
            className="mb-4 max-w-160 text-[62px] leading-[0.98] font-medium tracking-[-0.055em] max-[760px]:text-[42px]"
          >
            Stop building{" "}
            <span className="relative inline-block text-faint">
              alone.
              <svg
                aria-hidden="true"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1 left-0 h-3 w-full text-brand"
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
          <p className="mb-7 max-w-140 text-[18px] leading-relaxed text-muted max-[760px]:text-[16px]">
            Ship every week with builders who notice. Trade honest feedback, and
            find someone worth building with.{" "}
            <span className="text-text">Proof of work, not posts.</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
            {demo ? (
              <Link
                href="/login"
                className="group/cta inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
              >
                Start your first week
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover/cta:translate-x-0.5"
                />
              </Link>
            ) : (
              <Link
                href={todos[0]?.href ?? "/ship"}
                className="group/cta inline-flex min-h-12 max-w-full items-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
              >
                <span className="truncate">
                  {todos[0] ? todos[0].title : "Plan your week"}
                </span>
                <ArrowRight
                  size={16}
                  className="shrink-0 transition-transform group-hover/cta:translate-x-0.5"
                />
              </Link>
            )}
            <a
              href="#week"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-surface px-5 text-[15px] font-medium text-text shadow-card transition-colors hover:bg-surface-raised"
            >
              <Play size={13} />
              See a week play out
            </a>
          </div>
          {demo && (
            <p className="mt-4 mb-0 text-[13px] text-faint">
              Everything below is a live preview. Click around, nothing breaks.
            </p>
          )}
        </div>

        <Link
          href="/ship"
          aria-label={`Your week: ${stats.thisWeekShipped} of ${stats.thisWeekTotal} goals shipped`}
          className={`${card} lift block p-6 animate-[content-reveal_0.9s_var(--ease-out-expo)_0.1s_both] motion-reduce:animate-none`}
        >
          <span className="flex items-center justify-between">
            <span className="text-[14px] font-medium">Your week</span>
            <StreakBadge count={stats.streak} />
          </span>
          <span className="my-6 flex items-center gap-5">
            <span
              aria-hidden="true"
              className="grid size-24 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(from -90deg, var(--color-mint) ${ratio * 360}deg, var(--color-surface-active) 0deg)`,
              }}
            >
              <span className="grid size-19 place-items-center rounded-full bg-surface text-[22px] font-medium tracking-[-0.04em] tabular-nums">
                {Math.round(ratio * 100)}%
              </span>
            </span>
            <span className="min-w-0">
              <span className="block text-[30px] leading-none font-medium tracking-[-0.04em] tabular-nums">
                {stats.thisWeekShipped}
                <span className="text-faint">/{stats.thisWeekTotal}</span>
              </span>
              <span className="mt-1.5 block text-[13px] text-muted">
                goals shipped
              </span>
            </span>
          </span>
          {now && (
            <span className="grid grid-cols-7 gap-1.5" aria-hidden="true">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
                const date = addDays(week, i);
                const done = ship.goals.some(
                  (g) =>
                    g.userId === me.id &&
                    g.status === "shipped" &&
                    g.doneAt?.slice(0, 10) === date,
                );
                const today = date === now.toISOString().slice(0, 10);
                return (
                  <span
                    key={date}
                    className={`grid justify-items-center gap-1 text-[10.5px] ${today ? "font-medium text-ink" : "text-faint"}`}
                  >
                    <span
                      className={`block h-6 w-full rounded-md ${done ? "bg-mint" : today ? "bg-surface-active ring-1 ring-inset ring-mint-line" : "bg-surface-active/60"}`}
                    />
                    {d}
                  </span>
                );
              })}
            </span>
          )}
        </Link>
      </section>

      {/* Live pulse: real numbers from the community. */}
      <ul
        aria-label="This week on BuildWithMe"
        className="stagger -mt-4 mb-16 grid list-none grid-cols-4 gap-3 p-0 max-[900px]:grid-cols-2 max-[760px]:mb-12"
      >
        {pulse.map(([value, label, hue]) => (
          <li
            key={label}
            className="group/stat rounded-[20px] bg-surface px-5 py-4 shadow-card transition-colors hover:bg-surface-raised"
          >
            <span
              className={`block text-[30px] leading-none font-medium tracking-[-0.045em] tabular-nums ${tint[hue].text}`}
            >
              <CountUp value={value} />
            </span>
            <span className="mt-1.5 block text-[13px] text-muted">{label}</span>
          </li>
        ))}
      </ul>

      {/* The product, demonstrated. */}
      <section
        id="week"
        aria-labelledby="week-title"
        className="mb-16 scroll-mt-24 max-[760px]:mb-12"
      >
        <Heading
          id="week-title"
          title="A week on BuildWithMe"
          hint="Four days, one loop. Point at it to pause."
        />
        <WeekDemo />
      </section>

      {/* 2. How it works, with where you stand in each step. */}
      <section
        id="how"
        aria-labelledby="how-title"
        className="mb-16 scroll-mt-24 max-[760px]:mb-12"
      >
        <Heading
          id="how-title"
          title="Three reasons side projects die"
          hint="Every part of BuildWithMe exists to beat one of them."
        />
        <ol className="stagger m-0 grid list-none grid-cols-3 gap-4 p-0 max-[900px]:grid-cols-1">
          {steps.map((step, i) => (
            <li key={step.title} className="min-w-0">
              <Link
                href={step.href}
                className={`${card} lift group/step flex h-full flex-col p-6`}
              >
                <span className="relative -mx-2 -mt-2 block overflow-hidden rounded-xl bg-canvas/60">
                  <step.Art className="h-30 w-full transition-transform duration-500 ease-(--ease-out-expo) group-hover/step:scale-[1.04] motion-reduce:transition-none" />
                  <span className="absolute top-3 left-3.5 text-[12px] font-medium tabular-nums text-faint">
                    0{i + 1}
                  </span>
                </span>
                <span className="mt-5 block text-[13px] text-faint line-through decoration-faint/40">
                  {step.pain}
                </span>
                <strong className="mt-1.5 block text-[19px] leading-snug font-medium tracking-[-0.025em]">
                  {step.title}
                </strong>
                <span className="mt-2 block text-[14px] leading-relaxed text-muted">
                  {step.body}
                </span>
                <span className="mt-auto pt-5">
                  <span
                    className={`block rounded-xl bg-canvas/60 px-3.5 py-2.5 text-[13px] ${tint[step.hue].text}`}
                  >
                    {step.status}
                  </span>
                  <span className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-text transition-colors group-hover/step:text-ink">
                    Open {step.cta}
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover/step:translate-x-0.5"
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {demo && (
        <section
          aria-labelledby="faq-title"
          className="mt-16 grid grid-cols-[280px_minmax(0,1fr)] gap-10 max-[900px]:grid-cols-1 max-[900px]:gap-5 max-[760px]:mt-12"
        >
          <div>
            <h2
              id="faq-title"
              className="m-0 text-[28px] leading-tight font-medium tracking-[-0.04em]"
            >
              Questions you&rsquo;re{" "}
              <span className="text-faint">probably asking.</span>
            </h2>
            <p className="mt-3 mb-0 text-[14px] leading-relaxed text-muted">
              Straight answers, no fine print.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {faqs.map(([q, a], i) => (
              <details
                key={q}
                open={i === 0}
                className="group/faq rounded-[18px] bg-surface shadow-card transition-colors open:bg-surface-raised hover:bg-surface-raised"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-faint transition-transform duration-300 group-open/faq:rotate-45"
                  />
                </summary>
                <p className="m-0 px-5 pb-5 text-[14px] leading-relaxed text-muted">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {demo && (
        <section
          aria-labelledby="join-title"
          className="group/join relative mt-16 overflow-hidden rounded-[28px] bg-surface p-10 shadow-card max-[760px]:mt-12 max-[760px]:p-6"
        >
          <PromoArt className="pointer-events-none absolute -right-6 -bottom-4 h-64 w-auto opacity-90 max-[900px]:hidden" />
          <p className="m-0 mb-3 text-[14px] text-muted">
            Your first week starts the moment you commit.
          </p>
          <h2
            id="join-title"
            className="m-0 max-w-140 text-[40px] leading-[1.02] font-medium tracking-[-0.05em] max-[760px]:text-[30px]"
          >
            Your next project deserves{" "}
            <span className="text-faint">witnesses.</span>
          </h2>
          <p className="mt-3 mb-7 max-w-120 text-[16px] leading-relaxed text-muted">
            Commit to one goal. Ship it by Sunday. Let the people who follow
            your work watch it happen.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/login"
              className="group/cta inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
            >
              Start building with us
              <ArrowRight
                size={16}
                className="transition-transform group-hover/cta:translate-x-0.5"
              />
            </Link>
            <Link
              href="/explore"
              className="inline-flex min-h-12 items-center rounded-xl bg-surface-raised px-5 text-[15px] font-medium text-text transition-colors hover:bg-surface-hover"
            >
              See what people are shipping
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
