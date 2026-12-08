import { publicMetadataBase } from "@/lib/server/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicPostPage } from "@/components/features/public-post";
import { makeDemoData } from "@/lib/demo-data";
import { supabaseConfigured } from "@/lib/env";
import { previewPost } from "@/lib/recruiting";
import {
  liveIdentifier,
  publicPost,
  signedPostContent,
} from "@/lib/server/recruiting";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
};
async function load({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const sample = previewPost(makeDemoData(), id);
  const preview =
    !!sample ||
    (liveIdentifier.test(id) && (!supabaseConfigured || query.preview === "1"));
  if (!preview && !liveIdentifier.test(id)) notFound();
  const post = preview ? sample : await publicPost(id);
  if (!preview && !post) notFound();
  return { id, post, preview };
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, preview, post } = await load(props);
  const title = post ? `Update from ${post.author.name}` : "Preview update";
  const description = post?.content.slice(0, 180) ?? "Community build update.";
  return {
    title,
    description,
    metadataBase: await publicMetadataBase(),
    robots: preview ? { index: false, follow: false } : undefined,
    alternates: preview
      ? undefined
      : { canonical: "/posts/" + encodeURIComponent(id) },
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}
export default async function Page(props: Props) {
  const { id, post, preview } = await load(props);
  const content = preview ? null : await signedPostContent(id);
  return (
    <PublicPostPage
      id={id}
      initial={post}
      preview={preview}
      content={content}
    />
  );
}
