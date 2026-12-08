"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  PiArrowRight,
  PiCaretUpBold,
  PiMegaphoneDuotone,
} from "react-icons/pi";
import { recordLink } from "@/lib/public-links";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { PromoArt } from "@/components/ui/art";
import { ProjectMark } from "@/components/ui/project-mark";
import { ProfilePreview } from "@/components/ui/profile-preview";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { StreakBadge } from "@/components/features/ship-ui";
import { previewShip, weeklyBoard } from "@/lib/ship";
import { tint, type Tint } from "@/lib/tints";
import { trendingProjects, type TrendWindow } from "@/lib/trending";
import type { Profile } from "@/lib/types";
import { FeedbackDialog } from "./feedback-dialog";
import { YourWeekCard } from "./your-week-card";

const footerLink =
  "group/foot flex min-h-10.5 items-center justify-between border-t border-border px-4 text-[12.5px] text-muted transition-colors hover:bg-surface-hover hover:text-ink";

function FooterArrow() {
  return (
    <PiArrowRight
      size={14}
      className="transition-transform group-hover/foot:translate-x-0.5"
    />
  );
}

const rankHue: Tint[] = ["gold", "azure", "rose"];

export function DiscoverySidebar({ pathname }: { pathname: string }) {
  const { data, me, demo, loading } = useWorkspace();
  const [promotion, setPromotion] = useState(false);
  const [profile, setProfile] = useState<Profile>();
  const [period, setPeriod] = useState<TrendWindow>("today");
  const periods = useRef<HTMLDivElement>(null);
  // Time-based ranking renders after mount so server and client markup agree.
  const [now, setNow] = useState<number>();
  useEffect(() => setNow(Date.now()), []);

  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const projects =
    loading || !now
      ? []
      : trendingProjects(data, period, {
          now,
          exclude: new Set([me.id, ...blocked]),
        }).slice(0, 4);
  const builders = loading
    ? []
    : weeklyBoard(previewShip(data))
        .map((row) => ({
          ...row,
          person: data.profiles.find((p) => p.id === row.userId),
        }))
        .filter(
          (row): row is typeof row & { person: Profile } =>
            !!row.person && !blocked.has(row.userId),
        )
        .slice(0, 4);

  return (
    <>
      <aside
        aria-label="Discover builders and products"
        tabIndex={0}
        className="stagger sticky top-20 hidden max-h-[calc(100svh-104px)] min-w-0 self-start space-y-3 overflow-y-auto px-1.5 pt-1 pb-3 [scrollbar-width:none] @min-[980px]:block [&::-webkit-scrollbar]:hidden"
      >
        {pathname === "/" && <YourWeekCard />}
        <section
          aria-labelledby="promotion-heading"
          className="group/promo relative overflow-hidden rounded-2xl bg-surface shadow-card"
        >
          <div className="relative h-30 overflow-hidden bg-[radial-gradient(120%_90%_at_50%_100%,var(--color-brand-soft),transparent_70%)]">
            <PromoArt className="absolute inset-0 m-auto h-full w-auto" />
          </div>
          <div className="p-4.5 pt-1">
            <h2
              id="promotion-heading"
              className="mb-1 font-display text-[18px] leading-snug"
            >
              Built something worth sharing?
            </h2>
            <p className="mb-4 text-[12.5px] leading-relaxed text-muted">
              Put your product in front of builders who love discovering
              what&rsquo;s next.
            </p>
            <button
              type="button"
              onClick={() => setPromotion(true)}
              className="inline-flex min-h-9.5 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 text-[13px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
            >
              <PiMegaphoneDuotone size={15} />
              Promote your product
            </button>
          </div>
        </section>

        <section
          aria-labelledby="discovery-projects"
          className="overflow-hidden rounded-2xl bg-surface shadow-card"
        >
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
            <h2
              id="discovery-projects"
              className="m-0 text-[14px] font-medium tracking-normal"
            >
              Top projects
            </h2>
            <div
              ref={periods}
              className="relative flex rounded-full bg-canvas p-0.5"
              aria-label="Top projects period"
            >
              <SlidingIndicator
                container={periods}
                selector='[aria-pressed="true"]'
                className="rounded-full bg-surface-active"
              />
              {(
                [
                  ["today", "Today"],
                  ["week", "This week"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={period === value}
                  onClick={() => setPeriod(value)}
                  className="relative z-1 min-h-6.5 rounded-full bg-transparent px-2.5 text-[11.5px] text-muted transition-colors hover:text-ink aria-pressed:text-ink"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {projects.length ? (
            <ol
              key={period}
              className="stagger-rows m-0 list-none px-1.5 pb-1.5"
            >
              {projects.map(({ project, upvotes, updates }, i) => (
                <li key={project.id}>
                  <Link
                    href={recordLink("projects", project.id, demo)}
                    className="group/row flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-surface-hover"
                  >
                    <span className="w-3 shrink-0 text-center text-[12px] font-medium tabular-nums text-faint">
                      {i + 1}
                    </span>
                    <span className="transition-transform duration-500 ease-(--ease-out-expo) group-hover/row:-rotate-6">
                      <ProjectMark project={project} size={36} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">
                        {project.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                        {upvotes || updates ? (
                          <span className="text-mint-text">
                            {[
                              upvotes &&
                                `+${upvotes} ${upvotes === 1 ? "upvote" : "upvotes"}`,
                              updates &&
                                `${updates} ${updates === 1 ? "update" : "updates"}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        ) : (
                          project.tagline
                        )}
                      </span>
                    </span>
                    <span
                      aria-label={`${project.upvotes} upvotes`}
                      className="flex h-10 w-9.5 shrink-0 flex-col items-center justify-center rounded-lg bg-canvas/60 text-[11px] font-medium tabular-nums text-muted transition-colors group-hover/row:bg-brand-soft group-hover/row:text-brand-text"
                    >
                      <PiCaretUpBold
                        size={12}
                        className="transition-transform group-hover/row:-translate-y-0.5"
                      />
                      {project.upvotes}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p
              className="mb-0 px-5 py-4 text-[13px] leading-relaxed text-muted"
              role="status"
            >
              {loading || !now
                ? "Finding projects…"
                : "Looking for inspiration? Explore the latest projects."}
            </p>
          )}
          <Link href="/explore" className={footerLink}>
            Explore all projects
            <FooterArrow />
          </Link>
        </section>

        <section
          aria-labelledby="discovery-builders"
          className="overflow-hidden rounded-2xl bg-surface shadow-card"
        >
          <div className="px-4 pt-4 pb-2">
            <h2
              id="discovery-builders"
              className="m-0 text-[14px] font-medium tracking-normal"
            >
              Top builders
            </h2>
            <p className="m-0 text-[12px] text-faint">
              Most goals shipped this week.
            </p>
          </div>
          {builders.length ? (
            <ol className="stagger-rows m-0 list-none px-1.5 pb-1.5">
              {builders.map(({ person: p, shipped, streak }, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-label={`View ${p.id === me.id ? "your" : `${p.name}'s`} profile`}
                    onClick={() => setProfile(p)}
                    className="group/row flex w-full items-center gap-3 rounded-xl bg-transparent px-2.5 py-2 text-left transition-colors hover:bg-surface-hover"
                  >
                    <span className="relative shrink-0 transition-transform duration-500 ease-(--ease-out-expo) group-hover/row:scale-105">
                      <Avatar profile={p} size={38} />
                      <span
                        aria-hidden="true"
                        className={`absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full text-[9.5px] font-semibold text-canvas ring-2 ring-surface ${i < 3 ? tint[rankHue[i]].solid : "bg-surface-active text-muted"}`}
                      >
                        {i + 1}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">
                        {p.id === me.id ? "You" : p.name}
                      </span>
                      <span className="block text-[12px] tabular-nums text-mint-text">
                        {shipped} shipped
                      </span>
                    </span>
                    <StreakBadge count={streak} size="sm" />
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p
              className="mb-0 px-5 py-4 text-[13px] leading-relaxed text-muted"
              role="status"
            >
              {loading
                ? "Finding your people…"
                : "Nobody has shipped yet this week. Be the first."}
            </p>
          )}
          <Link href="/cofounders" className={footerLink}>
            Discover more builders
            <FooterArrow />
          </Link>
        </section>

        <p className="m-0 px-3 text-[11.5px] leading-relaxed text-faint">
          BuildWithMe
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          A little less solo. A lot more possible.
        </p>
      </aside>
      <FeedbackDialog
        open={promotion}
        onClose={() => setPromotion(false)}
        path={pathname}
        intent="promotion"
      />
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </>
  );
}
