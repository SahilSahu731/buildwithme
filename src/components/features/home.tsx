"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  PiArrowRight as ArrowRight,
  PiChatCircle as Comment,
  PiChatsCircleDuotone as Chats,
  PiCheckBold as Check,
  PiCoinsDuotone as Coins,
  PiFlagDuotone as Flag,
  PiHeart as Heart,
  PiLightningDuotone as Bolt,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useCommunity } from "@/components/providers/community-provider";
import { Avatar } from "@/components/ui/avatar";
import { recordLink } from "@/lib/public-links";
import {
  addDays,
  previewShip,
  shipStats,
  sprintMembers,
  weekOf,
  weekProgress,
} from "@/lib/ship";
import {
  REQUEST_COST,
  previewSwap,
  reviewQueue,
  swapCredits,
  unratedReviews,
} from "@/lib/swap";
import { postKindTint, tint, type Tint } from "@/lib/tints";
import { relativeTime } from "@/lib/utils";
import { StreakBadge } from "./ship-ui";
import { ShipArt, SwapArt, TogetherArt } from "@/components/ui/art";
import { SectionHeading as Heading, card } from "@/components/ui/page";

type Step = {
  hue: Tint;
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
 * Home. Says what BuildWithMe is, how it works, where you stand, and what to
 * do next, in that order. The community feed is a small part at the end.
 */
export function Home() {
  const { data, me, demo, loading } = useWorkspace();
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
  const ships = ship.goals
    .filter(
      (g) =>
        g.status === "shipped" &&
        g.doneAt &&
        g.userId !== me.id &&
        !blocked.has(g.userId),
    )
    .sort((a, b) => b.doneAt!.localeCompare(a.doneAt!))
    .slice(0, 4);
  const posts = [...data.posts]
    .filter((p) => !blocked.has(p.authorId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  const steps: Step[] = [
    {
      hue: "mint",
      Art: ShipArt,
      title: "Ship every week",
      body: "Commit to a few small goals on Monday. Mark them shipped, with a link as proof, by Sunday.",
      status: stats.thisWeekTotal
        ? `${stats.thisWeekShipped} of ${stats.thisWeekTotal} shipped · ${stats.streak}-week streak`
        : "No goals yet this week",
      href: "/ship",
      cta: "Ship week",
    },
    {
      hue: "gold",
      Art: SwapArt,
      title: "Swap honest feedback",
      body: "Review another builder's product to earn a credit. Spend credits to get three real reviews of yours.",
      status: `${Math.max(0, credits.balance)} ${credits.balance === 1 ? "credit" : "credits"} · ${queue.length} ${queue.length === 1 ? "product needs" : "products need"} review`,
      href: "/swap",
      cta: "Feedback swap",
    },
    {
      hue: "iris",
      Art: TogetherArt,
      title: "Build together",
      body: "Run a two-week trial sprint with someone who complements you. Then decide if you're cofounders.",
      status: mySprint
        ? `Sprinting on “${mySprint.title}”`
        : invite
          ? `${first(invite.ownerId)} invited you to a sprint`
          : `${open.length} ${open.length === 1 ? "builder is" : "builders are"} open to a sprint`,
      href: "/together",
      cta: "Together",
    },
  ];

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
          <p className="mb-5 text-[14px] text-muted" suppressHydrationWarning>
            {greeting(now?.getHours() ?? 12)}, {me.name.split(" ")[0]}.
            {left !== null &&
              ` ${left} ${left === 1 ? "day" : "days"} left this week.`}
          </p>
          <h1
            id="home-title"
            className="mb-4 max-w-160 text-[54px] leading-[1.02] font-medium tracking-[-0.05em] max-[760px]:text-[38px]"
          >
            Build in public,{" "}
            <span className="text-faint">one week at a time.</span>
          </h1>
          <p className="mb-7 max-w-140 text-[17px] leading-relaxed text-muted max-[760px]:text-[16px]">
            BuildWithMe is where indie builders commit to weekly goals, swap
            honest feedback on each other&apos;s products, and find someone to
            build with.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={todos[0]?.href ?? "/ship"}
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-primary px-5 text-[14.5px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
            >
              <span className="truncate">
                {todos[0] ? todos[0].title : "Plan your week"}
              </span>
              <ArrowRight size={16} className="shrink-0" />
            </Link>
            <a
              href="#how"
              className="inline-flex min-h-11 items-center rounded-xl bg-surface px-5 text-[14.5px] font-medium text-text shadow-card transition-colors hover:bg-surface-raised"
            >
              How it works
            </a>
          </div>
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

      {/* 2. How it works, with where you stand in each step. */}
      <section
        id="how"
        aria-labelledby="how-title"
        className="mb-14 scroll-mt-24 max-[760px]:mb-10"
      >
        <Heading
          id="how-title"
          title="How BuildWithMe works"
          hint="Three habits that turn solo building into building with people."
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
                <strong className="mt-5 block text-[18px] font-medium tracking-[-0.02em]">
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

      {/* 3. Up next. */}
      <section aria-labelledby="next-title" className="mb-14 max-[760px]:mb-10">
        <Heading
          id="next-title"
          title="Up next for you"
          hint={
            todos.length
              ? "The few things that move your build forward."
              : "Nothing waiting on you right now."
          }
        />
        {loading ? (
          <div className={`${card} h-40 animate-pulse`} />
        ) : todos.length ? (
          <ul className={`${card} m-0 list-none p-2`}>
            {todos.map((todo) => (
              <li key={todo.key}>
                <Link
                  href={todo.href}
                  className="group/todo flex items-center gap-4 rounded-xl px-4 py-3.5 transition-colors hover:bg-surface-raised max-[600px]:gap-3 max-[600px]:px-3"
                >
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${tint[todo.hue].tile}`}
                  >
                    {todo.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-[15px] font-medium">
                      {todo.title}
                    </strong>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">
                      {todo.body}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-active px-3 py-1.5 text-[13px] font-medium text-text transition-colors group-hover/todo:bg-primary group-hover/todo:text-primary-ink max-[600px]:hidden">
                    {todo.cta}
                    <ArrowRight size={13} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={`${card} flex items-center gap-4 p-6`}>
            <span
              className={`grid size-10 place-items-center rounded-xl ${tint.mint.tile}`}
            >
              <Check size={16} />
            </span>
            <span className="text-[15px] text-muted">
              You&apos;re all caught up. Help someone else ship: the review
              queue is always open.
            </span>
          </div>
        )}
      </section>

      {/* 4. Happening now: ships and posts. */}
      <section
        aria-labelledby="now-title"
        className="grid grid-cols-2 gap-6 max-[900px]:grid-cols-1"
      >
        <h2 id="now-title" className="sr-only">
          Happening now
        </h2>
        <div className="min-w-0">
          <Heading
            title="Just shipped"
            hint="Proof of work from this week."
            href="/ship"
            linkLabel="Ship week"
          />
          <ul className={`${card} m-0 list-none p-2`}>
            {ships.length ? (
              ships.map((goal) => (
                <li
                  key={goal.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-3"
                >
                  <span className="relative shrink-0">
                    <Avatar profile={person(goal.userId)} size={33} />
                    <span className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-mint text-canvas ring-2 ring-surface">
                      <Check size={8} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">
                      {goal.text}
                    </span>
                    <span
                      className="block text-[12.5px] text-muted"
                      suppressHydrationWarning
                    >
                      {person(goal.userId)?.name ?? "A builder"} ·{" "}
                      {relativeTime(goal.doneAt!)}
                    </span>
                  </span>
                </li>
              ))
            ) : (
              <li className="px-3 py-3 text-[14px] text-muted">
                Nothing shipped yet this week.
              </li>
            )}
          </ul>
        </div>
        <div className="min-w-0">
          <Heading
            title="From the community"
            hint="Updates, launches and cofounder calls."
            href="/feed"
            linkLabel="Open the feed"
          />
          <ul className={`${card} m-0 list-none p-2`}>
            {posts.map((post) => {
              const author = person(post.authorId);
              return (
                <li key={post.id}>
                  <Link
                    href={recordLink("posts", post.id, demo)}
                    className="flex gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-surface-raised"
                  >
                    <Avatar profile={author} size={33} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[13px]">
                        <strong className="truncate font-medium">
                          {author?.name ?? "A builder"}
                        </strong>
                        {post.kind !== "update" && (
                          <span
                            className={`shrink-0 text-[11.5px] font-medium ${tint[postKindTint[post.kind]].text}`}
                          >
                            {post.kind === "launch"
                              ? "Launched"
                              : "Cofounder call"}
                          </span>
                        )}
                        <span
                          className="ml-auto shrink-0 text-[12px] text-faint"
                          suppressHydrationWarning
                        >
                          {relativeTime(post.createdAt)}
                        </span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
                        {post.content}
                      </span>
                      <span className="mt-1.5 flex gap-4 text-[12px] text-faint">
                        <span className="inline-flex items-center gap-1">
                          <Heart size={12} /> {post.likes}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Comment size={12} /> {post.comments.length}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
