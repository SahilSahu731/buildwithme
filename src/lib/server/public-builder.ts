import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  portfolioPageSize,
  type PortfolioProject,
  type PortfolioPage,
} from "../portfolio";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { profileFromRow, type ProfileRow } from "./rows";
import { demoProfiles } from "@/lib/demo-data";
export const profileFor = cache(async (username: string, preview: boolean) => {
  if (preview) return demoProfiles.find((p) => p.username === username);
  const client = await createClient();
  const { data, error } = await client
    .from("profiles")
    .select(
      "id,username,name,role,bio,location,avatar_url,skills,looking_for,availability,website,github",
    )
    .eq("username", username)
    .maybeSingle();
  if (error) throw new Error("Couldn't load the builder profile.");
  return data ? profileFromRow(data as ProfileRow) : undefined;
});

export async function builderPortfolio(
  client: SupabaseClient,
  userId: string,
  page: number,
): Promise<PortfolioPage> {
  const { data, error } = await client
    .rpc("builder_projects_page", {
      builder: userId,
      page_offset: (page - 1) * portfolioPageSize,
    })
    .select(
      "id,name,category,tagline,owner_id,members:project_members(user_id,role_title)",
    )
    .eq("members.user_id", userId);
  if (error) throw new Error("Couldn't load this portfolio.");
  const rows = data as (Omit<PortfolioProject, "credit"> & {
    owner_id: string;
    members: { role_title: string }[];
  })[];
  return {
    projects: rows
      .slice(0, portfolioPageSize)
      .map(({ owner_id, members, ...p }) => ({
        ...p,
        credit:
          owner_id === userId
            ? "Maker"
            : (members[0]?.role_title ?? "Contributor"),
      })),
    hasNext: rows.length > portfolioPageSize,
  };
}
