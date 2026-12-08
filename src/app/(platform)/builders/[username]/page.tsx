import { publicMetadataBase } from "@/lib/server/metadata";
import { profileFor, builderPortfolio } from "@/lib/server/public-builder";
import { builderHref } from "@/lib/community";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/env";

import { PublicBuilder } from "@/components/features/public-builder";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ preview?: string; page?: string }>;
};
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { username } = await params;
  const query = await searchParams;
  const preview = query.preview === "1" || !supabaseConfigured;
  if (!/^[a-z0-9_]{3,40}$/.test(username))
    return { title: "Builder not found" };
  const profile = await profileFor(username, preview);
  const title = profile
    ? `${profile.name} (@${profile.username})`
    : `@${username}`;
  const description =
    profile?.bio.slice(0, 160) || "Builder projects and skills on BuildWithMe.";
  return {
    title,
    description,
    metadataBase: await publicMetadataBase(),
    openGraph: {
      title,
      description,
      type: "profile",
      images: [
        {
          url: `${builderHref(username)}/share${preview ? "?preview=1" : ""}`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: { card: "summary_large_image", title, description },
    robots: preview ? { index: false, follow: false } : undefined,
  };
}
export default async function BuilderPage({ params, searchParams }: Props) {
  const { username } = await params;
  if (!/^[a-z0-9_]{3,40}$/.test(username)) notFound();
  const query = await searchParams;
  const preview = query.preview === "1" || !supabaseConfigured;
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(query.page || "1", 10) || 1),
  );
  const profile = await profileFor(username, preview);
  if (!profile && (!preview || query.preview !== "1")) notFound();
  const { projects, hasNext } =
    profile && !preview
      ? await builderPortfolio(await createClient(), profile.id, page)
      : { projects: [], hasNext: false };
  return (
    <PublicBuilder
      username={username}
      initialProfile={profile}
      projects={projects}
      preview={preview}
      page={page}
      hasNext={hasNext}
    />
  );
}
