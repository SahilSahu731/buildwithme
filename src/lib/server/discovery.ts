import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { profileFromRow, type ProfileRow } from "./rows";
import {
  roleWords,
  type BuilderDirectoryPage,
  type MatchingPreferences,
} from "../community";
export async function builderDirectory(
  client: SupabaseClient,
  matches = true,
  query = "",
  role = "Everyone",
  open = false,
  page = 1,
): Promise<BuilderDirectoryPage> {
  const { data, error } = await client
    .rpc("discovery_builders_page", {
      matches_only: matches,
      search_term: query,
      role_terms: roleWords[role] ?? [],
      open_only: open,
      page_offset: (page - 1) * 20,
    })
    .select(
      "*,matching:matching_preferences!matching_preferences_user_id_fkey(offers,wants,hours,timezone,available)",
    );
  if (error) throw error;
  const rows = data as (ProfileRow & {
    matching: MatchingPreferences | null;
  })[];
  const items = rows.slice(0, 20);
  return {
    profiles: items.map(profileFromRow),
    preferences: Object.fromEntries(
      items.flatMap((p) => (p.matching ? [[p.id, p.matching]] : [])),
    ),
    next: rows.length > 20,
  };
}
