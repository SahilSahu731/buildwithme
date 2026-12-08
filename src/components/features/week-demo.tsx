"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PiCheckBold as Check,
  PiCoinsDuotone as Coins,
  PiFlameFill as Flame,
  PiLinkSimple as LinkIcon,
  PiPauseFill as Pause,
  PiPlayFill as Play,
} from "react-icons/pi";
import { Avatar } from "@/components/ui/avatar";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { demoProfiles } from "@/lib/demo-data";
import { tint, type Tint } from "@/lib/tints";

const DWELL = 6000;
const [you, maya, arjun] = [
  demoProfiles[0],
  demoProfiles.find((p) => p.id === "maya") ?? demoProfiles[1],
  demoProfiles.find((p) => p.id === "arjun") ?? demoProfiles[2],
];
const goals = [
  "Ship the pricing page",
  "Get 3 people to try onboarding",
  "Fix the empty dashboard",
];

/** The little stagger every scene uses. */
const enter = (i: number, base = 0.15) => ({
  animation: `story-in 0.6s var(--ease-out-expo) ${base + i * 0.12}s both`,
});

function Window({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] bg-canvas shadow-float">
      <div className="flex items-center gap-2 px-4 pt-3.5 pb-2 text-[11.5px] text-faint">
        <span className="flex gap-1">
          <span className="size-1.5 rounded-full bg-brand" />
          <span className="size-1.5 rounded-full bg-ink/20" />
          <span className="size-1.5 rounded-full bg-ink/20" />
        </span>
        buildwithme <span className="text-ink/20">/</span>
        <span className="text-muted">{label}</span>
      </div>
      <div className="min-h-0 flex-1 px-4 pb-4">{children}</div>
    </div>
  );
}

function Monday() {
  return (
    <Window label="ship week">
      <div className="flex items-center justify-between pt-2" style={enter(0)}>
        <span className="text-[15px] font-medium">This week&rsquo;s goals</span>
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11.5px] text-muted">
          Mon · 7 days left
        </span>
      </div>
      <ul className="m-0 mt-4 grid list-none gap-2 p-0">
        {goals.map((goal, i) => (
          <li
            key={goal}
            style={enter(i, 0.35)}
            className="flex items-center gap-3 rounded-xl bg-surface px-3.5 py-3 text-[13.5px]"
          >
            <span className="size-4.5 shrink-0 rounded-full border-2 border-dashed border-mint-line" />
            {goal}
          </li>
        ))}
      </ul>
      <div
        className="mt-4 flex items-center justify-between"
        style={enter(4, 0.35)}
      >
        <span className="text-[12px] text-muted">
          Builders you follow can see this.
        </span>
        <span className="rounded-full bg-mint px-3.5 py-1.5 text-[12.5px] font-medium text-canvas animate-[block-pop_0.6s_var(--ease-out-expo)_1.2s_both]">
          Committed
        </span>
      </div>
    </Window>
  );
}

