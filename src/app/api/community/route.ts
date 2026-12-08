import { NextResponse } from "next/server";
import { builderDirectory } from "@/lib/server/discovery";
import { profileFromRow, type ProfileRow } from "@/lib/server/rows";
import { z } from "zod";
import {
  communityAction,
  type Community,
  type MatchingPreferences,
} from "@/lib/community";
import { supabaseConfigured } from "@/lib/env";
import { isSameOrigin } from "@/lib/request-origin";
import { createClient } from "@/lib/supabase/server";

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
const failure = (error: string, status: number) => reply({ error }, status);
async function handle(request?: Request) {
  if (request && !isSameOrigin(request))
    return failure("Invalid request origin.", 403);
  if (!supabaseConfigured)
    return failure("Please sign in to manage discovery preferences.", 503);
  try {
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return failure("Please sign in.", 401);
    if (!request) {
      // A member may follow more items than the API's default page size.
      async function pages<T>(table: string, columns: string, order: string) {
        const rows: T[] = [];
        const size = 250;
        for (let from = 0; ; from += size) {
          const query = client
            .from(table)
            .select(columns)
            .order(order)
            .eq("user_id", user!.id);
          const { data, error } = await query.range(from, from + size - 1);
          if (error) throw error;
          rows.push(...(data as unknown as T[]));
          if (data.length < size) return rows;
        }
      }
      const [prefs, selections, builders, projects, directory] =
        await Promise.all([
          pages<
            MatchingPreferences & { user_id: string; person: ProfileRow | null }
          >(
            "matching_preferences",
            "user_id,offers,wants,hours,timezone,available,person:profiles!matching_preferences_user_id_fkey(*)",
            "user_id",
          ),
          pages<{
            builder_id: string;
            selection: "pass" | "shortlist";
            person:
              | (ProfileRow & { matching: MatchingPreferences | null })
              | null;
          }>(
            "builder_selections",
            "builder_id,selection,person:profiles!builder_selections_builder_id_fkey(*,matching:matching_preferences!matching_preferences_user_id_fkey(offers,wants,hours,timezone,available))",
            "builder_id",
          ),
          pages<{ builder_id: string }>(
            "builder_follows",
            "builder_id",
            "builder_id",
          ),
          pages<{ project_id: string }>(
            "project_follows",
            "project_id",
            "project_id",
          ),
          builderDirectory(client),
        ]);
      const profiles = new Map<string, ProfileRow>();
      for (const row of [...prefs, ...selections])
        if (row.person) profiles.set(row.person.id, row.person);
      const data: Community = {
        profiles: [...profiles.values()]
          .map(profileFromRow)
          .concat(directory.profiles),
        preferences: {
          ...Object.fromEntries(
            selections.flatMap((s) =>
              s.person?.matching ? [[s.builder_id, s.person.matching]] : [],
            ),
          ),
          ...directory.preferences,
          ...Object.fromEntries(
            prefs.map(
              ({ user_id, offers, wants, hours, timezone, available }) => [
                user_id,
                { offers, wants, hours, timezone, available },
              ],
            ),
          ),
        },
        selections: Object.fromEntries(
          selections.map((s) => [s.builder_id, s.selection]),
        ),
        builders: builders.map((b) => b.builder_id),
        projects: projects.map((p) => p.project_id),
      };
      return reply(data);
    }
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return failure("Expected JSON.", 415);
    const reader = request.body?.getReader();
    if (!reader) return failure("Missing request body.", 400);
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 8192) {
        await reader.cancel();
        return failure("Request is too large.", 413);
      }
      chunks.push(value);
    }
    let body: unknown;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return failure("Invalid JSON.", 400);
    }
    const input = communityAction.safeParse(body);
    if (!input.success)
      return failure("Check your discovery preferences.", 400);
    const change = input.data;
    if (
      change.action !== "preferences" &&
      !z.uuid().safeParse(change.id).success
    )
      return failure("Invalid target.", 400);
    let result;
    if (change.action === "preferences") {
      result = await client
        .from("matching_preferences")
        .upsert(
          { user_id: user.id, ...change.preferences },
          { onConflict: "user_id" },
        );
    } else if (change.action === "select") {
      const target = { user_id: user.id, builder_id: change.id };
      result = change.value
        ? await client
            .from("builder_selections")
            .upsert(
              { ...target, selection: change.value },
              { onConflict: "user_id,builder_id" },
            )
        : await client.from("builder_selections").delete().match(target);
    } else {
      const isBuilder = change.kind === "builder";
      const column = isBuilder ? "builder_id" : "project_id";
      const table = isBuilder ? "builder_follows" : "project_follows";
      const target = { user_id: user.id, [column]: change.id };
      result = change.value
        ? await client.from(table).upsert(target, {
            onConflict: `user_id,${column}`,
            ignoreDuplicates: true,
          })
        : await client.from(table).delete().match(target);
    }
    if (result.error)
      return failure(
        "Couldn't save this change. Check that the builder or project is still available.",
        400,
      );
    return reply({ ok: true });
  } catch {
    return failure("Discovery is unavailable. Please try again.", 503);
  }
}
export function GET() {
  return handle();
}
export function POST(request: Request) {
  return handle(request);
}
