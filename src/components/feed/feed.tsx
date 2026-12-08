"use client";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  PiArrowRight as ArrowRight,
  PiCaretRight as CaretRight,
  PiBookmarkSimple as Bookmark,
  PiBookmarkSimpleFill as BookmarkFill,
  PiFlameFill as Flame,
  PiHeart as Heart,
  PiHeartFill as HeartFill,
  PiChatCircle as MessageCircle,
  PiDotsThree as MoreHorizontal,
  PiRocketLaunch as Rocket,
  PiPaperPlaneTilt as Send,
  PiLinkSimple as Share2,
  PiUsers as Users,
} from "react-icons/pi";
import { recordLink } from "@/lib/public-links";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { SafetyMenu } from "@/components/features/safety-menu";
import { Avatar } from "@/components/ui/avatar";
import { ProjectMark } from "@/components/ui/project-mark";
import { SlidingIndicator } from "@/components/ui/sliding-indicator";
import { ProfilePreview } from "@/components/ui/profile-preview";
import { Modal } from "@/components/ui/modal";
import { Composer } from "./composer";
import { relativeTime } from "@/lib/utils";
import type { Post, Profile, Project } from "@/lib/types";

import { FirstMatchingInvitation } from "../features/community-controls";
import { PostCollection } from "./post-collection";
import { ShipCard, ShipStrip, useStreak } from "../features/ship-ui";
import { previewShip } from "@/lib/ship";
import { categoryTint, postKindTint, tint } from "@/lib/tints";
import { PageHeader } from "@/components/ui/page";
import { PiPencilSimpleLineDuotone, PiTrashDuotone } from "react-icons/pi";

/**
 * The community feed. `embedded` drops the page header and width limit, for
 * Home, which brings its own intro.
 */
