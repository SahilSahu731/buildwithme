import { NextRequest } from "next/server";
import { profileFor } from "@/lib/server/public-builder";
import { shareCard } from "@/lib/server/share-card";
import { supabaseConfigured } from "@/lib/env";
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  if (!/^[a-z0-9_]{3,40}$/.test(username))
    return new Response(null, { status: 404 });
  const preview =
    !supabaseConfigured || request.nextUrl.searchParams.get("preview") === "1";
  const profile = await profileFor(username, preview);
  if (!profile && !preview) return new Response(null, { status: 404 });
  const response = await shareCard(
    profile?.name ?? `@${username}`,
    profile?.bio || "Projects and skills in the builder community.",
    "Builder portfolio",
  );
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
