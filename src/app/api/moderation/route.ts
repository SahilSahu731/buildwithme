import { NextResponse } from "next/server";
import {
  authenticateWorkspace,
  privateHeaders as headers,
} from "@/lib/server/workspace-http";
import type { SafetyState } from "@/lib/safety";

export async function GET() {
  try {
    const auth = await authenticateWorkspace();
    if (auth.response) return auth.response;
    const { data, error } = await auth.client.rpc("safety_summary", {
      include_queue: true,
    });
    if (error) throw new Error();
    const state = data as SafetyState;
    if (!state.moderator)
      return NextResponse.json(
        { error: "Moderator access required." },
        { status: 403, headers },
      );
    return NextResponse.json({ reports: state.reports }, { headers });
  } catch {
    return NextResponse.json(
      { error: "Could not load the review queue." },
      { status: 503, headers },
    );
  }
}