function Wednesday() {
  return (
    <Window label="feedback swap">
      <div className="mt-2 rounded-2xl bg-surface p-4" style={enter(0, 0.1)}>
        <div className="flex items-center gap-3">
          <Avatar profile={maya} size={33} />
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium">
              {maya.name.split(" ")[0]} reviewed your product
            </span>
            <span className="block text-[12px] text-muted">
              15 minutes inside it · just now
            </span>
          </span>
        </div>
        <ul className="m-0 mt-3.5 grid list-none gap-2 p-0 text-[12.5px]">
          {(
            [
              [
                "Got stuck",
                "Couldn't find pricing from the dashboard.",
                "rose",
              ],
              ["Loved", "Onboarding took under a minute.", "mint"],
              ["Fix next", "Empty states explain nothing yet.", "gold"],
            ] as const
          ).map(([label, text, hue], i) => (
            <li
              key={label}
              style={enter(i, 0.45)}
              className="flex gap-2.5 rounded-lg bg-canvas/70 px-3 py-2"
            >
              <span className={`w-16 shrink-0 font-medium ${tint[hue].text}`}>
                {label}
              </span>
              <span className="text-text">{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1.5 text-[12.5px] font-medium text-gold-text animate-[block-pop_0.6s_var(--ease-out-expo)_1.3s_both]">
          <Coins size={14} /> 2 of 3 reviews in
        </span>
      </div>
    </Window>
  );
}

function Friday() {
  return (
    <Window label="together">
      <div className="relative mt-4 flex items-center justify-center gap-0 py-4">
        <span className="z-1 animate-[meet-left_0.9s_var(--ease-out-expo)_0.15s_both] rounded-full shadow-[0_0_0_4px_var(--color-canvas)]">
          <Avatar profile={you} size={62} />
        </span>
        <span className="h-0.5 w-20 origin-center animate-[grow_0.8s_var(--ease-out-expo)_0.7s_both] bg-[repeating-linear-gradient(90deg,var(--color-iris)_0_6px,transparent_6px_11px)]" />
        <span className="z-1 animate-[meet-right_0.9s_var(--ease-out-expo)_0.15s_both] rounded-full shadow-[0_0_0_4px_var(--color-canvas)]">
          <Avatar profile={arjun} size={62} />
        </span>
      </div>
      <div className="rounded-2xl bg-surface p-4" style={enter(0, 0.9)}>
        <span className="text-[11.5px] font-medium tracking-wide text-iris-text uppercase">
          Trial sprint
        </span>
        <span className="mt-1 block text-[15px] font-medium">
          Ship a waitlist page together
        </span>
        <span className="mt-3 flex items-center gap-2.5">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-active">
            <span className="block h-full w-[7%] rounded-full bg-iris" />
          </span>
          <span className="text-[12px] text-muted">Day 1 of 14</span>
        </span>
      </div>
    </Window>
  );
}

function Sunday() {
  return (
    <Window label="ship week">
      <ul className="m-0 mt-2 grid list-none gap-2 p-0">
        {goals.map((goal, i) => (
          <li
            key={goal}
            className="flex items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 text-[13.5px]"
          >
            <span
              style={{
                animation: `block-pop 0.5s var(--ease-out-expo) ${0.3 + i * 0.25}s both`,
              }}
              className="grid size-4.5 shrink-0 place-items-center rounded-full bg-mint text-canvas"
            >
              <Check size={10} />
            </span>
            <span className="min-w-0 flex-1 truncate">{goal}</span>
            <span
              style={enter(i, 0.45)}
              className="inline-flex items-center gap-1 text-[11.5px] text-mint-text"
            >
              <LinkIcon size={12} /> proof
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="flex flex-1 gap-1">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              style={
                i === 11
                  ? {
                      animation:
                        "block-pop 0.6s var(--ease-out-expo) 1.3s both",
                    }
                  : undefined
              }
              className={`h-6 flex-1 rounded-[5px] ${i === 11 ? "bg-mint" : i > 5 ? "bg-mint/55" : i > 2 ? "bg-mint/25" : "bg-surface-active"}`}
            />
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1.5 text-[13px] font-medium text-gold-text">
          <Flame size={14} />
          <span className="relative inline-block h-[1.2em] w-[1.1ch] overflow-hidden tabular-nums">
            <span className="absolute inset-0 animate-[streak-out_0.5s_var(--ease-out-expo)_1.5s_both]">
              5
            </span>
            <span className="absolute inset-0 animate-[streak-in_0.5s_var(--ease-out-expo)_1.5s_both]">
              6
            </span>
          </span>
          weeks
        </span>
      </div>
    </Window>
  );
}

const days: {
  day: string;
  title: string;
  body: string;
  hue: Tint;
  Scene: () => ReactNode;
}[] = [
  {
    day: "Mon",
    title: "Say it.",
    body: "Pick three small goals for the week. Out loud, where other builders can see.",
    hue: "mint",
    Scene: Monday,
  },
  {
    day: "Wed",
    title: "Get honest eyes.",
    body: "Real builders spend fifteen minutes in your product and tell you exactly where they got stuck.",
    hue: "gold",
    Scene: Wednesday,
  },
  {
    day: "Fri",
    title: "Find your person.",
    body: "Like how someone works? Start a trial sprint before anyone says “cofounder”.",
    hue: "iris",
    Scene: Friday,
  },
  {
    day: "Sun",
    title: "Prove it.",
    body: "Mark goals shipped with a link as proof. Your streak grows, and your profile does the talking.",
    hue: "rose",
    Scene: Sunday,
  },
];

/**
 * A week on BuildWithMe, played out: four scenes that advance on their own,
 * pause while you point at them, and can be picked by hand.
 */
export function WeekDemo() {
  const [step, setStep] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const paused = hover || stopped;
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      setStopped(true);
  }, []);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(
      () => setStep((s) => (s + 1) % days.length),
      DWELL,
    );
    return () => clearTimeout(timer);
  }, [step, paused]);
  const { Scene } = days[step];
  return (
    <div
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 rounded-[28px] bg-surface p-6 shadow-card max-[900px]:grid-cols-1 max-[600px]:p-4"
    >
      <div
        ref={list}
        role="tablist"
        aria-label="A week on BuildWithMe"
        className="relative flex flex-col gap-1"
      >
        <SlidingIndicator
          container={list}
          selector='[aria-selected="true"]'
          className="rounded-2xl bg-surface-raised"
        />
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            role="tab"
            aria-selected={step === i}
            aria-controls="week-demo-scene"
            onClick={() => setStep(i)}
            className="group/day relative z-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-2xl bg-transparent p-4 text-left"
          >
            <span
              className={`grid size-11 place-items-center rounded-xl text-[12.5px] font-semibold transition-transform duration-500 ease-(--ease-out-expo) group-hover/day:-rotate-6 ${step === i ? tint[d.hue].tile : "bg-surface-raised text-muted"}`}
            >
              {d.day}
            </span>
            <span className="min-w-0">
              <span
                className={`block text-[17px] font-medium tracking-[-0.02em] ${step === i ? "text-ink" : "text-muted"}`}
              >
                {d.title}
              </span>
              <span
                className={`grid transition-[grid-template-rows] duration-500 ease-(--ease-out-expo) ${step === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <span className="overflow-hidden">
                  <span className="block pt-1 text-[13.5px] leading-relaxed text-muted">
                    {d.body}
                  </span>
                </span>
              </span>
              {step === i && (
                <span className="mt-3 block h-0.5 overflow-hidden rounded-full bg-surface-active">
                  <span
                    key={`${step}-${stopped}`}
                    style={{
                      animation: `grow ${DWELL}ms linear both`,
                      animationPlayState: paused ? "paused" : "running",
                    }}
                    className={`block h-full origin-left rounded-full ${tint[d.hue].solid} ${stopped ? "opacity-0" : ""}`}
                  />
                </span>
              )}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setStopped((s) => !s)}
          className="relative z-1 mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-transparent px-4 py-2 text-[12.5px] text-muted hover:text-ink"
        >
          {stopped ? <Play size={12} /> : <Pause size={12} />}
          {stopped ? "Play the week" : "Pause"}
        </button>
      </div>
      <div
        id="week-demo-scene"
        role="tabpanel"
        aria-label={`${days[step].day}: ${days[step].title}`}
        className="relative min-h-80 rounded-[22px] bg-canvas/60 p-5 max-[600px]:p-2"
      >
        <div key={step} className="h-full">
          <Scene />
        </div>
      </div>
    </div>
  );
}
