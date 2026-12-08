"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiCheckBold as Check,
  PiShuffleBold as Shuffle,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { previewShip, shipStats, weekOf } from "@/lib/ship";
import { toolBySlug } from "./registry";
import { BigStat, ProofBar, TextField, ToolShell, fieldClass } from "./kit";

/* --------------------------------------------------------------------------
 * Launch post writer: templates, not AI. Each output is sized for where it's
 * going, with a live character count.
 * ------------------------------------------------------------------------ */

type Launch = {
  name: string;
  oneLiner: string;
  audience: string;
  problem: string;
  url: string;
};

const xTemplates = [
  (l: Launch) =>
    `Today I'm launching ${l.name} 🚀\n\n${l.oneLiner}\n\nBuilt for ${l.audience} who are tired of ${l.problem}.\n\nTry it: ${l.url}`,
  (l: Launch) =>
    `${cap(l.problem)}? I built ${l.name} to fix it.\n\n${l.oneLiner}\n\nFor ${l.audience}. It's live: ${l.url}\n\nFeedback very welcome 🙏`,
  (l: Launch) =>
    `After weeks of building in public, ${l.name} is live.\n\n→ ${l.oneLiner}\n→ made for ${l.audience}\n→ no more ${l.problem}\n\n${l.url}`,
];
const linkedInTemplates = [
  (l: Launch) =>
    `I'm excited to share what I've been building: ${l.name}.\n\n${cap(l.audience)} lose hours to ${l.problem}. I kept hearing it, so I built something about it.\n\n${l.name}: ${l.oneLiner}\n\nIt's live today, and I'd love your honest feedback, especially if you're one of the ${l.audience} it's for.\n\n${l.url}`,
  (l: Launch) =>
    `Launch day. 🚀\n\nThe problem: ${l.problem}.\nWho has it: ${l.audience}.\nWhat I built: ${l.name}, ${lower(l.oneLiner)}\n\nIf you know someone who'd use it, a share means a lot.\n\n${l.url}`,
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function Output({
  label,
  text,
  limit,
}: {
  label: string;
  text: string;
  limit?: number;
}) {
  const [copied, setCopied] = useState(false);
  const over = limit !== undefined && text.length > limit;
  return (
    <div className="rounded-2xl bg-black/25 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="font-mono text-[12px] text-faint">{label}</span>
        <span className="flex items-center gap-2">
          {limit !== undefined && (
            <span
              className={`font-mono text-[11.5px] tabular-nums ${over ? "text-rose-text" : "text-faint"}`}
            >
              {text.length}/{limit}
            </span>
          )}
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              } catch {
                /* Clipboard blocked: the text is selectable below. */
              }
            }}
            className="rounded-lg px-2 py-1 text-[12px] text-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </span>
      </div>
      <p className="m-0 text-[14px] leading-relaxed whitespace-pre-wrap text-text">
        {text}
      </p>
    </div>
  );
}

