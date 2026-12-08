"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  PiArrowLeft,
  PiArrowRight,
  PiRocketLaunchDuotone,
} from "react-icons/pi";
import { ProjectCover } from "@/components/ui/art";
import { categoryTint } from "@/lib/tints";
import {
  previewPortfolio,
  type PortfolioProject,
  type PortfolioPage,
} from "@/lib/portfolio";
import { recordLink } from "@/lib/public-links";
import { useWorkspace } from "../providers/workspace-provider";
import { quietButton } from "./community-controls";
export function PortfolioProjects({
  items,
  preview,
}: {
  items: PortfolioProject[];
  preview: boolean;
}) {
  return items.length ? (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((p) => (
        <Link
          key={p.id}
          href={recordLink("projects", p.id, preview)}
          className="group/pf overflow-hidden rounded-[20px] bg-surface shadow-card transition-colors hover:bg-surface-raised"
        >
          <span className="relative block h-20 overflow-hidden">
            <ProjectCover
              seed={p.name}
              tone={categoryTint(p.category)}
              rows={3}
              className="absolute inset-0 size-full transition-transform duration-700 ease-(--ease-out-expo) group-hover/pf:scale-[1.05] motion-reduce:transition-none"
            />
          </span>
          <span className="block px-5 pt-4 pb-5">
            <span className="inline-flex items-center gap-2 text-xs text-muted">
              <PiRocketLaunchDuotone />
              {p.category} · {p.credit}
            </span>
            <h3 className="mt-2 text-[17px] font-medium tracking-[-0.02em]">
              {p.name}
            </h3>
            <p className="mt-1 text-sm text-muted">{p.tagline}</p>
          </span>
        </Link>
      ))}
    </div>
  ) : (
    <p className="rounded-2xl bg-surface p-5 text-sm text-muted shadow-card">
      No projects to show here yet.
    </p>
  );
}
export function OwnProjects() {
  const { demo, data, me, loading } = useWorkspace();
  const [page, setPage] = useState(1),
    [revision, setRevision] = useState(0),
    [remote, setRemote] = useState<PortfolioPage | null>(null),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (loading || demo) return;
    const abort = new AbortController();
    setRemote(null);
    setFailed(false);
    void (async () => {
      try {
        const res = await fetch(`/api/community/portfolio?page=${page}`, {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!res.ok) throw new Error();
        const value: PortfolioPage = await res.json();
        if (!abort.signal.aborted) setRemote(value);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      }
    })();
    return () => abort.abort();
  }, [me.id, demo, loading, revision, page]);
  const current = demo ? previewPortfolio(data, me.id, page) : remote;
  if (failed)
    return (
      <p role="alert" className="mt-4 text-sm text-danger-text">
        Couldn’t load your projects.{" "}
        <button className="underline" onClick={() => setRevision((r) => r + 1)}>
          Retry
        </button>
      </p>
    );
  if (loading || !current)
    return (
      <p role="status" className="mt-4 text-muted">
        Loading projects…
      </p>
    );
  return (
    <div className="mt-4">
      <PortfolioProjects items={current.projects} preview={demo} />
      {!current.projects.length && page === 1 && (
        <Link className={`${quietButton} mt-3`} href="/explore">
          Share a project
        </Link>
      )}
      {(page > 1 || current.hasNext) && (
        <nav
          aria-label="Your project pages"
          className="mt-4 flex items-center justify-between"
        >
          <button
            className={quietButton}
            disabled={page === 1}
            onClick={() => setPage((v) => v - 1)}
          >
            <PiArrowLeft />
            Previous
          </button>
          <span className="text-sm text-muted">Page {page}</span>
          <button
            className={quietButton}
            disabled={!current.hasNext}
            onClick={() => setPage((v) => v + 1)}
          >
            Next
            <PiArrowRight />
          </button>
        </nav>
      )}
    </div>
  );
}
