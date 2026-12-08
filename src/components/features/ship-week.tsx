"use client";

import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  PiArrowCounterClockwise as Undo,
  PiCheckBold as Check,
  PiHandsClappingDuotone as ClapFill,
  PiLinkSimple as LinkIcon,
  PiPlusBold as Plus,
  PiTrash as Trash,
  PiX as X,
  PiLightning as Bolt,
  PiFlameFill as Flame,
  PiRocketLaunchDuotone as Rocket,
} from "react-icons/pi";
import { tint, type Tint } from "@/lib/tints";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { ProfilePreview } from "@/components/ui/profile-preview";
import {
  GOALS_PER_WEEK,
  addDays,
  cheersFor,
  previewShip,
  shipStats,
  weekOf,
  weekProgress,
  weeklyBoard,
  type ShipGoal,
} from "@/lib/ship";
import { safeUrl } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { Burst, ShipCard, ShipGraph, StreakBadge, fieldClass } from "./ship-ui";
import { primaryButton } from "./community-controls";
import { PageHeader } from "@/components/ui/page";

const dateLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

export function ShipWeek() {
  const { data, me } = useWorkspace();
  const state = previewShip(data);
  const week = weekOf();
  const stats = shipStats(state, me.id);
  const [profile, setProfile] = useState<Profile>();
  const mine = state.goals
    .filter((g) => g.userId === me.id && g.week === week)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // Time-of-week values differ between server render and hydration, so they
  // are computed in the browser only.
  const [now, setNow] = useState<Date>();
  useEffect(() => setNow(new Date()), []);
  const progress = now ? weekProgress(now) : 0;
  const daysLeft = Math.max(1, Math.ceil(7 - progress * 7));
  const person = (id: string) => data.profiles.find((p) => p.id === id);
  const board = weeklyBoard(state).slice(0, 6);
  const fresh = state.goals
    .filter((g) => g.status === "shipped" && g.week === week)
    .sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""))
    .slice(0, 12);

  return (
    <div className="mx-auto max-w-280">
      <PageHeader
        eyebrow={
          <>
            Week of {dateLabel(week)}
            {now && ` · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`}
          </>
        }
        title="Say it Monday."
        faint="Prove it Sunday."
        description="Every week you ship keeps your streak alive, and your track record does the talking."
      />
      <div
        className="-mt-4 mb-10 h-1 overflow-hidden rounded-full bg-surface-active"
        role="progressbar"
        aria-label="How much of this week has passed"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-mint transition-[width] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <section
        aria-label="Your shipping"
        className="stagger mb-8 grid grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)] gap-3 max-[1100px]:grid-cols-3 max-[600px]:gap-2"
      >
        <Stat
          label="Week streak"
          value={stats.streak}
          hint={stats.streak ? "Keep it going" : "Ship one goal to start"}
          hue="gold"
          icon={<Flame size={14} />}
        />
        <Stat
          label="Shipped this week"
          value={`${stats.thisWeekShipped}/${stats.thisWeekTotal || 0}`}
          hint={
            stats.thisWeekTotal
              ? `${stats.thisWeekTotal - stats.thisWeekShipped} to go`
              : "Nothing committed yet"
          }
          hue="mint"
          icon={<Check size={13} />}
        />
        <Stat
          label="Shipped all time"
          value={stats.shippedTotal}
          hint="Across the last 12 weeks"
          hue="azure"
          icon={<Rocket size={14} />}
        />
        <div className="spotlight rounded-2xl bg-surface p-5 shadow-card max-[1100px]:col-span-3 max-[600px]:p-4">
          <p className="mb-3 text-[12.5px] font-medium text-muted">
            Your ship graph
          </p>
          <ShipGraph userId={me.id} />
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 max-[1100px]:grid-cols-1">
        <section
          aria-labelledby="commitments"
          className="spotlight rounded-2xl bg-surface p-6 shadow-card max-[760px]:p-4.5"
        >
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2
                id="commitments"
                className="m-0 text-[20px] font-medium tracking-[-0.02em]"
              >
                This week's commitments
              </h2>
              <p className="m-0 mt-1 text-[13.5px] text-muted">
                Small, specific, shippable. Up to {GOALS_PER_WEEK} a week.
              </p>
            </div>
            <span className="text-[12.5px] tabular-nums text-faint">
              {mine.length}/{GOALS_PER_WEEK}
            </span>
          </div>
          {mine.length ? (
            <ul className="stagger m-0 grid list-none gap-2 p-0">
              {mine.map((goal) => (
                <GoalItem key={goal.id} goal={goal} />
              ))}
            </ul>
          ) : (
            <div className="rounded-xl px-6 py-10 text-center bg-surface-raised">
              <p className="m-0 text-[16px] font-medium text-ink">
                What will you ship by Sunday?
              </p>
              <p className="m-0 mt-1 text-[13.5px] text-muted">
                One goal is enough to start a streak.
              </p>
            </div>
          )}
          <AddGoal disabled={mine.length >= GOALS_PER_WEEK} />
          <PastWeek userId={me.id} week={addDays(week, -7)} />
        </section>

        <aside className="grid gap-4">
          <section
            aria-labelledby="board"
            className="spotlight rounded-2xl bg-surface p-5 shadow-card"
          >
            <h2 id="board" className="m-0 text-[15px] font-medium">
              Shipping this week
            </h2>
            <p className="m-0 mb-3 mt-0.5 text-[12.5px] text-faint">
              Builders ranked by goals shipped.
            </p>
            {board.length ? (
              <ol className="m-0 grid list-none gap-0.5 p-0">
                {board.map((row, i) => {
                  const p = person(row.userId);
                  if (!p) return null;
                  return (
                    <li key={row.userId}>
                      <button
                        type="button"
                        onClick={() => setProfile(p)}
                        className="flex w-full items-center gap-3 rounded-lg bg-transparent px-2 py-2 text-left hover:bg-surface-hover"
                      >
                        <span className="w-4 text-center text-[12px] tabular-nums text-faint">
                          {i + 1}
                        </span>
                        <Avatar profile={p} size={30} />
                        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">
                          {p.id === me.id ? "You" : p.name}
                        </span>
                        <span className="text-[12px] tabular-nums text-muted">
                          {row.shipped} shipped
                        </span>
                        <StreakBadge count={row.streak} size="sm" />
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="m-0 py-3 text-[13px] text-muted">
                Nobody has shipped yet this week. Be the first.
              </p>
            )}
          </section>
          <Link
            href="/together"
            style={{ "--spot": tint.iris.spot } as React.CSSProperties}
            className="spotlight lift group/sprint block rounded-2xl bg-linear-to-br from-iris-soft to-surface p-5 shadow-card"
          >
            <span
              className={`mb-3 grid size-9 place-items-center rounded-xl ${tint.iris.tile}`}
            >
              <Bolt size={18} />
            </span>
            <strong className="block text-[15px] font-medium">
              Ship with someone
            </strong>
            <span className="mt-1 block text-[13px] leading-relaxed text-muted">
              Start a two-week trial sprint with a builder who complements you.
              The best way to find a cofounder is to ship with one.
            </span>
          </Link>
        </aside>
      </div>

      <section aria-labelledby="fresh" className="mt-10">
        <h2
          id="fresh"
          className="mb-1 text-[20px] font-medium tracking-[-0.02em]"
        >
          Fresh ships
        </h2>
        <p className="mb-4 text-[13.5px] text-muted">
          What builders shipped this week. Cheer the ones you'd use.
        </p>
        {fresh.length ? (
          <ul className="stagger m-0 grid list-none grid-cols-2 gap-3 p-0 max-[900px]:grid-cols-1">
            {fresh.map((goal) => (
              <li key={goal.id} className="min-w-0">
                <ShipCard goal={goal} onProfile={setProfile} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">
            Nothing shipped yet this week.
          </p>
        )}
      </section>
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  hue,
  icon,
}: {
  label: string;
  value: number | string;
  hint: string;
  hue: Tint;
  icon: React.ReactNode;
}) {
  return (
    <div
      style={{ "--spot": tint[hue].spot } as React.CSSProperties}
      className="spotlight relative overflow-hidden rounded-2xl bg-surface p-5 shadow-card max-[600px]:p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-[12.5px] font-medium text-muted max-[600px]:text-[11px]">
          {label}
        </p>
        <span
          aria-hidden="true"
          className={`grid size-7 place-items-center rounded-lg max-[600px]:hidden ${tint[hue].tile}`}
        >
          {icon}
        </span>
      </div>
      <p
        className={`m-0 mt-2 text-[40px] leading-none font-medium tracking-[-0.05em] tabular-nums max-[600px]:text-[28px] ${tint[hue].text}`}
      >
        {value}
      </p>
      <p className="m-0 mt-2 text-[12px] text-faint max-[600px]:hidden">
        {hint}
      </p>
    </div>
  );
}

function GoalItem({ goal }: { goal: ShipGoal }) {
  const { data, ship } = useWorkspace();
  const [shipping, setShipping] = useState(false);
  const [proof, setProof] = useState("");
  const [burst, setBurst] = useState(0);
  const project = goal.projectId
    ? data.projects.find((p) => p.id === goal.projectId)
    : undefined;
  const sprint = goal.sprintId
    ? previewShip(data).sprints.find((s) => s.id === goal.sprintId)
    : undefined;
  const cheers = cheersFor(previewShip(data), goal.id).length;
  const done = goal.status === "shipped";
  const missed = goal.status === "missed";
  return (
    <li
      className={`relative rounded-xl px-4 py-3.5 transition-colors ${
        done
          ? "border-mint-line/50 bg-mint-soft/40"
          : missed
            ? "border-border bg-transparent"
            : "border-border-strong bg-surface-raised"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          aria-label={done ? "Shipped" : "Mark as shipped"}
          disabled={done || missed}
          onClick={() => setShipping(true)}
          className={`relative mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${
            done
              ? "border-mint bg-mint text-canvas"
              : missed
                ? "border-border-strong text-faint"
                : "border-faint bg-transparent hover:border-mint hover:bg-mint-soft"
          } disabled:opacity-100`}
        >
          {done && (
            <Check
              size={12}
              className="animate-[rise_380ms_cubic-bezier(0.34,1.56,0.64,1)_both] motion-reduce:animate-none"
            />
          )}
          {missed && <X size={12} />}
          {burst > 0 && <Burst key={burst} />}
        </button>
        <div className="min-w-0 flex-1">
          <p
            className={`m-0 text-[15px] leading-snug ${done ? "text-muted line-through decoration-faint/60" : missed ? "text-faint" : "text-ink"}`}
          >
            {goal.text}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-faint">
            {project && (
              <span className="rounded-full px-2 py-0.5 bg-surface-raised">
                {project.name}
              </span>
            )}
            {sprint && (
              <span className="inline-flex items-center gap-1 rounded-full bg-iris-soft px-2 py-0.5 text-iris-text">
                <Bolt size={11} /> {sprint.title}
              </span>
            )}
            {done && safeUrl(goal.proofUrl ?? "") && (
              <a
                href={safeUrl(goal.proofUrl ?? "")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-mint-text hover:brightness-125"
              >
                <LinkIcon size={12} /> Proof
              </a>
            )}
            {done && cheers > 0 && (
              <span className="inline-flex items-center gap-1 text-rose-text">
                <ClapFill size={12} /> {cheers}
              </span>
            )}
            {missed && (
              <span>Missed. It happens. Carry it into next week.</span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {goal.status === "planned" ? (
            <>
              <button
                type="button"
                onClick={() =>
                  void ship({
                    type: "setGoal",
                    goalId: goal.id,
                    status: "missed",
                  })
                }
                className="rounded-lg bg-transparent px-2 py-1 text-[12px] text-faint hover:bg-surface-hover hover:text-ink"
              >
                Missed
              </button>
              <button
                type="button"
                aria-label="Remove goal"
                onClick={() =>
                  void ship({ type: "deleteGoal", goalId: goal.id })
                }
                className="grid size-7 place-items-center rounded-lg bg-transparent text-faint hover:bg-surface-hover hover:text-danger-text"
              >
                <Trash size={14} />
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-label="Move back to planned"
              title="Undo"
              onClick={() =>
                void ship({
                  type: "setGoal",
                  goalId: goal.id,
                  status: "planned",
                })
              }
              className="grid size-7 place-items-center rounded-lg bg-transparent text-faint hover:bg-surface-hover hover:text-ink"
            >
              <Undo size={14} />
            </button>
          )}
        </div>
      </div>
      {shipping && (
        <form
          className="mt-3 flex items-center gap-2 animate-[content-reveal_0.35s_var(--ease-out-expo)_both] pl-9.5 max-[600px]:flex-wrap max-[600px]:pl-0"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await ship({
              type: "setGoal",
              goalId: goal.id,
              status: "shipped",
              proofUrl: proof.trim(),
            });
            if (ok) {
              setShipping(false);
              setProof("");
              setBurst((n) => n + 1);
            }
          }}
        >
          <input
            autoFocus
            type="url"
            inputMode="url"
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            placeholder="Link to proof (optional): demo, commit, tweet…"
            aria-label="Proof link"
            className={`${fieldClass} py-2 text-[14px]`}
          />
          <button className={`${primaryButton} min-h-9.5 whitespace-nowrap`}>
            <Check size={14} /> Shipped
          </button>
          <button
            type="button"
            onClick={() => setShipping(false)}
            className="rounded-lg bg-transparent px-2.5 py-2 text-[13px] text-muted hover:text-ink"
          >
            Cancel
          </button>
        </form>
      )}
    </li>
  );
}

function AddGoal({ disabled }: { disabled: boolean }) {
  const { data, me, ship } = useWorkspace();
  const [text, setText] = useState("");
  const [projectId, setProjectId] = useState("");
  const [sprintId, setSprintId] = useState("");
  const [busy, setBusy] = useState(false);
  const projects = data.projects.filter(
    (p) =>
      p.ownerId === me.id ||
      data.teamProjectIds?.includes(p.id) ||
      data.recruiting?.members.some(
        (m) => m.projectId === p.id && m.userId === me.id,
      ),
  );
  const sprints = previewShip(data).sprints.filter(
    (s) =>
      s.status === "active" && (s.ownerId === me.id || s.partnerId === me.id),
  );
  if (disabled)
    return (
      <p className="m-0 mt-4 text-center text-[13px] text-faint">
        That's a full week. Ship something before adding more.
      </p>
    );
  return (
    <form
      className="mt-4 flex items-center gap-2 max-[760px]:flex-wrap"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        const ok = await ship({
          type: "addGoal",
          text,
          projectId: projectId || undefined,
          sprintId: sprintId || undefined,
        });
        setBusy(false);
        if (ok) setText("");
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="I will ship…"
        aria-label="New goal for this week"
        minLength={3}
        maxLength={140}
        className={`${fieldClass} flex-1 max-[760px]:basis-full`}
      />
      {projects.length > 0 && (
        <Select
          look="soft"
          className="min-h-11 max-w-44"
          aria-label="Project"
          value={projectId}
          onChange={setProjectId}
          options={[
            { value: "", label: "No project" },
            ...projects.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      )}
      {sprints.length > 0 && (
        <Select
          look="soft"
          className="min-h-11 max-w-44"
          aria-label="Sprint"
          value={sprintId}
          onChange={setSprintId}
          options={[
            { value: "", label: "Solo" },
            ...sprints.map((s) => ({ value: s.id, label: s.title })),
          ]}
        />
      )}
      <button
        className={`${primaryButton} min-h-11 rounded-xl`}
        disabled={busy || text.trim().length < 3}
      >
        <Plus size={14} /> Commit
      </button>
    </form>
  );
}

function PastWeek({ userId, week }: { userId: string; week: string }) {
  const { data } = useWorkspace();
  const goals = previewShip(data).goals.filter(
    (g) => g.userId === userId && g.week === week,
  );
  if (!goals.length) return null;
  const shipped = goals.filter((g) => g.status === "shipped").length;
  return (
    <details className="group/past mt-6 border-t border-border pt-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] text-muted hover:text-ink">
        <span>
          Last week: shipped {shipped} of {goals.length}
        </span>
        <span className="text-faint transition-transform group-open/past:rotate-45">
          <Plus size={13} />
        </span>
      </summary>
      <ul className="m-0 mt-3 grid list-none gap-1.5 p-0">
        {goals.map((g) => (
          <li key={g.id} className="flex items-center gap-2.5 text-[13.5px]">
            <span
              className={`grid size-4 place-items-center rounded-full ${g.status === "shipped" ? "bg-ink/80 text-canvas" : "border border-border-strong text-faint"}`}
            >
              {g.status === "shipped" ? <Check size={9} /> : <X size={9} />}
            </span>
            <span
              className={g.status === "shipped" ? "text-text" : "text-faint"}
            >
              {g.text}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