export function LaunchPostTool() {
  const [l, setL] = useState<Launch>({
    name: "Shiplog",
    oneLiner: "A changelog that writes itself from your commits.",
    audience: "indie developers",
    problem: "writing release notes nobody reads",
    url: "https://shiplog.dev",
  });
  const [variant, setVariant] = useState(0);
  const set = (k: keyof Launch) => (v: string) =>
    setL((x) => ({ ...x, [k]: v }));
  const filled: Launch = {
    name: l.name || "your product",
    oneLiner: l.oneLiner || "What it does, in one line.",
    audience: l.audience || "people like you",
    problem: l.problem || "the problem",
    url: l.url || "your-link.com",
  };
  const x = xTemplates[variant % xTemplates.length](filled);
  const li = linkedInTemplates[variant % linkedInTemplates.length](filled);
  const hn = `Show HN: ${filled.name} – ${lower(filled.oneLiner).replace(/\.$/, "")}`;
  const tagline = filled.oneLiner.replace(/\.$/, "");

  return (
    <ToolShell
      tool={toolBySlug("launch-post")!}
      inputs={
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-4 max-[520px]:grid-cols-1">
            <TextField
              label="Product name"
              value={l.name}
              onChange={set("name")}
              max={40}
            />
            <TextField
              label="Link"
              value={l.url}
              onChange={set("url")}
              max={120}
            />
          </div>
          <TextField
            label="What it does, in one line"
            value={l.oneLiner}
            onChange={set("oneLiner")}
            max={120}
          />
          <TextField
            label="Who it's for"
            value={l.audience}
            onChange={set("audience")}
            placeholder="indie developers"
            max={60}
          />
          <TextField
            label="The pain it removes"
            value={l.problem}
            onChange={set("problem")}
            placeholder="writing release notes"
            max={90}
          />
        </div>
      }
      result={
        <>
          <div className="grid gap-3 p-6 max-[760px]:p-5">
            <div className="flex items-center justify-between">
              <p className="m-0 font-mono text-[12px] text-faint">
                launch copy
              </p>
              <button
                type="button"
                onClick={() => setVariant((v) => v + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface-raised hover:text-ink"
              >
                <Shuffle size={13} /> Another take
              </button>
            </div>
            <Output label="x / twitter" text={x} limit={280} />
            <Output label="show hn title" text={hn} limit={80} />
            <Output label="tagline (product hunt)" text={tagline} limit={60} />
            <Output label="linkedin" text={li} limit={3000} />
          </div>
          <ProofBar text={x} postText={x} label="Post launch to feed" />
        </>
      }
      notes={
        <p>
          Templates written from launches that worked: lead with the pain, say
          who it&rsquo;s for, one link, ask for feedback. Show HN titles stay
          under 80 characters and Product Hunt taglines under 60. Edit before
          you post; your voice beats any template.
        </p>
      }
    />
  );
}

/* --------------------------------------------------------------------------
 * Weekly update writer: built from your Ship week goals.
 * ------------------------------------------------------------------------ */

export function WeeklyUpdateTool() {
  const { data, me } = useWorkspace();
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  const [format, setFormat] = useState<"thread" | "email">("thread");
  const [extra, setExtra] = useState("");

  const { shipped, planned, missed, streak } = useMemo(() => {
    const ship = previewShip(data);
    const week = weekOf(now ?? new Date(0));
    const mine = ship.goals.filter(
      (g) => g.userId === me.id && g.week === week,
    );
    return {
      shipped: mine.filter((g) => g.status === "shipped"),
      planned: mine.filter((g) => g.status === "planned"),
      missed: mine.filter((g) => g.status === "missed"),
      streak: shipStats(ship, me.id, now ?? new Date(0)).streak,
    };
  }, [data, me.id, now]);

  const list = (
    goals: { text: string; proofUrl: string | null }[],
    mark: string,
  ) =>
    goals
      .map((g) => `${mark} ${g.text}${g.proofUrl ? ` (${g.proofUrl})` : ""}`)
      .join("\n");

  const text =
    format === "thread"
      ? [
          "This week in building in public 🧵",
          shipped.length
            ? `Shipped this week:\n${list(shipped, "✅")}`
            : "Nothing shipped yet this week. Honest update.",
          planned.length ? `Still on the board:\n${list(planned, "⏳")}` : "",
          missed.length
            ? `Didn't make it:\n${list(missed, "↪️")}\n(carrying these into next week)`
            : "",
          extra.trim(),
          streak
            ? `${streak}-week shipping streak 🔥 Logged on BuildWithMe.`
            : "",
        ]
          .filter(Boolean)
          .join("\n\n")
      : [
          `Hi all,`,
          `Here's what happened this week.`,
          shipped.length
            ? `**Shipped**\n${list(shipped, "-")}`
            : "**Shipped**\n- Nothing shipped yet this week.",
          planned.length ? `**Next up**\n${list(planned, "-")}` : "",
          missed.length ? `**Slipped**\n${list(missed, "-")}` : "",
          extra.trim() ? `**Notes**\n${extra.trim()}` : "",
          `Thanks for following along,\n${me.name.split(" ")[0]}`,
        ]
          .filter(Boolean)
          .join("\n\n");

  return (
    <ToolShell
      tool={toolBySlug("weekly-update")!}
      inputs={
        <div className="grid gap-5">
          <div>
            <p className="m-0 mb-2 text-[13px] text-muted">
              From your Ship week
            </p>
            <div className="grid grid-cols-3 gap-2 font-mono text-[13px]">
              <span className="rounded-xl bg-mint-soft px-3 py-2.5 text-mint-text">
                {shipped.length} shipped
              </span>
              <span className="rounded-xl bg-surface-raised px-3 py-2.5 text-text">
                {planned.length} open
              </span>
              <span className="rounded-xl bg-surface-raised px-3 py-2.5 text-muted">
                {missed.length} missed
              </span>
            </div>
            <Link
              href="/ship"
              className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink"
            >
              Edit goals in Ship week <ArrowRight size={12} />
            </Link>
          </div>
          <div role="radiogroup" aria-label="Format" className="flex gap-2">
            {(["thread", "email"] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={format === f}
                onClick={() => setFormat(f)}
                className="rounded-xl bg-surface-raised px-4 py-2 text-[13.5px] text-muted transition-colors hover:text-ink aria-checked:bg-primary aria-checked:text-primary-ink"
              >
                {f === "thread" ? "Build-in-public thread" : "Update email"}
              </button>
            ))}
          </div>
          <TextField
            label="Anything else? (a win, a lesson, a number)"
            value={extra}
            onChange={setExtra}
            multiline
            max={500}
            placeholder="First paying customer! Also learned onboarding emails matter more than I thought."
          />
        </div>
      }
      result={
        <>
          <div className="p-6 max-[760px]:p-5">
            <p className="m-0 mb-3 font-mono text-[12px] text-faint">
              {format === "thread" ? "thread" : "email"} · {text.length} chars
            </p>
            <p className="m-0 max-h-[480px] overflow-y-auto rounded-2xl bg-black/25 p-4 text-[14px] leading-relaxed whitespace-pre-wrap text-text">
              {now ? text : "…"}
            </p>
          </div>
          <ProofBar text={text} postText={text} label="Post this update" />
        </>
      }
      notes={
        <p>
          Built from the goals you set for this week in Ship week, with proof
          links where you added them. Missed goals stay in: honest updates build
          more trust than perfect ones.
        </p>
      }
    />
  );
}

/* --------------------------------------------------------------------------
 * Launch checklist, saved on this device.
 * ------------------------------------------------------------------------ */

const checklist: [string, string[]][] = [
  [
    "Before launch",
    [
      "Landing page says who it's for in the first line",
      "One clear call to action, above the fold",
      "Sign-up works on mobile, tested on a real phone",
      "Analytics installed and you've seen your own visit",
      "Error tracking set up",
      "A way to collect emails from people not ready to buy",
      "Social preview image set (check it in a link preview)",
      "Five people outside your circle tried it and you fixed what they hit",
    ],
  ],
  [
    "Launch day",
    [
      "Launch post written and scheduled (X, LinkedIn)",
      "Show HN / Product Hunt / relevant communities picked",
      "You're free all day to reply to every comment",
      "Told the people who asked to be told",
      "Pricing page live, even if it says free for now",
    ],
  ],
  [
    "After launch",
    [
      "Thanked everyone who shared it",
      "Wrote down the top three pieces of feedback",
      "Emailed every sign-up personally",
      "Shipped one fix from launch feedback within a week",
      "Posted the launch numbers, good or bad",
      "Set next week's goals",
      "Asked five happy users for a testimonial",
    ],
  ],
];
const allItems = checklist.flatMap(([, items]) => items);
const CHECK_KEY = "buildwithme:launch-checklist";

export function LaunchChecklistTool() {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECK_KEY) ?? "[]");
      if (Array.isArray(saved))
        setDone(new Set(saved.filter((s) => allItems.includes(s))));
    } catch {
      // Unreadable saved state: start fresh.
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CHECK_KEY, JSON.stringify([...done]));
    } catch {
      // Storage unavailable: progress lasts for this visit only.
    }
  }, [done, ready]);

  const pct = Math.round((done.size / allItems.length) * 100);
  const summary = `Launch checklist: ${done.size}/${allItems.length} done (${pct}%).`;

  return (
    <ToolShell
      tool={toolBySlug("launch-checklist")!}
      inputs={
        <div className="grid gap-6">
          {checklist.map(([group, items]) => (
            <fieldset key={group} className="m-0 border-0 p-0">
              <legend className="mb-2 flex w-full justify-between text-[14px] font-medium text-ink">
                {group}
                <span className="font-mono text-[12px] font-normal text-faint">
                  {items.filter((i) => done.has(i)).length}/{items.length}
                </span>
              </legend>
              <div className="grid gap-1">
                {items.map((item) => {
                  const on = done.has(item);
                  return (
                    <label
                      key={item}
                      className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-raised"
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() =>
                          setDone((d) => {
                            const next = new Set(d);
                            if (next.has(item)) next.delete(item);
                            else next.add(item);
                            return next;
                          })
                        }
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/50 ${on ? "bg-gold text-black" : "bg-surface-active"}`}
                      >
                        {on && <Check size={12} />}
                      </span>
                      <span
                        className={`text-[14px] leading-snug ${on ? "text-muted line-through decoration-faint/50" : "text-text"}`}
                      >
                        {item}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      }
      result={
        <>
          <div className="p-6 max-[760px]:p-5">
            <BigStat
              label="launch readiness"
              value={`${pct}%`}
              tone={pct === 100 ? "text-mint-text" : "text-gold-text"}
              sub={
                pct === 100
                  ? "Everything's ticked. Go launch."
                  : `${allItems.length - done.size} to go.`
              }
            />
            <div className="mt-6 grid grid-cols-10 gap-1" aria-hidden="true">
              {allItems.map((item) => (
                <span
                  key={item}
                  className={`h-6 rounded-md transition-colors ${done.has(item) ? "bg-gold" : "bg-white/8"}`}
                />
              ))}
            </div>
            <div className="mt-5">
              <label className="sr-only" htmlFor="checklist-share">
                Summary
              </label>
              <input
                id="checklist-share"
                readOnly
                value={summary}
                className={`${fieldClass} font-mono text-[13px]`}
              />
            </div>
          </div>
          <ProofBar
            text={summary}
            postText={`${summary} Launching soon. 🚀`}
            label="Post progress"
          />
        </>
      }
    />
  );
}
