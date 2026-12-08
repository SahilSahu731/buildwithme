"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PostCard } from "@/components/feed/feed";
import { builderHref } from "@/lib/community";
import type { Post, Profile, Project } from "@/lib/types";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { previewPost, type PublicPost } from "@/lib/recruiting";
import { recordLink } from "@/lib/public-links";

export function PublicPostPage({
  id,
  initial,
  preview,
  content,
}: {
  id: string;
  initial: PublicPost | null;
  preview: boolean;
  content?: { posts: Post[]; profiles: Profile[]; projects: Project[] } | null;
}) {
  const router = useRouter();
  const { data, demo, loading } = useWorkspace();
  const post = preview && demo ? previewPost(data, id) : initial;
  if (!post || data.safety?.blocked.some((b) => b.id === post.author.id))
    return (
      <p role="status">
        {loading
          ? "Loading update…"
          : preview
            ? "This preview update is unavailable in this browser."
            : "This update is unavailable."}
      </p>
    );
  const path = recordLink("posts", id, preview);
  const sources = preview ? data : content;
  const card = sources?.posts.find((p) => p.id === id);
  const interactive = !loading && (preview ? demo : !demo) && card && sources;
  if (interactive)
    return (
      <section className="mx-auto max-w-180">
        <Link href="/feed" className="text-sm text-muted hover:text-ink">
          Community feed
        </Link>
        <h1 className="mt-5 text-4xl font-medium tracking-[-0.03em]">
          Update from {post.author.name}
        </h1>
        <PostCard
          post={card}
          sources={sources}
          onProfile={(p) => router.push(builderHref(p.username, preview))}
          onChanged={() => {
            if (!preview) router.refresh();
          }}
        />
      </section>
    );
  return (
    <article className="mx-auto max-w-180">
      <Link href="/feed" className="text-sm text-muted hover:text-ink">
        Community feed
      </Link>
      <h1 className="mt-5 text-[38px] leading-[1.1] font-medium tracking-[-0.04em]">
        Update from {post.author.name}
      </h1>
      <p className="mt-2 text-sm text-muted">
        <Link href={builderHref(post.author.username, preview)}>
          @{post.author.username}
        </Link>{" "}
        · <time dateTime={post.createdAt}>{post.createdAt.slice(0, 10)}</time>
      </p>
      <p className="my-7 whitespace-pre-wrap break-words text-lg leading-8">
        {post.content}
      </p>
      {post.project && (
        <Link
          className="text-brand-text"
          href={recordLink("projects", post.project.id, preview)}
        >
          {post.project.name} →
        </Link>
      )}
      <div className="mt-6">
        {!loading && demo && !preview && (
          <Link
            href={`/login?next=${encodeURIComponent(path)}`}
            className="text-brand-text"
          >
            Sign in to reply or save this update
          </Link>
        )}
      </div>
    </article>
  );
}
