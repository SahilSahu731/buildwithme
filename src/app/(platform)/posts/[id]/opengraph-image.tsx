import { makeDemoData } from "@/lib/demo-data";
import { supabaseConfigured } from "@/lib/env";
import { previewPost } from "@/lib/recruiting";
import { liveIdentifier, publicPost } from "@/lib/server/recruiting";
import { shareCard } from "@/lib/server/share-card";

export const alt = "Builder update on BuildWithMe";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post =
    previewPost(makeDemoData(), id) ??
    (supabaseConfigured && liveIdentifier.test(id)
      ? await publicPost(id)
      : null);
  return shareCard(
    post?.project?.name ??
      (post ? `Update from ${post.author.name}` : "BuildWithMe"),
    post?.content ?? "Progress from the builder community.",
    "Build update",
  );
}
