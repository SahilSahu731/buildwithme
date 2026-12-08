import { publicMetadataBase } from "@/lib/server/metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectPage } from "@/components/features/public-project";
import { previewProject } from "@/lib/recruiting";
import { makeDemoData } from "@/lib/demo-data";
import { supabaseConfigured } from "@/lib/env";
import { liveIdentifier, publicProject } from "@/lib/server/recruiting";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string; page?: string; role?: string }>;
};
async function load({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(query.page ?? "1", 10) || 1),
  );
  const sample = previewProject(makeDemoData(), id, "");
  const preview =
    !!sample ||
    (liveIdentifier.test(id) && (!supabaseConfigured || query.preview === "1"));
  if (!preview && !liveIdentifier.test(id)) notFound();
  const project = preview ? null : await publicProject(id, page);
  if (!preview && !project) notFound();
  return {
    id,
    page,
    project,
    preview,
    sample,
    roleIntent: typeof query.role === "string" ? query.role : undefined,
  };
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, preview, project, sample } = await load(props);
  const title = project?.name ?? sample?.name ?? "Preview project";
  const description =
    project?.tagline ??
    sample?.tagline ??
    "Project details, open roles and build log.";
  return {
    title,
    description,
    metadataBase: await publicMetadataBase(),
    robots: preview ? { index: false, follow: false } : undefined,
    alternates: preview
      ? undefined
      : { canonical: "/projects/" + encodeURIComponent(id) },
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}
export default async function Page(props: Props) {
  const { id, page, project, preview, sample, roleIntent } = await load(props);
  return (
    <ProjectPage
      id={id}
      initial={project ?? sample}
      preview={preview}
      page={page}
      roleIntent={roleIntent}
    />
  );
}
