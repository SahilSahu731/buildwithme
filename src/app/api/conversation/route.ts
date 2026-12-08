import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateWorkspace,
  privateHeaders as headers,
} from "@/lib/server/workspace-http";
import {
  conversationFromRow,
  profileFromRow,
  type ConversationRow,
  type ProfileRow,
} from "@/lib/server/rows";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = params.get("id"),
    peer = params.get("peer");
  if (Boolean(id) === Boolean(peer) || !z.uuid().safeParse(id || peer).success)
    return NextResponse.json(
      { error: "Invalid conversation." },
      { status: 400, headers },
    );
  try {
    const auth = await authenticateWorkspace();
    if (auth.response) return auth.response;
    let query = auth.client
      .from("conversations")
      .select(
        "id,conversation_members(user_id,profile:profiles(*)),messages(*)",
      )
      .order("created_at", { referencedTable: "messages", ascending: false })
      .limit(100, { referencedTable: "messages" });
    if (id) query = query.eq("id", id);
    else {
      const [low, high] = [auth.userId, peer!].sort();
      query = query.eq("participant_low", low).eq("participant_high", high);
    }
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    if (!data)
      return NextResponse.json(
        { error: "This conversation is unavailable." },
        { status: 404, headers },
      );
    const row = data as unknown as Omit<
      ConversationRow,
      "conversation_members"
    > & {
      conversation_members: { user_id: string; profile: ProfileRow | null }[];
    };
    const profiles = row.conversation_members.flatMap((member) =>
      member.profile ? [profileFromRow(member.profile)] : [],
    );
    return NextResponse.json(
      { conversation: conversationFromRow(row), profiles },
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "Couldn’t load this conversation." },
      { status: 503, headers },
    );
  }
}
