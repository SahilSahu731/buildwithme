"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PiChatCircle as Chat,
  PiCheckBold as Check,
  PiFlagCheckered as Finish,
  PiLightning as Bolt,
  PiSparkle as Sparkle,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useCommunity } from "@/components/providers/community-provider";
import { tint, type Tint } from "@/lib/tints";
import { Avatar } from "@/components/ui/avatar";
import { ProfilePreview } from "@/components/ui/profile-preview";
import { matchReasons } from "@/lib/community";
import {
  SPRINT_DAYS,
  daysLeft,
  previewShip,
  sprintMembers,
  streak,
  type Sprint,
} from "@/lib/ship";
import { relativeTime } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { primaryButton, quietButton } from "./community-controls";
import { ShipGraph, SprintInviteButton, StreakBadge } from "./ship-ui";
import { PageHeader } from "@/components/ui/page";
import { EmptyArt, ShipArt, TogetherArt } from "@/components/ui/art";

const steps = [
  ["Invite", "Pick a builder who complements you and pitch a two-week goal."],
  [
    "Ship side by side",
    "Each of you commits to sprint goals and ships them in the open.",
  ],
  [
    "Decide",
    "After fourteen days you'll know. Keep building, or part as friends.",
  ],
] as const;

const stepHues: Tint[] = ["iris", "gold", "mint"];

