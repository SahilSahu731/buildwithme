import { redirect } from "next/navigation";
import { Explore } from "@/components/features/explore";
import { supabaseConfigured } from "@/lib/env";
import { liveIdentifier, ownedProject } from "@/lib/server/recruiting";
import { recordLink } from "@/lib/public-links";
export const metadata = { title: "Explore projects" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    project?: string;
    manage?: string;
    preview?: string;
  }>;
}) {
  const params = await searchParams;
  if (typeof params.project === "string" && params.project)
    redirect(recordLink("projects", params.project, params.preview === "1"));
  const id = typeof params.manage === "string" ? params.manage : undefined;
  const managed =
    id &&
    liveIdentifier.test(id) &&
    params.preview !== "1" &&
    supabaseConfigured
      ? await ownedProject(id)
      : null;
  return <Explore initialProject={id} managed={managed} />;
}
