"use client";
import Link from "next/link";
import { PortfolioProjects } from "./portfolio-projects";
import { previewPortfolio, type PortfolioProject } from "@/lib/portfolio";
import { useState } from "react";
import { PiArrowLeft, PiArrowRight, PiMapPin } from "react-icons/pi";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Avatar } from "@/components/ui/avatar";
import { builderHref, conversationLink } from "@/lib/community";
import type { Profile } from "@/lib/types";
import { safeUrl } from "@/lib/utils";
import { FollowButton, quietButton, primaryButton } from "./community-controls";
import { SafetyMenu } from "./safety-menu";

export function PublicBuilder({
  username,
  initialProfile,
  projects,
  preview,
  page,
  hasNext,
}: {
  username: string;
  initialProfile?: Profile;
  projects: PortfolioProject[];
  preview: boolean;
  page: number;
  hasNext: boolean;
}) {
  const { data, me, demo, loading, requestConnection } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const profile = preview
    ? ((demo
        ? data.profiles.find((p) => p.username === username)
        : undefined) ?? initialProfile)
    : initialProfile;
  if (preview && loading && !profile)
    return <p role="status">Loading portfolio…</p>;
  if (!profile || data.safety?.blocked.some((b) => b.id === profile.id))
    return (
      <div className="rounded-2xl p-6 bg-surface-raised">
        <h1 className="text-3xl font-medium tracking-[-0.03em]">
          Builder unavailable
        </h1>
        <Link className="mt-3 inline-block underline" href="/cofounders">
          Browse builders
        </Link>
      </div>
    );
  const current = preview
    ? previewPortfolio(data, profile.id, page)
    : { projects, hasNext };
  const mine = me.id === profile.id,
    needsLogin = demo && !preview;
  const connection = data.connections.find(
    (c) =>
      c.status !== "declined" &&
      [c.senderId, c.recipientId].includes(me.id) &&
      [c.senderId, c.recipientId].includes(profile.id),
  );
  const href = builderHref(username, preview);
  const actionable = !preview || demo;
  function pageHref(next: number) {
    return `${builderHref(username)}?${preview ? "preview=1&" : ""}page=${next}`;
  }
  return (
    <article className="mx-auto max-w-3xl">
      <Link
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
        href="/cofounders"
      >
        <PiArrowLeft />
        Builders
      </Link>
      <header className="rounded-2xl bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar profile={profile} size={72} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">@{profile.username}</p>
            <h1 className="mt-0.5 text-[40px] leading-[1.08] font-medium tracking-[-0.045em]">
              {profile.name}
            </h1>
            {profile.role && <p className="mt-1 text-muted">{profile.role}</p>}
          </div>
          {!needsLogin && actionable && (
            <SafetyMenu
              kind="profile"
              targetId={profile.id}
              ownerId={profile.id}
            />
          )}
        </div>
        {profile.bio && (
          <p className="mt-5 whitespace-pre-line wrap-anywhere leading-relaxed text-text">
            {profile.bio}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted">
          {profile.location && (
            <span className="inline-flex items-center gap-1">
              <PiMapPin />
              {profile.location}
            </span>
          )}
          {safeUrl(profile.website) && (
            <a
              className="underline"
              href={safeUrl(profile.website)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Website
            </a>
          )}
          {safeUrl(profile.github) && (
            <a
              className="underline"
              href={safeUrl(profile.github)}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          )}
        </div>
        {profile.skills.length > 0 && (
          <ul aria-label="Skills" className="mt-5 flex flex-wrap gap-2">
            {profile.skills.map((s) => (
              <li
                key={s}
                className="rounded-md bg-surface-raised px-2.5 py-1 text-xs text-muted"
              >
                {s}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          {mine ? (
            <Link className={quietButton} href="/profile">
              Edit profile
            </Link>
          ) : (
            actionable && (
              <>
                <FollowButton
                  kind="builder"
                  id={profile.id}
                  preview={preview}
                />
                {needsLogin ? (
                  <Link
                    className={primaryButton}
                    href={`/login?next=${encodeURIComponent(href)}`}
                  >
                    Sign in to connect
                  </Link>
                ) : connection?.status === "accepted" ? (
                  <Link
                    className={primaryButton}
                    href={conversationLink(
                      data.conversations,
                      me.id,
                      profile.id,
                    )}
                  >
                    Send a message
                  </Link>
                ) : connection ? (
                  <Link className={quietButton} href="/cofounders">
                    View request
                  </Link>
                ) : (
                  <button
                    className={primaryButton}
                    disabled={busy || loading}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await requestConnection(profile.id);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Connect
                  </button>
                )}
              </>
            )
          )}
        </div>
      </header>
      <section aria-labelledby="portfolio-projects" className="mt-8">
        <h2
          id="portfolio-projects"
          className="mb-3 text-xl font-medium tracking-normal"
        >
          Projects
        </h2>
        <PortfolioProjects items={current.projects} preview={preview} />
        {(page > 1 || current.hasNext) && (
          <nav
            aria-label="Portfolio pages"
            className="mt-4 flex justify-between"
          >
            {page > 1 && (
              <Link className={quietButton} href={pageHref(page - 1)}>
                <PiArrowLeft />
                Previous
              </Link>
            )}
            {current.hasNext && (
              <Link className={quietButton} href={pageHref(page + 1)}>
                Next
                <PiArrowRight />
              </Link>
            )}
          </nav>
        )}
      </section>
    </article>
  );
}
