import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, weekOf, type ShipAction, type ShipState } from "@/lib/ship";
import { liveIdentifier } from "./recruiting";

export async function runShipAction(
  client: SupabaseClient,
  change: ShipAction,
) {
  const ids = [
    "goalId" in change ? change.goalId : undefined,
    "sprintId" in change ? change.sprintId : undefined,
    "projectId" in change ? change.projectId : undefined,
    "partnerId" in change ? change.partnerId : undefined,
  ].filter((value): value is string => !!value);
  if (ids.some((value) => !liveIdentifier.test(value)))
    throw new Error("Invalid record identifier.");
  const result = await (() => {
    switch (change.type) {
      case "addGoal":
        return client.rpc("add_ship_goal", {
          goal_text: change.text,
          project: change.projectId ?? null,
          sprint: change.sprintId ?? null,
        });
      case "setGoal":
        return client.rpc("set_ship_goal", {
          target: change.goalId,
          new_status: change.status,
          proof: change.proofUrl || null,
        });
      case "deleteGoal":
        return client.rpc("delete_ship_goal", { target: change.goalId });
      case "cheer":
        return client.rpc("toggle_ship_cheer", { target: change.goalId });
      case "inviteSprint":
        return client.rpc("invite_sprint", {
          partner: change.partnerId,
          sprint_title: change.title,
          sprint_pitch: change.pitch,
        });
      case "answerSprint":
        return client.rpc("answer_sprint", {
          target: change.sprintId,
          accept: change.accept,
        });
      case "completeSprint":
        return client.rpc("complete_sprint", { target: change.sprintId });
    }
  })();
  if (result.error) {
    if (result.error.code === "P0001")
      throw new Error("You're moving fast. Please wait a minute.");
    // The database's own messages for these codes are written for people.
    if (result.error.code === "22023" || result.error.code === "42501")
      throw new Error(result.error.message);
    throw new Error("Could not save that. Please try again.");
  }
}

type GoalRow = {
  id: string;
  user_id: string;
  project_id: string | null;
  sprint_id: string | null;
  week: string;
  text: string;
  status: ShipState["goals"][number]["status"];
  proof_url: string | null;
  created_at: string;
  done_at: string | null;
};
type SprintRow = {
  id: string;
  owner_id: string;
  partner_id: string;
  title: string;
  pitch: string;
  status: ShipState["sprints"][number]["status"];
  starts_on: string | null;
  ends_on: string | null;
  conversation_id: string | null;
  created_at: string;
};

/** The last twelve weeks of shipping, their cheers, and visible sprints. */
export async function loadShipping(
  client: SupabaseClient,
  userId: string,
): Promise<ShipState> {
  const since = addDays(weekOf(), -7 * 11);
  const [goals, sprints] = await Promise.all([
    client
      .from("ship_goals")
      .select("*")
      .gte("week", since)
      .order("created_at", { ascending: false })
      .limit(1500),
    client
      .from("sprints")
      .select("*")
      .or(
        `owner_id.eq.${userId},partner_id.eq.${userId},status.in.(active,completed)`,
      )
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (goals.error || sprints.error)
    throw new Error(
      "Ship week is unavailable. Check that the database migration has been applied.",
    );
  const goalRows = goals.data as GoalRow[];
  const shipped = goalRows
    .filter((g) => g.status === "shipped")
    .map((g) => g.id);
  const cheers = shipped.length
    ? await client
        .from("ship_cheers")
        .select("goal_id,user_id")
        .in("goal_id", shipped.slice(0, 500))
        .limit(4000)
    : { data: [], error: null };
  if (cheers.error) throw new Error("Could not load cheers.");
  return {
    goals: goalRows.map((g) => ({
      id: g.id,
      userId: g.user_id,
      projectId: g.project_id,
      sprintId: g.sprint_id,
      week: g.week,
      text: g.text,
      status: g.status,
      proofUrl: g.proof_url,
      createdAt: g.created_at,
      doneAt: g.done_at,
    })),
    cheers: (cheers.data as { goal_id: string; user_id: string }[]).map(
      (c) => ({ goalId: c.goal_id, userId: c.user_id }),
    ),
    sprints: (sprints.data as SprintRow[]).map((s) => ({
      id: s.id,
      ownerId: s.owner_id,
      partnerId: s.partner_id,
      title: s.title,
      pitch: s.pitch,
      status: s.status,
      startsOn: s.starts_on,
      endsOn: s.ends_on,
      conversationId: s.conversation_id,
      createdAt: s.created_at,
    })),
  };
}
