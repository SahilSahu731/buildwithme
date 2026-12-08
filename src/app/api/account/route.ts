import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/request-origin";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(request: NextRequest) {
  const response = (body: { ok?: boolean; error?: string }, status: number) =>
    NextResponse.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!isSameOrigin(request))
    return response({ error: "Invalid request origin." }, 403);
  if (request.headers.get("x-confirm-account-deletion") !== "DELETE")
    return response({ error: "Type DELETE to confirm." }, 400);
  if (!supabaseConfigured)
    return response({ error: "Accounts are unavailable." }, 503);
  try {
    const client = await createClient();
    const { data, error: authError } = await client.auth.getUser();
    if (authError || !data.user)
      return response({ error: "Please sign in again." }, 401);
    const { error } = await client.rpc("delete_my_account", {
      confirmation: "DELETE",
    });
    if (error)
      return response(
        { error: "Your account could not be deleted. Please try again." },
        503,
      );
    // The identity has already been removed. Clear this browser's session as well.
    await client.auth.signOut({ scope: "local" }).catch(() => undefined);
    return response({ ok: true }, 200);
  } catch {
    return response({ error: "Account deletion is unavailable." }, 503);
  }
}
