import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/env";

export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
};
export async function authenticateWorkspace() {
  if (!supabaseConfigured)
    return {
      response: NextResponse.json(
        { error: "Connect Supabase to use the live workspace." },
        { status: 503, headers: privateHeaders },
      ),
    };
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user)
    return {
      response: NextResponse.json(
        { error: "Please sign in to continue." },
        { status: 401, headers: privateHeaders },
      ),
    };
  return { client, userId: data.user.id };
}
