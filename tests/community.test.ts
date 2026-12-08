import { describe, it, expect } from "vitest";
import {
  communitySchema,
  conversationLink,
  emptyCommunity,
  followsPost,
  matchReasons,
  previewCommunity,
  updateCommunity,
} from "@/lib/community";
import { previewPortfolio } from "@/lib/portfolio";
import { demoProfiles, makeDemoData } from "@/lib/demo-data";
const mine = {
  offers: ["React"],
  wants: ["UX design"],
  hours: 8,
  timezone: "Asia/Kolkata",
  available: true,
};
describe("cofounder discovery and independent follows", () => {
  it("explains complementary skills on both sides, time and weekly commitment", () => {
    const match = matchReasons(mine, {
      ...mine,
      offers: ["Product designer"],
      wants: ["Technical co-founder"],
    });
    expect(match.reasons).toEqual([
      "Offers Product designer",
      "Looking for your React skills",
      "Similar weekly commitment (8h)",
      "Same time zone",
    ]);
    expect(match.score).toBeGreaterThan(
      matchReasons(mine, { ...mine, offers: ["Writing"], wants: ["Sales"] })
        .score,
    );
    expect(matchReasons(undefined, mine)).toEqual({ score: 0, reasons: [] });
  });
  it("keeps shortlist/pass mutually exclusive and supports undo and JSON persistence", () => {
    let data = previewCommunity(demoProfiles, "demo-me");
    expect(data.preferences["demo-me"]).toBeUndefined();
    data = updateCommunity(data, "demo-me", {
      action: "preferences",
      preferences: mine,
    });
    data = updateCommunity(data, "demo-me", {
      action: "select",
      id: "arjun",
      value: "pass",
    });
    data = updateCommunity(data, "demo-me", {
      action: "select",
      id: "arjun",
      value: "shortlist",
    });
    expect(
      communitySchema.parse(JSON.parse(JSON.stringify(data))).selections,
    ).toEqual({ arjun: "shortlist" });
    expect(
      updateCommunity(data, "demo-me", {
        action: "select",
        id: "arjun",
        value: null,
      }).selections,
    ).toEqual({});
  });
  it("follows a project or maker without connecting, handles retries, and links the selected peer", () => {
    const data = makeDemoData();
    const post = { ...data.posts[0], authorId: "arjun", projectId: "folio" };
    const project = updateCommunity(emptyCommunity, "demo-me", {
      action: "follow",
      kind: "project",
      id: "folio",
      value: true,
    });
    expect(followsPost(project, post)).toBe(true);
    expect(followsPost(project, { ...post, projectId: undefined })).toBe(false);
    const makerAction = {
      action: "follow",
      kind: "builder",
      id: "arjun",
      value: true,
    } as const;
    const builder = updateCommunity(
      updateCommunity(emptyCommunity, "demo-me", makerAction),
      "demo-me",
      makerAction,
    );
    expect(builder.builders).toEqual(["arjun"]);
    expect(followsPost(builder, { ...post, projectId: undefined })).toBe(true);
    expect(
      followsPost(
        updateCommunity(builder, "demo-me", { ...makerAction, value: false }),
        post,
      ),
    ).toBe(false);
    expect(
      conversationLink(
        [{ id: "right", memberIds: ["me", "peer"], messages: [] }],
        "me",
        "peer",
      ),
    ).toBe("/messages?conversation=right");
    expect(conversationLink([], "me", "peer")).toBe("/messages?peer=peer");
  });
});

it("shows team credits alongside a builder's owned projects across portfolio pages", () => {
  const data = makeDemoData();
  const template = data.projects[0];
  data.projects = Array.from({ length: 13 }, (_, i) => ({
    ...template,
    id: `project-${i}`,
    ownerId: i === 0 ? "maker" : "me",
  }));
  data.recruiting = {
    roles: [],
    applications: [],
    members: [{ userId: "me", projectId: "project-0", title: "Designer" }],
  };
  const first = previewPortfolio(data, "me", 1),
    second = previewPortfolio(data, "me", 2);
  expect(first.projects).toHaveLength(12);
  expect(first.projects[0].credit).toBe("Designer");
  expect(first.hasNext).toBe(true);
  expect(second.projects.map((p) => p.credit)).toEqual(["Maker"]);
  expect(second.hasNext).toBe(false);
});
