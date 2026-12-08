"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiCheckBold as Check,
  PiEyeFill as Eye,
  PiFlameFill as Flame,
  PiHandsClapping as Clap,
  PiHandsClappingFill as ClapFill,
  PiLightning as Bolt,
  PiLinkSimple as LinkIcon,
} from "react-icons/pi";
import { recordLink } from "@/lib/public-links";
import { relativeTime, safeUrl } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Modal } from "@/components/ui/modal";
import {
  primaryButton,
  quietButton,
} from "@/components/features/community-controls";
import {
  SPRINT_DAYS,
  cheersFor,
  previewShip,
  shipGraph,
  shipStats,
  sprintMembers,
  streak,
  weeklyBoard,
} from "@/lib/ship";
import type { ShipGoal } from "@/lib/ship";
import type { Profile } from "@/lib/types";
import { PiLightningDuotone } from "react-icons/pi";

export const fieldClass =
  "w-full min-w-0 rounded-xl bg-surface-raised px-3.5 py-2.5 text-[15px] text-ink placeholder:text-faint transition-colors";

/** A streak, in flame and number. Quiet at zero. */
export function StreakBadge({
  count,
  size = "md",
}: {
  count: number;
  size?: "sm" | "md";
}) {
  return (
    <span
      title={`${count}-week shipping streak`}
      className={`inline-flex items-center gap-1 rounded-full tabular-nums ${
        count
          ? "border-gold-line bg-gold-soft text-gold-text"
          : "border-border-strong text-faint"
      } ${size === "sm" ? "px-2 py-0.5 text-[11.5px]" : "px-2.5 py-1 text-[12.5px] font-medium"}`}
    >
      <Flame size={size === "sm" ? 12 : 14} />
      {count}
      <span className="sr-only"> week streak</span>
    </span>
  );
}

/**
 * Twelve weeks of shipping as a row of tiles: empty, then deeper mint the
 * more was shipped. The current week is outlined.
 */
