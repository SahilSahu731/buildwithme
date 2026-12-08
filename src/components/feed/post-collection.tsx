"use client";
import Link from "next/link";
import { EmptyArt } from "@/components/ui/art";
import { useEffect, useState } from "react";
import { PiArrowLeft, PiArrowRight } from "react-icons/pi";
import { useCommunity } from "@/components/providers/community-provider";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { followsPost } from "@/lib/community";
import {
  makePostPage,
  postPageSize,
  type PostCursor,
  type PostPage,
} from "@/lib/post-collection";
import type { Profile } from "@/lib/types";
import { PostCard } from "./feed";
import { quietButton } from "../features/community-controls";

export function PostCollection({
  collection,
  sort,
  onProfile,
}: {
  collection: "bookmarks" | "following";
  sort: string;
  onProfile: (profile: Profile) => void;
}) {
  const { data, demo, loading, me } = useWorkspace();
  const { community, ready: discoveryReady, error, refresh } = useCommunity();
  const saved = collection === "bookmarks";
  const ready = saved || discoveryReady;
  const label = saved ? "saved posts" : "followed posts";
  const visibilityKey = data.safety?.blocked.map((b) => b.id).join(",");
  const follows = saved
    ? ""
    : JSON.stringify([community.builders, community.projects]);
  const [history, setHistory] = useState<(PostCursor | null)[]>([null]);
  const cursor = history.at(-1);
  const pageKey = JSON.stringify([
    me.id,
    collection,
    sort,
    cursor,
    follows,
    visibilityKey,
  ]);
  const [loaded, setLoaded] = useState<{ key: string; data: PostPage } | null>(
      null,
    ),
    [failure, setFailure] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (loading || demo || !ready) return;
    const abort = new AbortController();
    const query = new URLSearchParams({ sort });
    if (cursor) {
      query.set("id", cursor.id);
      query.set("time", cursor.time);
      query.set("likes", String(cursor.likes));
    }
    setFailure(false);
    void (async () => {
      try {
        const response = await fetch(`/api/${collection}?${query}`, {
          cache: "no-store",
          signal: abort.signal,
        });
        if (!response.ok) throw new Error();
        const result: PostPage = await response.json();
        if (!abort.signal.aborted) setLoaded({ key: pageKey, data: result });
      } catch {
        if (!abort.signal.aborted) setFailure(true);
      }
    })();
    return () => abort.abort();
  }, [
    loading,
    demo,
    ready,
    sort,
    cursor,
    revision,
    collection,
    follows,
    visibilityKey,
    pageKey,
    me.id,
  ]);
  const shown = demo
    ? makePostPage(
        data.posts
          .filter((p) => (saved ? p.bookmarked : followsPost(community, p)))
          .sort(
            (a, b) =>
              (sort === "popular" ? b.likes - a.likes : 0) ||
              b.createdAt.localeCompare(a.createdAt) ||
              b.id.localeCompare(a.id),
          )
          .slice((history.length - 1) * postPageSize),
        data.profiles,
        data.projects,
      )
    : loaded?.key === pageKey
      ? loaded.data
      : null;
  if (failure || (!saved && !ready && error))
    return (
      <p role="alert" className="my-6 text-sm text-danger-text">
        Couldn’t load {label}.{" "}
        <button
          className="underline"
          onClick={() => (ready ? setRevision((v) => v + 1) : refresh())}
        >
          Retry
        </button>
      </p>
    );
  if (loading || !ready || !shown)
    return (
      <p className="my-6 text-sm text-muted" role="status">
        Loading {label}…
      </p>
    );
  return (
    <>
      {shown.posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          sources={shown}
          onProfile={onProfile}
          onChanged={() => setRevision((v) => v + 1)}
        />
      ))}
      {!shown.posts.length && (
        <div className="my-4 flex flex-col items-center rounded-[22px] bg-surface px-7 pt-6 pb-9 text-center shadow-card">
          <EmptyArt
            tone={saved ? "rose" : "azure"}
            className="mb-2 h-28 w-auto"
          />
          <h2 className="text-[20px] font-medium tracking-[-0.025em]">
            {history.length > 1
              ? "You've reached the end"
              : saved
                ? "No saved posts yet"
                : "No updates here yet"}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {saved
              ? "Use the bookmark on a feed post to keep it here."
              : "Follow builders and projects to see their updates here."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {saved ? (
              <Link href="/feed" className={quietButton}>
                Browse the feed
              </Link>
            ) : (
              <>
                <Link href="/cofounders" className={quietButton}>
                  Find builders
                </Link>
                <Link href="/explore" className={quietButton}>
                  Explore projects
                </Link>
              </>
            )}
          </div>
        </div>
      )}
      {(history.length > 1 || shown.next) && (
        <nav
          aria-label={saved ? "Saved posts pages" : "Following feed pages"}
          className="my-4 flex items-center justify-between gap-2"
        >
          <button
            className={quietButton}
            disabled={history.length === 1}
            onClick={() => setHistory(history.slice(0, -1))}
          >
            <PiArrowLeft />
            Previous
          </button>
          <span className="text-sm text-muted">Page {history.length}</span>
          <button
            className={quietButton}
            disabled={!shown.next}
            onClick={() => {
              if (shown.next) setHistory([...history, shown.next]);
            }}
          >
            Next
            <PiArrowRight />
          </button>
        </nav>
      )}
    </>
  );
}