export function Feed({ embedded = false }: { embedded?: boolean } = {}) {
  const { data, me } = useWorkspace();
  const [tab, setTab] = useState("For you");
  const [sort, setSort] = useState("recent");
  const [profile, setProfile] = useState<Profile>();
  const tabsRef = useRef<HTMLDivElement>(null);
  const posts = data.posts
    .filter((p) => tab !== "Launches" || p.kind === "launch")
    .sort((a, b) =>
      sort === "popular"
        ? b.likes - a.likes
        : Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  // "For you" mixes in recent ships: one after every third post, newest first.
  const blocked = new Set(data.safety?.blocked.map((b) => b.id) ?? []);
  const ships =
    tab === "For you"
      ? previewShip(data)
          .goals.filter(
            (g) =>
              g.status === "shipped" &&
              g.doneAt &&
              g.userId !== me.id &&
              !blocked.has(g.userId),
          )
          .sort((a, b) => b.doneAt!.localeCompare(a.doneAt!))
          .slice(0, Math.floor(posts.length / 3))
      : [];
  const items = posts.flatMap((post, i) => {
    const goal = (i + 1) % 3 === 0 ? ships[(i + 1) / 3 - 1] : undefined;
    return goal
      ? [
          { key: post.id, post },
          { key: `ship-${goal.id}`, goal },
        ]
      : [{ key: post.id, post }];
  });
  return (
    <div className={embedded ? "min-w-0" : "mx-auto max-w-160"}>
      <section className="min-w-0" aria-label="Community feed">
        {!embedded && (
          <PageHeader
            eyebrow={new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            title="Work in progress,"
            faint="out loud."
            description="Build logs, launches and cofounder calls from people shipping this week. Post yours: someone here has hit the same wall."
            className="!mb-8"
          />
        )}
        {embedded && (
          <h2 className="m-0 mb-4 text-[19px] font-medium tracking-[-0.03em]">
            Work in progress, <span className="text-faint">out loud.</span>
          </h2>
        )}
        <FirstMatchingInvitation />
        <Composer />
        <ShipStrip />
        <div className="mb-4 mt-9 flex min-w-0 items-center justify-between gap-2">
          <div
            ref={tabsRef}
            className="relative flex gap-0.5 rounded-xl bg-surface p-1 shadow-card"
            role="tablist"
            aria-label="Feed filter"
          >
            <SlidingIndicator
              container={tabsRef}
              selector='[aria-selected="true"]'
              className="rounded-lg bg-surface-active shadow-[inset_0_1px_0_#ffffff12,0_2px_6px_-1px_#00000099]"
            />
            {["For you", "Following", "Launches"].map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                className="relative whitespace-nowrap rounded-lg bg-transparent px-3.5 py-1.5 text-[13.5px] text-muted transition-colors hover:text-ink aria-selected:text-ink max-[390px]:px-2.5"
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <Select
            look="quiet"
            aria-label="Sort posts"
            value={sort}
            onChange={setSort}
            options={[
              { value: "recent", label: "Latest" },
              { value: "popular", label: "Popular" },
            ]}
          />
        </div>
        <div className="stagger grid grid-cols-[minmax(0,1fr)] gap-3">
          {tab === "Following" ? (
            <PostCollection
              collection="following"
              key={sort}
              sort={sort}
              onProfile={setProfile}
            />
          ) : (
            items.map((item) =>
              "goal" in item && item.goal ? (
                <ShipCard
                  key={item.key}
                  goal={item.goal}
                  onProfile={setProfile}
                />
              ) : (
                "post" in item &&
                item.post && (
                  <PostCard
                    key={item.key}
                    post={item.post}
                    onProfile={setProfile}
                  />
                )
              ),
            )
          )}
          {tab !== "Following" && !posts.length && (
            <div className="flex flex-col items-center rounded-2xl bg-surface px-7 py-14 text-center text-muted shadow-card">
              <Rocket size={26} className="text-faint" />
              <h3 className="mb-2 mt-4 font-display text-[24px] font-medium tracking-[-0.035em] text-ink">
                It&rsquo;s quiet. Be the first noise.
              </h3>
              <p className="mx-0 mb-5.5 mt-0 max-w-90 text-[15px] leading-[1.7]">
                Share what you shipped today, even if it&rsquo;s small. Small
                and shipped beats big and someday.
              </p>
              <Link
                href="/cofounders"
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-medium text-primary-ink transition-colors hover:bg-primary-hover"
              >
                Find builders
                <ArrowRight size={18} />
              </Link>
            </div>
          )}
        </div>
      </section>
      <ProfilePreview profile={profile} onClose={() => setProfile(undefined)} />
    </div>
  );
}

export function PostCard({
  post,
  onProfile,
  sources,
  onChanged,
}: {
  post: Post;
  onProfile: (p: Profile) => void;
  sources?: { profiles: Profile[]; projects: Project[] };
  onChanged?: () => void;
}) {
  const {
    data,
    me,
    demo,
    toggleLike,
    toggleBookmark,
    addComment,
    updatePost,
    deletePost,
    notify,
  } = useWorkspace();
  const [comments, setComments] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content);
  const [deleting, setDeleting] = useState(false);
  const profiles = sources?.profiles ?? data.profiles;
  const author = profiles.find((p) => p.id === post.authorId);
  const project = (sources?.projects ?? data.projects).find(
    (p) => p.id === post.projectId,
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    const ok = await addComment(post.id, comment);
    if (ok) {
      setComment("");
      onChanged?.();
    }
    setBusy(false);
  }
  async function share() {
    const url = window.location.origin + recordLink("posts", post.id, demo);
    try {
      await navigator.clipboard.writeText(url);
      notify("Link copied.");
    } catch {
      notify("You can share this post using the URL in your browser.");
    }
  }
  const like = () =>
    void toggleLike(post.id).then((ok) => {
      if (ok) onChanged?.();
    });
  const authorStreak = useStreak(post.authorId);
  const kindHue = tint[postKindTint[post.kind]];
  const projectHue = project ? tint[categoryTint(project.category)] : undefined;
  return (
    <article
      style={{ "--spot": kindHue.spot } as React.CSSProperties}
      className="spotlight lift min-w-0 scroll-mt-24 rounded-2xl bg-surface px-6 pb-2.5 pt-5.5 shadow-card max-[760px]:px-4 max-[760px]:pt-4"
      id={`post-${post.id}`}
    >
      <div className="mb-3.5 flex items-center gap-3">
        <button
          className="flex rounded-lg bg-transparent p-0"
          aria-label={`View ${author?.name || "builder"}'s profile`}
          onClick={() => author && onProfile(author)}
        >
          <Avatar profile={author} size={40} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              className="truncate bg-transparent p-0 text-[15px] font-medium text-ink hover:underline"
              onClick={() => author && onProfile(author)}
            >
              {author?.name || "Builder"}
            </button>
            {authorStreak > 1 && (
              <span
                title={`${authorStreak}-week shipping streak`}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gold-soft px-1.5 py-px max-[480px]:hidden text-[11px] font-medium tabular-nums text-gold-text ring-1 ring-inset ring-gold-line"
              >
                <Flame size={11} />
                {authorStreak}
                <span className="sr-only"> week streak</span>
              </span>
            )}
            <span className="truncate text-[13px] text-faint max-[1200px]:hidden">
              @{author?.username || "builder"}
            </span>
            <span
              className="whitespace-nowrap text-[13px] text-faint"
              suppressHydrationWarning
            >
              · {relativeTime(post.createdAt)}
            </span>
          </div>
          <span className="mt-0.5 block truncate text-[12.5px] text-muted">
            {author?.role || "Builder"}
          </span>
        </div>
        {post.kind === "launch" ? (
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${kindHue.chip}`}
          >
            <Rocket size={13} />
            <span className="max-[390px]:sr-only">Launched</span>
          </span>
        ) : post.kind === "looking" ? (
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${kindHue.chip}`}
          >
            <Users size={13} />
            <span className="max-[760px]:hidden">Looking for a cofounder</span>
            <span className="hidden max-[760px]:inline">Cofounder</span>
          </span>
        ) : null}
        <SafetyMenu kind="post" targetId={post.id} ownerId={post.authorId} />
        {post.authorId === me.id && (
          <button
            data-ui="icon-button"
            className="inline-flex size-9 items-center justify-center rounded-lg bg-transparent text-muted transition-colors hover:bg-surface-hover hover:text-ink"
            aria-label="Manage your update"
            onClick={() => {
              setDraft(post.content);
              setDeleting(false);
              setEditing(true);
            }}
          >
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>
      <div
        className="wrap-anywhere whitespace-pre-line text-[15.5px] leading-[1.7] text-text [&_p:last-child]:mb-4 [&_p]:mx-0 [&_p]:mb-3 [&_p]:mt-0"
        onDoubleClick={() => !post.liked && like()}
      >
        {post.content.split("\n\n").map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
      {project && (
        <Link
          href={recordLink("projects", project.id, demo)}
          className="group/project relative mb-3 flex items-center gap-3.5 overflow-hidden rounded-xl bg-canvas/60 p-3 transition-colors hover:bg-surface-hover"
        >
          <span
            aria-hidden="true"
            className={`absolute inset-y-3 left-0 w-0.75 rounded-r-full ${projectHue?.solid}`}
          />
          <ProjectMark project={project} size={44} />
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-[14.5px] font-medium">
              {project.name}
            </strong>
            <small className="mt-0.5 block truncate text-[13px] text-muted">
              {project.tagline}
            </small>
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[11px] ${projectHue?.chip}`}
              >
                {project.category}
              </span>
              {project.tags[0] && (
                <span className="inline-block rounded-full px-2 py-0.5 text-[11px] text-muted bg-surface-raised">
                  {project.tags[0]}
                </span>
              )}
            </span>
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg text-faint transition-[color,transform] group-hover/project:translate-x-0.5 group-hover/project:text-ink motion-reduce:transition-none">
            <CaretRight size={16} />
          </span>
        </Link>
      )}
      <div className="-mx-2 flex items-center gap-1 text-[13px] text-muted">
        <button
          className={`group/act flex min-h-9 items-center gap-1 rounded-lg bg-transparent pl-1 pr-2.5 transition-colors hover:bg-rose-soft hover:text-rose-text ${post.liked ? "text-rose-text" : ""}`}
          aria-label={`${post.liked ? "Unlike" : "Like"} post, ${post.likes} likes`}
          aria-pressed={post.liked}
          onClick={like}
        >
          <span className="grid size-8 place-items-center">
            {post.liked ? (
              <HeartFill
                size={19}
                className="animate-[rise_380ms_cubic-bezier(0.34,1.56,0.64,1)_both] motion-reduce:animate-none"
              />
            ) : (
              <Heart size={19} />
            )}
          </span>
          <span className="tabular-nums">{post.likes}</span>
        </button>
        <button
          className={`group/act flex min-h-9 items-center gap-1 rounded-lg bg-transparent pl-1 pr-2.5 transition-colors hover:bg-azure-soft hover:text-azure-text ${comments ? "text-azure-text" : ""}`}
          onClick={() => setComments(!comments)}
          aria-expanded={comments}
        >
          <span className="grid size-8 place-items-center">
            <MessageCircle size={19} />
          </span>
          <span className="tabular-nums">{post.comments.length}</span>
          <span className="sr-only">Comments</span>
        </button>
        <button
          className="group/act flex min-h-9 items-center gap-1 rounded-lg bg-transparent pl-1 pr-2.5 transition-colors hover:bg-mint-soft hover:text-mint-text"
          onClick={share}
          aria-label="Copy link to post"
        >
          <span className="grid size-8 place-items-center">
            <Share2 size={18} />
          </span>
          <span className="max-[760px]:hidden">Share</span>
        </button>
        <button
          className={`group/act ml-auto flex min-h-9 items-center rounded-lg bg-transparent px-0.5 transition-colors hover:bg-gold-soft hover:text-gold-text ${post.bookmarked ? "text-gold-text" : ""}`}
          aria-label={post.bookmarked ? "Remove bookmark" : "Bookmark post"}
          aria-pressed={post.bookmarked}
          onClick={() =>
            void toggleBookmark(post.id).then((ok) => {
              if (ok) onChanged?.();
            })
          }
        >
          <span className="grid size-8 place-items-center">
            {post.bookmarked ? (
              <BookmarkFill size={19} />
            ) : (
              <Bookmark size={19} />
            )}
          </span>
        </button>
      </div>
      <Modal
        open={editing}
        onClose={() => !busy && setEditing(false)}
        title={deleting ? "Delete this update?" : "Edit post"}
        icon={
          deleting ? (
            <PiTrashDuotone size={20} />
          ) : (
            <PiPencilSimpleLineDuotone size={20} />
          )
        }
        tone={deleting ? "rose" : "azure"}
        description={
          deleting
            ? "The update and its comments will be removed. This cannot be undone."
            : "Update your post."
        }
      >
        {deleting ? (
          <div className="flex items-center justify-end gap-3 pt-2.5">
            <button
              data-ui="button button-secondary"
              className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-surface-raised text-ink shadow-card hover:bg-surface-hover"
              disabled={busy}
              onClick={() => setDeleting(false)}
            >
              Keep it
            </button>
            <button
              data-ui="button button-danger"
              className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-danger-bg text-danger-text enabled:hover:bg-danger-hover"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const ok = await deletePost(post.id);
                setBusy(false);
                if (ok) {
                  setEditing(false);
                  onChanged?.();
                }
              }}
            >
              {busy ? "Deleting…" : "Delete update"}
            </button>
          </div>
        ) : (
          <form
            className="grid gap-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const ok = await updatePost(post.id, draft);
              setBusy(false);
              if (ok) {
                setEditing(false);
                onChanged?.();
              }
            }}
          >
            <textarea
              data-ui="input"
              className="w-full min-w-0 py-3 px-4 min-h-11.5 bg-surface-raised rounded-xl text-[16px] text-ink placeholder:text-faint transition-colors focus:bg-surface-hover [textarea]:resize-y [textarea]:leading-[1.7]"
              aria-label="Edit your update"
              rows={6}
              maxLength={3000}
              required
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="flex items-center justify-end gap-3 pt-2.5">
              <button
                data-ui="button button-ghost"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-transparent text-muted enabled:hover:bg-surface enabled:hover:text-ink"
                type="button"
                onClick={() => setDeleting(true)}
              >
                Delete update
              </button>
              <button
                data-ui="button button-primary"
                className="inline-flex items-center justify-center gap-2 min-h-9.5 py-2 px-4 rounded-lg text-[14px] font-medium leading-[1.4] whitespace-nowrap [transition:background_0.15s,color_0.15s,border-color_0.15s] bg-primary text-primary-ink enabled:hover:bg-primary-hover"
                disabled={busy || !draft.trim()}
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </Modal>
      {comments && (
        <div className="mt-1 border-t border-border pb-3 pt-4">
          {post.comments.map((c) => {
            const p = profiles.find((p) => p.id === c.authorId);
            return (
              <div className="mb-3 flex gap-2.5" key={c.id}>
                <Avatar profile={p} size={30} />
                <div className="min-w-0 flex-1 rounded-xl bg-surface-raised px-3.5 py-2.5">
                  <strong className="text-[13.5px] font-medium">
                    {p?.name || "Builder"}
                    <small
                      className="ml-2 text-[11.5px] font-normal text-faint"
                      suppressHydrationWarning
                    >
                      {relativeTime(c.createdAt)}
                    </small>
                  </strong>
                  <p className="m-0 mt-0.5 wrap-anywhere text-[14.5px] leading-[1.6] text-text">
                    {c.content}
                  </p>
                </div>
                <SafetyMenu
                  kind="comment"
                  targetId={c.id}
                  ownerId={c.authorId}
                />
              </div>
            );
          })}
          <form className="flex items-center gap-2.5" onSubmit={submit}>
            <Avatar profile={me} size={30} />
            <div className="flex min-w-0 flex-1 items-center rounded-xl bg-surface-raised pl-3.5 pr-1 transition-colors">
              <input
                className="min-h-10 w-full min-w-0 border-0 bg-transparent text-[14px] text-ink outline-none! placeholder:text-faint"
                value={comment}
                maxLength={1200}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment…"
                aria-label="Write a comment"
              />
              <button
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-brand-ink transition-colors hover:bg-brand-hover disabled:bg-transparent disabled:text-faint"
                aria-label="Send comment"
                disabled={busy || !comment.trim()}
              >
                <Send size={15} />
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}