export function ShipGraph({
  userId,
  weeks = 12,
  label = true,
}: {
  userId: string;
  weeks?: number;
  label?: boolean;
}) {
  const { data } = useWorkspace();
  const graph = shipGraph(previewShip(data), userId, weeks);
  const shipped = graph.reduce((sum, w) => sum + w.shipped, 0);
  return (
    <figure className="m-0">
      <div
        className="flex gap-1.5"
        role="img"
        aria-label={`${shipped} goals shipped in the last ${weeks} weeks`}
      >
        {graph.map((week, i) => (
          <span
            key={week.week}
            title={`Week of ${new Date(`${week.week}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}: ${week.shipped} shipped${week.total ? ` of ${week.total}` : ""}`}
            style={{ animationDelay: `${i * 35}ms` }}
            className={`block h-7 flex-1 animate-[rise_500ms_cubic-bezier(0.16,1,0.3,1)_both] rounded-md motion-reduce:animate-none ${
              week.shipped >= 3
                ? "bg-mint"
                : week.shipped === 2
                  ? "bg-mint/65"
                  : week.shipped === 1
                    ? "bg-mint/35"
                    : week.total
                      ? "border border-dashed border-border-strong"
                      : "bg-surface-active/60"
            } ${i === graph.length - 1 ? "ring-2 ring-mint-text/70 ring-offset-2 ring-offset-surface" : ""}`}
          />
        ))}
      </div>
      {label && (
        <figcaption className="mt-2 flex justify-between text-[11.5px] text-faint">
          <span>{weeks} weeks ago</span>
          <span>This week</span>
        </figcaption>
      )}
    </figure>
  );
}

/** Invite a builder to a two-week trial sprint, or show where it stands. */
export function SprintInviteButton({
  partner,
  onDone,
  className = quietButton,
}: {
  partner: Profile;
  onDone?: () => void;
  className?: string;
}) {
  const { data, me, ship } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [pitch, setPitch] = useState("");
  const [busy, setBusy] = useState(false);
  if (partner.id === me.id) return null;
  const existing = previewShip(data).sprints.find(
    (s) =>
      (s.status === "invited" || s.status === "active") &&
      sprintMembers(s).includes(me.id) &&
      sprintMembers(s).includes(partner.id),
  );
  if (existing)
    return (
      <Link href="/together" onClick={onDone} className={className}>
        <Bolt size={16} />
        {existing.status === "active"
          ? "Sprinting together"
          : "Sprint invite open"}
      </Link>
    );
  const first = partner.name.split(" ")[0];
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Bolt size={16} />
        Invite to a sprint
      </button>
      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={`Sprint with ${first}`}
        icon={<PiLightningDuotone size={20} />}
        tone="iris"
        description={`A ${SPRINT_DAYS}-day trial: you each commit to goals, ship them side by side, then decide whether to keep building together.`}
      >
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await ship({
              type: "inviteSprint",
              partnerId: partner.id,
              title,
              pitch,
            });
            setBusy(false);
            if (ok) {
              setOpen(false);
              setTitle("");
              setPitch("");
              onDone?.();
            }
          }}
        >
          <label className="grid gap-1.5 text-[13px] font-medium text-text">
            What you'll build
            <input
              className={fieldClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A weekly digest for Buildboard"
              minLength={3}
              maxLength={80}
              required
            />
          </label>
          <label className="grid gap-1.5 text-[13px] font-medium text-text">
            Why {first}?
            <textarea
              className={`${fieldClass} min-h-28 resize-y leading-relaxed`}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder={`What you bring, what you'd love ${first} to bring, and what "done" looks like in two weeks.`}
              minLength={10}
              maxLength={600}
              required
            />
          </label>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[12px] text-faint">
              {first} can accept or decline. Accepting opens a shared thread.
            </span>
            <button className={primaryButton} disabled={busy}>
              {busy ? "Sending…" : "Send invite"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function useStreak(userId: string) {
  const { data } = useWorkspace();
  return streak(previewShip(data), userId);
}

/** The feed's nudge: your week at a glance, who's shipping, and any invite. */
export function ShipStrip() {
  const { data, me } = useWorkspace();
  const state = previewShip(data);
  const stats = shipStats(state, me.id);
  const shippers = weeklyBoard(state).filter((r) => r.userId !== me.id);
  const people = shippers
    .map((r) => data.profiles.find((p) => p.id === r.userId))
    .filter((p): p is Profile => !!p);
  const invite = state.sprints.find(
    (s) => s.status === "invited" && s.partnerId === me.id,
  );
  const inviter = invite && data.profiles.find((p) => p.id === invite.ownerId);
  const ratio = stats.thisWeekTotal
    ? stats.thisWeekShipped / stats.thisWeekTotal
    : 0;
  return (
    <div className="mt-4 grid gap-2">
      {invite && inviter && (
        <Link
          href="/together"
          className="spotlight lift group/invite flex items-center gap-3 rounded-2xl bg-iris-soft/70 px-4 py-3 shadow-card"
        >
          <Avatar profile={inviter} size={30} />
          <span className="min-w-0 flex-1 text-[13.5px] text-text">
            <strong className="font-medium text-ink">{inviter.name}</strong>{" "}
            invited you to a sprint:{" "}
            <span className="text-iris-text">{invite.title}</span>
          </span>
          <ArrowRight
            size={16}
            className="text-iris-text transition-transform group-hover/invite:translate-x-0.5"
          />
        </Link>
      )}
      <Link
        href="/ship"
        className="spotlight lift group/strip flex items-center gap-4 rounded-2xl bg-surface px-4.5 py-3.5 shadow-card max-[600px]:flex-wrap"
      >
        <span
          className="relative grid size-11 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(var(--color-mint) ${ratio * 360}deg, var(--color-surface-active) 0deg)`,
          }}
          aria-hidden="true"
        >
          <span className="grid size-8.5 place-items-center rounded-full bg-surface text-[11.5px] font-medium tabular-nums">
            {stats.thisWeekShipped}/{stats.thisWeekTotal}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block text-[14.5px] font-medium">
            {stats.thisWeekTotal
              ? stats.thisWeekShipped === stats.thisWeekTotal
                ? "Everything shipped this week"
                : `${stats.thisWeekTotal - stats.thisWeekShipped} to ship this week`
              : "What will you ship this week?"}
          </strong>
          <span className="block truncate text-[12.5px] text-muted">
            {people.length
              ? `${people
                  .slice(0, 2)
                  .map((p) => p.name.split(" ")[0])
                  .join(
                    ", ",
                  )}${people.length > 2 ? ` and ${people.length - 2} more` : ""} shipped this week`
              : "Commit to a goal and start your streak"}
          </span>
        </span>
        <span className="flex -space-x-2 max-[600px]:hidden">
          {people.slice(0, 4).map((p) => (
            <span key={p.id} className="rounded-full ring-2 ring-surface">
              <Avatar profile={p} size={27} />
            </span>
          ))}
        </span>
        <StreakBadge count={stats.streak} />
      </Link>
    </div>
  );
}

/** Cheer a shipped goal. Your own goals just show the count. */
export function CheerButton({ goal }: { goal: ShipGoal }) {
  const { data, me, ship } = useWorkspace();
  const cheers = cheersFor(previewShip(data), goal.id);
  const mine = cheers.some((c) => c.userId === me.id);
  if (goal.userId === me.id)
    return cheers.length ? (
      <span className="ml-auto inline-flex items-center gap-1 text-rose-text">
        <ClapFill size={13} /> {cheers.length}
      </span>
    ) : null;
  return (
    <button
      type="button"
      aria-pressed={mine}
      aria-label={`${mine ? "Remove cheer" : "Cheer"}, ${cheers.length} cheers`}
      onClick={() => void ship({ type: "cheer", goalId: goal.id })}
      className="ml-auto inline-flex min-h-7 items-center gap-1.5 rounded-full bg-transparent px-2.5 text-[12px] text-muted transition-colors hover:text-rose-text aria-pressed:bg-rose-soft aria-pressed:text-rose-text"
    >
      {mine ? (
        <ClapFill
          size={14}
          className="animate-[rise_380ms_cubic-bezier(0.34,1.56,0.64,1)_both] motion-reduce:animate-none"
        />
      ) : (
        <Clap size={14} />
      )}
      <span className="tabular-nums">{cheers.length}</span>
    </button>
  );
}

/** A shipped goal as a card: who, what, the proof, and a cheer. */
export function ShipCard({
  goal,
  onProfile,
}: {
  goal: ShipGoal;
  onProfile: (profile: Profile) => void;
}) {
  const { data, me, demo } = useWorkspace();
  const person = data.profiles.find((p) => p.id === goal.userId);
  const project = goal.projectId
    ? data.projects.find((p) => p.id === goal.projectId)
    : undefined;
  const proof = safeUrl(goal.proofUrl ?? "");
  const weeks = streak(previewShip(data), goal.userId);
  return (
    <article
      style={{ "--spot": "#5fbf8a17" } as React.CSSProperties}
      className="spotlight lift relative flex h-full gap-3.5 overflow-hidden rounded-2xl bg-surface p-4.5 shadow-card"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-mint-soft/70 to-transparent"
      />
      <button
        type="button"
        className="relative shrink-0 self-start rounded-full bg-transparent p-0"
        aria-label={`View ${person?.name ?? "builder"}'s profile`}
        onClick={() => person && onProfile(person)}
      >
        <Avatar profile={person} size={38} />
        <span className="absolute -bottom-0.5 -right-0.5 grid size-4.5 place-items-center rounded-full bg-mint text-canvas ring-2 ring-surface">
          <Check size={10} />
        </span>
      </button>
      <div className="relative min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-faint">
          <span className="font-medium text-text">
            {goal.userId === me.id ? "You" : person?.name}
          </span>
          <span className="font-medium text-mint-text">shipped</span>
          {goal.doneAt && (
            <span suppressHydrationWarning>· {relativeTime(goal.doneAt)}</span>
          )}
          {weeks > 1 && <StreakBadge count={weeks} size="sm" />}
        </p>
        <p className="m-0 mt-1 text-[15px] font-medium leading-snug text-ink">
          {goal.text}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
          {project && (
            <Link
              href={recordLink("projects", project.id, demo)}
              className="rounded-full px-2 py-0.5 transition-colors hover:text-ink bg-surface-raised"
            >
              {project.name}
            </Link>
          )}
          {proof && (
            <a
              href={proof}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-mint-text transition-[filter] hover:brightness-125"
            >
              <LinkIcon size={12} /> Proof
            </a>
          )}
          <CheerButton goal={goal} />
        </div>
      </div>
    </article>
  );
}

/** A tiny celebratory burst in the five hues when a goal ships. */
export function Burst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        return (
          <span
            key={i}
            style={
              {
                "--bx": `${Math.cos(angle) * 26}px`,
                "--by": `${Math.sin(angle) * 26}px`,
              } as React.CSSProperties
            }
            className={`absolute left-1/2 top-1/2 size-1.5 -translate-1/2 animate-[burst_650ms_var(--ease-out-expo)_both] rounded-full motion-reduce:hidden ${["bg-mint", "bg-gold", "bg-rose", "bg-azure", "bg-iris"][i % 5]}`}
          />
        );
      })}
    </span>
  );
}

/** Reviewers whose feedback makers keep rating helpful. */
export function SharpEyeBadge({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      title="Sharp eye: makers keep rating their reviews helpful"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-medium bg-iris-soft text-iris-text ${size === "sm" ? "px-1.5 py-px text-[10.5px]" : "px-2 py-0.5 text-[11.5px]"}`}
    >
      <Eye size={size === "sm" ? 10 : 12} /> Sharp eye
    </span>
  );
}
