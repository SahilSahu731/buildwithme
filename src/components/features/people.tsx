"use client";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useRef, useEffect, useState } from "react";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import {
  PiArrowCounterClockwise,
  PiArrowRight,
  PiBookmarkSimple,
  PiClock,
  PiHandshake,
  PiMapPin,
  PiMagnifyingGlass,
  PiX,
} from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useCommunity } from "@/components/providers/community-provider";
import { Avatar } from "@/components/ui/avatar";
import {
  builderHref,
  conversationLink,
  matchReasons,
  roleWords,
  type BuilderDirectoryPage,
} from "@/lib/community";
import {
  FollowButton,
  MatchingSetup,
  primaryButton,
  quietButton,
} from "./community-controls";
import { SafetyMenu } from "./safety-menu";
import type { Profile } from "@/lib/types";
import { PageHeader } from "@/components/ui/page";

const views = ["Matches", "Directory", "Shortlist", "Passed"] as const;
export function People() {
  const { data, me, demo, requestConnection, respondConnection } =
    useWorkspace();
  const { community, ready, error, refresh, change } = useCommunity();
  const viewsRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<(typeof views)[number]>("Matches"),
    [query, setQuery] = useState(""),
    [role, setRole] = useState("Everyone"),
    [openOnly, setOpenOnly] = useState(false),
    [busy, setBusy] = useState("");
  const own = community.preferences[me.id];
  const live = !demo && (view === "Matches" || view === "Directory");
  const [page, setPage] = useState(1),
    [results, setResults] = useState<BuilderDirectoryPage | null>(null),
    [failed, setFailed] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!live || !ready) return;
    const controller = new AbortController();
    setResults(null);
    setFailed(false);
    const timer = window.setTimeout(
      async () => {
        try {
          const params = new URLSearchParams({
            view,
            q: query,
            role,
            open: String(openOnly),
            page: String(page),
          });
          const response = await fetch(`/api/community/builders?${params}`, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) throw new Error();
          const next: BuilderDirectoryPage = await response.json();
          if (!controller.signal.aborted) setResults(next);
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        }
      },
      query ? 180 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    live,
    ready,
    view,
    query,
    role,
    openOnly,
    page,
    own,
    community.selections,
    revision,
  ]);
  const connectionFor = (id: string) =>
    data.connections.find(
      (c) =>
        c.status !== "declined" &&
        [c.senderId, c.recipientId].includes(me.id) &&
        [c.senderId, c.recipientId].includes(id),
    );
  const directory = new Map(
    [...community.profiles, ...data.profiles].map((p) => [p.id, p]),
  );
  const peers = (live ? (results?.profiles ?? []) : [...directory.values()])
    .filter(
      (p) => p.id !== me.id && !data.safety?.blocked.some((b) => b.id === p.id),
    )
    .map((p) => {
      const prefs =
        (live ? results?.preferences[p.id] : undefined) ??
        community.preferences[p.id];
      const match = prefs
        ? matchReasons(own, prefs)
        : { score: 0, reasons: [] };
      return { p, prefs, ...match };
    })
    .filter(({ p, prefs }) => {
      const decision = community.selections[p.id];
      if (
        view === "Matches" &&
        (!prefs?.available || decision || connectionFor(p.id))
      )
        return false;
      if (
        (view === "Shortlist" && decision !== "shortlist") ||
        (view === "Passed" && decision !== "pass")
      )
        return false;
      if (openOnly && !prefs?.available) return false;
      const terms = [
        p.name,
        p.username,
        p.role,
        p.bio,
        ...p.skills,
        ...(prefs?.offers ?? []),
        ...(prefs?.wants ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return (
        terms.includes(query.toLowerCase()) &&
        (role === "Everyone" || roleWords[role].some((w) => terms.includes(w)))
      );
    })
    .sort((a, b) =>
      view === "Matches" && b.score !== a.score
        ? b.score - a.score
        : a.p.name.localeCompare(b.p.name),
    );
  const incoming = data.connections.filter(
    (c) => c.recipientId === me.id && c.status === "pending",
  );
  const outgoing = data.connections.filter(
    (c) => c.senderId === me.id && c.status === "pending",
  );
  async function run(id: string, task: () => Promise<boolean>) {
    setBusy(id);
    try {
      if (await task()) setRevision((v) => v + 1);
    } finally {
      setBusy("");
    }
  }
  function connectAction(p: Profile) {
    const c = connectionFor(p.id);
    if (c?.status === "accepted")
      return (
        <Link
          className={primaryButton}
          href={conversationLink(data.conversations, me.id, p.id)}
        >
          Message <PiArrowRight />
        </Link>
      );
    if (c?.senderId === me.id)
      return (
        <button disabled className={quietButton}>
          Request sent
        </button>
      );
    return (
      <button
        className={primaryButton}
        disabled={!!busy}
        onClick={() =>
          void run(p.id, () =>
            c ? respondConnection(c.id, true) : requestConnection(p.id),
          )
        }
      >
        {busy === p.id ? "Saving…" : c ? "Accept request" : "Connect"}
        <PiHandshake />
      </button>
    );
  }
  return (
    <div className="mx-auto max-w-280">
      <PageHeader
        eyebrow="Builders"
        title="Find the people"
        faint="worth building with."
        description="Skills that fill your gaps, hours that match yours. Connect, then run a two-week sprint before anyone says the word cofounder."
      />
      {incoming.length > 0 && (
        <a
          href="#connection-requests"
          className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-brand-text lg:hidden"
        >
          <PiHandshake />
          {incoming.length} pending{" "}
          {incoming.length === 1 ? "request" : "requests"}
          <PiArrowRight />
        </a>
      )}
      <MatchingSetup />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <section aria-label="Discover builders" className="min-w-0">
          <div
            ref={viewsRef}
            className="relative flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-surface p-1 shadow-card [scrollbar-width:none]"
          >
            <SlidingIndicator
              container={viewsRef}
              selector='[aria-pressed="true"]'
              className="rounded-lg bg-surface-active shadow-[inset_0_1px_0_#ffffff12,0_2px_6px_-1px_#00000099]"
            />
            {views.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={v === view}
                className={`relative min-h-8 whitespace-nowrap rounded-lg px-3.5 text-[13.5px] transition-colors ${v === view ? "text-ink" : "text-muted hover:text-ink"}`}
                onClick={() => {
                  setView(v);
                  setPage(1);
                  setQuery("");
                  setRole("Everyone");
                  setOpenOnly(false);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="my-4 flex flex-wrap items-center gap-2">
            <label className="flex min-h-11 flex-1 items-center gap-2 rounded-2xl bg-surface px-3">
              <PiMagnifyingGlass className="text-muted" />
              <input
                className="w-full min-w-32 bg-transparent py-2 text-sm"
                aria-label="Search builders"
                placeholder="Search names, skills, or roles"
                value={query}
                onChange={(e) => {
                  setPage(1);
                  setQuery(e.target.value);
                }}
              />
            </label>
            <Select
              look="soft"
              className="min-h-11"
              aria-label="Filter by role"
              value={role}
              onChange={(value) => {
                setPage(1);
                setRole(value);
              }}
              options={["Everyone", ...Object.keys(roleWords)].map((r) => ({
                value: r,
                label: r,
              }))}
            />
          </div>
          {view === "Directory" && (
            <label className="mb-4 flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                className="accent-brand"
                checked={openOnly}
                onChange={(e) => {
                  setPage(1);
                  setOpenOnly(e.target.checked);
                }}
              />
              Available for matching
            </label>
          )}
          {error && (
            <div
              role="alert"
              className="mb-3 flex gap-3 text-sm text-danger-text"
            >
              {error}
              <button className="underline" onClick={refresh}>
                Retry
              </button>
            </div>
          )}
          {(!ready && !error) || (live && !results && !failed) ? (
            <p role="status" className="py-6 text-muted">
              Loading builders…
            </p>
          ) : live && failed ? (
            <p role="alert" className="text-sm text-danger-text">
              Couldn’t load builders.{" "}
              <button
                className="underline"
                onClick={() => setRevision((v) => v + 1)}
              >
                Retry
              </button>
            </p>
          ) : peers.length === 0 ? (
            <div className="rounded-2xl bg-surface p-8 text-center shadow-card">
              <h2 className="text-lg font-medium">
                {view === "Shortlist"
                  ? "Your shortlist is empty"
                  : view === "Passed"
                    ? "No passed builders"
                    : "No matching builders yet"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {view === "Shortlist"
                  ? "Save someone you want to contact later."
                  : "Try a different filter or browse all builder profiles."}
              </p>
              <button
                className={`${quietButton} mt-4`}
                onClick={() => {
                  setView("Directory");
                  setPage(1);
                  setQuery("");
                  setRole("Everyone");
                  setOpenOnly(false);
                }}
              >
                Browse directory <PiArrowRight />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {peers.map(({ p, prefs, reasons }) => (
                <article
                  key={p.id}
                  className="rounded-2xl bg-surface p-5 sm:p-6"
                >
                  <div className="flex items-start gap-3.5">
                    <Avatar profile={p} size={44} />
                    <div className="min-w-0 flex-1">
                      <Link
                        className="text-xl font-medium tracking-normal hover:underline"
                        href={builderHref(p.username, demo)}
                      >
                        {p.name}
                      </Link>
                      <p className="text-sm text-muted">
                        {p.role || `@${p.username}`}
                      </p>
                    </div>
                    <SafetyMenu kind="profile" targetId={p.id} ownerId={p.id} />
                  </div>
                  {p.bio && (
                    <p className="mt-4 whitespace-pre-line wrap-anywhere text-[15px] leading-relaxed text-text">
                      {p.bio}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    {p.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <PiMapPin />
                        {p.location}
                      </span>
                    )}
                    {prefs && (
                      <span className="inline-flex items-center gap-1.5">
                        <PiClock />
                        {prefs.hours} h/week
                        {prefs.timezone ? ` · ${prefs.timezone}` : ""}
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(prefs?.offers ?? p.skills).map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-surface-raised px-2 py-1 text-xs text-muted"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  {!!(prefs?.wants ?? p.lookingFor).length && (
                    <p className="mt-3 text-sm text-muted">
                      <strong className="font-medium text-ink">
                        Looking for{" "}
                      </strong>
                      {(prefs?.wants ?? p.lookingFor).join(", ")}
                    </p>
                  )}
                  {view === "Matches" && reasons.length > 0 && (
                    <div className="mt-4 rounded-2xl border-l-2 border-brand bg-brand-soft/35 px-3 py-2.5">
                      <p className="text-xs font-medium text-brand-text">
                        Why you match
                      </p>
                      <p className="mt-1 text-sm text-text">
                        {reasons.join(" · ")}
                      </p>
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {connectAction(p)}
                    <FollowButton kind="builder" id={p.id} preview={demo} />
                    <button
                      className={quietButton}
                      aria-pressed={community.selections[p.id] === "shortlist"}
                      disabled={!ready || !!busy}
                      onClick={() =>
                        void run(p.id, () =>
                          change(
                            {
                              action: "select",
                              id: p.id,
                              value:
                                community.selections[p.id] === "shortlist"
                                  ? null
                                  : "shortlist",
                            },
                            { profile: p, preferences: prefs },
                          ),
                        )
                      }
                    >
                      <PiBookmarkSimple />
                      {community.selections[p.id] === "shortlist"
                        ? "Shortlisted"
                        : "Shortlist"}
                    </button>
                    <button
                      className="ml-auto inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-ink"
                      disabled={!ready || !!busy}
                      onClick={() =>
                        void run(p.id, () =>
                          change(
                            {
                              action: "select",
                              id: p.id,
                              value:
                                community.selections[p.id] === "pass"
                                  ? null
                                  : "pass",
                            },
                            { profile: p, preferences: prefs },
                          ),
                        )
                      }
                    >
                      {community.selections[p.id] === "pass" ? (
                        <>
                          <PiArrowCounterClockwise />
                          Undo pass
                        </>
                      ) : (
                        <>
                          <PiX />
                          Pass
                        </>
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {live && (page > 1 || results?.next) && (
            <nav
              aria-label="Builder pages"
              className="mt-4 flex items-center justify-between"
            >
              <button
                className={quietButton}
                disabled={page === 1 || !results}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span className="text-sm text-muted">Page {page}</span>
              <button
                className={quietButton}
                disabled={!results?.next}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </section>
        <aside
          id="connection-requests"
          tabIndex={-1}
          className="scroll-mt-20 spotlight rounded-2xl bg-surface shadow-card p-5"
        >
          <h2 className="text-base font-medium">Connection requests</h2>
          {!incoming.length && (
            <p className="mt-2 text-sm text-muted">No pending requests.</p>
          )}
          {incoming.map((c) => {
            const p = data.profiles.find((p) => p.id === c.senderId);
            return (
              <div key={c.id} className="mt-3 border-t border-border pt-3">
                <p className="font-medium">{p?.name || "A builder"}</p>
                <p className="text-xs text-muted">{p?.role}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    className={primaryButton}
                    disabled={!!busy}
                    onClick={() =>
                      void run(c.id, () => respondConnection(c.id, true))
                    }
                  >
                    Accept
                  </button>
                  <button
                    className={quietButton}
                    disabled={!!busy}
                    onClick={() =>
                      void run(c.id, () => respondConnection(c.id, false))
                    }
                  >
                    Decline
                  </button>
                </div>
              </div>
            );
          })}
          {outgoing.length > 0 && (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="text-sm font-medium">Waiting to connect</h3>
              {outgoing.map((c) => (
                <p key={c.id} className="mt-2 text-sm text-muted">
                  {data.profiles.find((p) => p.id === c.recipientId)?.name ||
                    "A builder"}
                </p>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