export function Together() {
  const { data, me } = useWorkspace();
  const { community } = useCommunity();
  const [profile, setProfile] = useState<Profile>();
  const state = previewShip(data);
  const person = (id: string) => data.profiles.find((p) => p.id === id);
  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const mineAll = state.sprints.filter((s) => sprintMembers(s).includes(me.id));
  const incoming = mineAll.filter(
    (s) => s.status === "invited" && s.partnerId === me.id,
  );
  const sent = mineAll.filter(
    (s) => s.status === "invited" && s.ownerId === me.id,
  );
  const active = mineAll.filter((s) => s.status === "active");
  const finished = mineAll.filter((s) => s.status === "completed");
  const elsewhere = state.sprints.filter(
    (s) =>
      s.status === "active" &&
      !sprintMembers(s).includes(me.id) &&
      !sprintMembers(s).some((id) => blocked.has(id)),
  );
  const busy = new Set(
    mineAll
      .filter((s) => s.status === "invited" || s.status === "active")
      .flatMap(sprintMembers),
  );
  const suggestions = data.profiles
    .filter(
      (p) =>
        p.id !== me.id &&
        !blocked.has(p.id) &&
        !busy.has(p.id) &&
        (community.preferences[p.id]?.available ?? p.availability === "open"),
    )
    .map((p) => {
      const peer = community.preferences[p.id];
      const match = peer
        ? matchReasons(community.preferences[me.id], peer)
        : { reasons: [], score: 0 };
      return { profile: p, ...match, streak: streak(state, p.id) };
    })
    .sort((a, b) => b.score - a.score || b.streak - a.streak)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-280">
      <PageHeader
        eyebrow="Trial sprints"
        title="Try a cofounder"
        faint="before you commit."
        description={`${SPRINT_DAYS} days, one shared goal, zero equity talks. Ship something together and find out what working together actually feels like.`}
      />

      <ol className="stagger m-0 mb-10 grid list-none grid-cols-3 gap-3 p-0 max-[760px]:grid-cols-1">
        {steps.map(([title, body], i) => (
          <li
            key={title}
            style={{ "--spot": tint[stepHues[i]].spot } as React.CSSProperties}
            className="relative overflow-hidden rounded-2xl bg-surface p-6 shadow-card"
          >
            <span className="relative -mx-2 -mt-2 mb-5 block overflow-hidden rounded-xl bg-canvas/60">
              {i === 0 ? (
                <EmptyArt tone="iris" className="mx-auto h-24 w-auto" />
              ) : i === 1 ? (
                <ShipArt className="h-24 w-full" />
              ) : (
                <TogetherArt className="h-24 w-full" />
              )}
              <span className="absolute top-3 left-3.5 text-[12px] font-medium tabular-nums text-faint">
                0{i + 1}
              </span>
            </span>
            <strong className="block text-[17px] font-medium tracking-[-0.02em]">
              {title}
            </strong>
            <span className="mt-1 block text-[13px] leading-relaxed text-muted">
              {body}
            </span>
          </li>
        ))}
      </ol>

      {incoming.length > 0 && (
        <Section title="Invitations for you" count={incoming.length}>
          <div className="grid gap-3">
            {incoming.map((s) => (
              <Invitation
                key={s.id}
                sprint={s}
                from={person(s.ownerId)}
                onProfile={setProfile}
              />
            ))}
          </div>
        </Section>
      )}

      <Section
        title="Your sprints"
        count={active.length}
        hint={
          active.length
            ? undefined
            : "No sprint running yet. Invite someone below."
        }
      >
        <div className="grid grid-cols-2 gap-3 max-[1000px]:grid-cols-1">
          {active.map((s) => (
            <SprintCard key={s.id} sprint={s} onProfile={setProfile} />
          ))}
        </div>
        {!active.length && (
          <div className="flex items-center gap-6 rounded-[22px] bg-surface p-6 shadow-card max-[600px]:flex-col max-[600px]:text-center">
            <TogetherArt className="h-24 w-auto shrink-0 rounded-xl bg-canvas/60" />
            <div>
              <strong className="block text-[17px] font-medium tracking-[-0.02em]">
                Your first sprint starts with one invite
              </strong>
              <p className="m-0 mt-1 text-[14px] leading-relaxed text-muted">
                Pick a builder below whose skills complement yours, propose a
                two-week goal, and ship it side by side.
              </p>
            </div>
          </div>
        )}
        {sent.length > 0 && (
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {sent.map((s) => {
              const p = person(s.partnerId);
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-[13.5px] bg-surface-raised"
                >
                  <Avatar profile={p} size={30} />
                  <span className="min-w-0 flex-1 truncate text-muted">
                    Waiting for <span className="text-ink">{p?.name}</span> to
                    answer “{s.title}”
                  </span>
                  <span
                    className="text-[12px] text-faint"
                    suppressHydrationWarning
                  >
                    {relativeTime(s.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Builders to sprint with"
        hint="Open to collaborating, ranked by how well your skills fit."
      >
        {suggestions.length ? (
          <ul className="stagger m-0 grid list-none grid-cols-3 gap-3 p-0 max-[1100px]:grid-cols-2 max-[700px]:grid-cols-1">
            {suggestions.map(({ profile: p, reasons, streak: s }) => (
              <li
                key={p.id}
                className="spotlight lift flex flex-col rounded-2xl bg-surface p-5 shadow-card"
              >
                <button
                  type="button"
                  onClick={() => setProfile(p)}
                  className="flex items-center gap-3 bg-transparent p-0 text-left"
                >
                  <Avatar profile={p} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">
                      {p.name}
                    </span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {p.role}
                    </span>
                  </span>
                  <StreakBadge count={s} size="sm" />
                </button>
                <div className="mt-4">
                  <ShipGraph userId={p.id} weeks={8} label={false} />
                </div>
                <ul className="m-0 mt-4 grid flex-1 list-none content-start gap-1 p-0 text-[12.5px] text-muted">
                  {(reasons.length
                    ? reasons
                    : p.skills.slice(0, 3).map((k) => `Builds with ${k}`)
                  )
                    .slice(0, 3)
                    .map((r) => (
                      <li key={r} className="flex items-center gap-1.5">
                        <Sparkle size={12} className="shrink-0 text-faint" />{" "}
                        {r}
                      </li>
                    ))}
                </ul>
                <div className="mt-4">
                  <SprintInviteButton
                    partner={p}
                    className={`${quietButton} w-full`}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">
            Everyone open to collaborating is already sprinting with you.{" "}
            <Link
              href="/cofounders"
              className="text-brand-text hover:underline"
            >
              Browse all builders
            </Link>
          </p>
        )}
      </Section>

      {elsewhere.length > 0 && (
        <Section
          title="Happening now"
          hint="Sprints running across the community."
        >
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 max-[900px]:grid-cols-1">
            {elsewhere.slice(0, 6).map((s) => (
              <li
                key={s.id}
                className="spotlight flex items-center gap-4 rounded-2xl bg-surface p-4.5 shadow-card"
              >
                <Pair a={person(s.ownerId)} b={person(s.partnerId)} />
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-[14.5px] font-medium">
                    {s.title}
                  </p>
                  <p className="m-0 truncate text-[12.5px] text-muted">
                    {person(s.ownerId)?.name.split(" ")[0]} &{" "}
                    {person(s.partnerId)?.name.split(" ")[0]} ·{" "}
                    {s.endsOn ? `${daysLeft(s.endsOn)} days left` : "running"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {finished.length > 0 && (
        <Section title="Finished sprints">
          <ul className="m-0 grid list-none gap-2 p-0">
            {finished.map((s) => {
              const other = person(
                s.ownerId === me.id ? s.partnerId : s.ownerId,
              );
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl bg-surface px-4 py-3 text-[13.5px]"
                >
                  <Finish size={16} className="text-faint" />
                  <span className="min-w-0 flex-1 truncate">
                    {s.title}{" "}
                    <span className="text-muted">with {other?.name}</span>
                  </span>
                  {s.conversationId && (
                    <Link
                      href={`/messages?conversation=${encodeURIComponent(s.conversationId)}`}
                      className="text-[12.5px] text-brand-text hover:underline"
                    >
                      Keep building
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </div>
  );
}

function Section({
  title,
  count,
  hint,
  children,
}: {
  title: string;
  count?: number;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <div className="mb-4">
        <h2 className="m-0 flex items-center gap-2 text-[20px] font-medium tracking-[-0.02em]">
          {title}
          {!!count && (
            <span className="rounded-full bg-surface-active px-2 py-0.5 text-[12px] tabular-nums text-muted">
              {count}
            </span>
          )}
        </h2>
        {hint && <p className="m-0 mt-1 text-[13.5px] text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Pair({ a, b }: { a?: Profile; b?: Profile }) {
  return (
    <span className="flex shrink-0 -space-x-3">
      <span className="rounded-full ring-2 ring-surface">
        <Avatar profile={a} size={38} />
      </span>
      <span className="rounded-full ring-2 ring-surface">
        <Avatar profile={b} size={38} />
      </span>
    </span>
  );
}

function Invitation({
  sprint,
  from,
  onProfile,
}: {
  sprint: Sprint;
  from?: Profile;
  onProfile: (p: Profile) => void;
}) {
  const { ship } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const answer = async (accept: boolean) => {
    setBusy(true);
    await ship({ type: "answerSprint", sprintId: sprint.id, accept });
    setBusy(false);
  };
  return (
    <article
      style={{ "--spot": tint.iris.spot } as React.CSSProperties}
      className="spotlight relative overflow-hidden rounded-2xl bg-linear-to-br from-iris-soft via-surface to-surface p-6 shadow-card"
    >
      <div className="flex items-start gap-4 max-[600px]:flex-col">
        <button
          type="button"
          onClick={() => from && onProfile(from)}
          className="shrink-0 rounded-full bg-transparent p-0"
          aria-label={`View ${from?.name ?? "builder"}'s profile`}
        >
          <Avatar profile={from} size={56} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[12.5px] text-iris-text">
            {from?.name} invited you to a {SPRINT_DAYS}-day sprint
          </p>
          <h3 className="m-0 mt-1 text-[22px] font-medium tracking-[-0.03em]">
            {sprint.title}
          </h3>
          <p className="m-0 mt-2 max-w-2xl text-[14.5px] leading-relaxed text-text">
            {sprint.pitch}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryButton}
              disabled={busy}
              onClick={() => void answer(true)}
            >
              <Check size={14} /> Start the sprint
            </button>
            <button
              type="button"
              className={quietButton}
              disabled={busy}
              onClick={() => void answer(false)}
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function SprintCard({
  sprint,
  onProfile,
}: {
  sprint: Sprint;
  onProfile: (p: Profile) => void;
}) {
  const { data, me, ship } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const owner = data.profiles.find((p) => p.id === sprint.ownerId);
  const partner = data.profiles.find((p) => p.id === sprint.partnerId);
  const other = sprint.ownerId === me.id ? partner : owner;
  const goals = previewShip(data).goals.filter((g) => g.sprintId === sprint.id);
  const shipped = goals.filter((g) => g.status === "shipped").length;
  const left = sprint.endsOn ? daysLeft(sprint.endsOn) : SPRINT_DAYS;
  const elapsed = Math.min(1, Math.max(0, (SPRINT_DAYS - left) / SPRINT_DAYS));
  return (
    <article
      style={{ "--spot": tint.iris.spot } as React.CSSProperties}
      className="spotlight lift relative flex flex-col overflow-hidden rounded-2xl bg-linear-to-b from-iris-soft/70 to-surface to-35% p-5.5 shadow-card"
    >
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => other && onProfile(other)}
          className="bg-transparent p-0"
          aria-label={`View ${other?.name ?? "partner"}'s profile`}
        >
          <Pair a={owner} b={partner} />
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 truncate text-[17px] font-medium tracking-[-0.02em]">
            {sprint.title}
          </h3>
          <p className="m-0 text-[12.5px] text-muted">
            with {other?.name} · {left} {left === 1 ? "day" : "days"} left
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-iris-soft px-2.5 py-1 text-[12px] text-iris-text">
          <Bolt size={12} /> Live
        </span>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-surface-active">
        <div
          className="h-full origin-left animate-[grow_1.2s_var(--ease-out-expo)_both] rounded-full bg-linear-to-r from-iris to-azure motion-reduce:animate-none"
          style={{ width: `${Math.max(4, elapsed * 100)}%` }}
        />
      </div>
      <ul className="m-0 mt-4 grid flex-1 list-none content-start gap-1.5 p-0">
        {goals.length ? (
          goals.map((g) => {
            const who = data.profiles.find((p) => p.id === g.userId);
            return (
              <li
                key={g.id}
                className="flex items-center gap-2.5 text-[13.5px]"
              >
                <span
                  className={`grid size-4.5 shrink-0 place-items-center rounded-full ${g.status === "shipped" ? "bg-mint text-canvas" : "border border-border-strong"}`}
                >
                  {g.status === "shipped" && <Check size={9} />}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate ${g.status === "shipped" ? "text-muted" : "text-text"}`}
                >
                  {g.text}
                </span>
                <Avatar profile={who} size={23} />
              </li>
            );
          })
        ) : (
          <li className="text-[13px] text-faint">
            No sprint goals yet. Add one from{" "}
            <Link href="/ship" className="text-brand-text hover:underline">
              Ship week
            </Link>
            .
          </li>
        )}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <span className="mr-auto text-[12.5px] tabular-nums text-muted">
          {shipped}/{goals.length} shipped together
        </span>
        <Link
          href="/ship"
          className={`${quietButton} min-h-8.5 px-3 text-[13px]`}
        >
          Add goal
        </Link>
        {sprint.conversationId && (
          <Link
            href={`/messages?conversation=${encodeURIComponent(sprint.conversationId)}`}
            className={`${quietButton} min-h-8.5 px-3 text-[13px]`}
          >
            <Chat size={14} /> Thread
          </Link>
        )}
        {confirm ? (
          <button
            type="button"
            className={`${primaryButton} min-h-8.5 px-3 text-[13px]`}
            onClick={() =>
              void ship({ type: "completeSprint", sprintId: sprint.id })
            }
          >
            Confirm wrap-up
          </button>
        ) : (
          <button
            type="button"
            className={`${quietButton} min-h-8.5 px-3 text-[13px]`}
            onClick={() => setConfirm(true)}
          >
            <Finish size={14} /> Wrap up
          </button>
        )}
      </div>
    </article>
  );
}
