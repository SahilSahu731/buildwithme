import { describe, expect, it } from "vitest";
import { makeDemoData, DEMO_USER_ID } from "@/lib/demo-data";
import { applyDemoMutation } from "@/lib/demo-reducer";
import { previewProject, recruitActionSchema } from "@/lib/recruiting";
import { recordLink } from "@/lib/public-links";
import { workspaceSchema } from "@/lib/validation";
import type { Mutation } from "@/lib/types";

describe("project recruiting", () => {
  it("carries a new project from opening a role through a two-way conversation and a credited team update", () => {
    let data = makeDemoData();
    const mutate = (actor: string, action: Mutation, id: string) => {
      data = applyDemoMutation(
        data,
        actor,
        action,
        id,
        "2026-12-02T10:15:00.000Z",
      );
    };
    const { name, tagline, description, url, category, tags, cover, stage } =
      data.projects[0];
    mutate(
      DEMO_USER_ID,
      {
        action: "createProject",
        project: {
          name,
          tagline,
          description,
          url,
          category,
          tags,
          cover,
          stage,
        },
      },
      "new-project",
    );
    mutate(
      DEMO_USER_ID,
      {
        action: "recruit",
        change: {
          type: "addRole",
          projectId: "new-project",
          title: "Designer",
          skills: ["Figma"],
          commitment: "4 hours a week",
        },
      },
      "role",
    );
    mutate(
      "sophie",
      {
        action: "recruit",
        change: {
          type: "apply",
          roleId: "role",
          introduction: "I design great tools for builders.",
          workSample: "https://example.test/portfolio",
        },
      },
      "application",
    );
    expect(previewProject(data, "new-project", "nina")?.applications).toEqual(
      [],
    );
    mutate(
      "sophie",
      {
        action: "recruit",
        change: {
          type: "review",
          applicationId: "application",
          decision: "accepted",
        },
      },
      "wrong",
    );
    expect(previewProject(data, "new-project", "sophie")?.team).toEqual([]);
    mutate(
      DEMO_USER_ID,
      {
        action: "recruit",
        change: {
          type: "review",
          applicationId: "application",
          decision: "reply",
        },
      },
      "thread",
    );
    mutate(
      DEMO_USER_ID,
      {
        action: "recruit",
        change: {
          type: "review",
          applicationId: "application",
          decision: "reply",
        },
      },
      "retry",
    );
    expect(
      data.conversations.filter((c) => c.memberIds.includes("sophie")),
    ).toHaveLength(1);
    mutate(
      DEMO_USER_ID,
      {
        action: "sendMessage",
        id: "thread",
        content: "Tell me about your portfolio.",
      },
      "m1",
    );
    expect(
      previewProject(data, "new-project", DEMO_USER_ID)?.twoWayThreads,
    ).toBe(0);
    mutate(
      "sophie",
      { action: "sendMessage", id: "thread", content: "Happy to share more." },
      "m2",
    );
    expect(
      previewProject(data, "new-project", DEMO_USER_ID)?.twoWayThreads,
    ).toBe(1);
    mutate(
      DEMO_USER_ID,
      {
        action: "recruit",
        change: {
          type: "review",
          applicationId: "application",
          decision: "accepted",
        },
      },
      "accepted",
    );
    mutate(
      DEMO_USER_ID,
      { action: "recruit", change: { type: "closeRole", roleId: "role" } },
      "close",
    );
    mutate(
      "arjun",
      {
        action: "recruit",
        change: {
          type: "apply",
          roleId: "role",
          introduction: "I want to apply late.",
        },
      },
      "late",
    );
    mutate(
      "arjun",
      {
        action: "createPost",
        kind: "update",
        projectId: "new-project",
        content: "Outsider",
      },
      "outsider",
    );
    mutate(
      "sophie",
      {
        action: "createPost",
        kind: "update",
        projectId: "new-project",
        content: "Our first team milestone.",
      },
      "update",
    );
    const detail = previewProject(data, "new-project", DEMO_USER_ID);
    expect(detail?.applications).toHaveLength(1);
    expect(detail?.applications[0].workSample).toBe(
      "https://example.test/portfolio",
    );
    expect(detail?.team[0]).toMatchObject({
      user: { id: "sophie" },
      title: "Designer",
    });
    expect(detail?.updates.map((p) => p.id)).toEqual(["update"]);
    expect(
      workspaceSchema.safeParse(JSON.parse(JSON.stringify(data))).success,
    ).toBe(true);
  });
  it("reuses the existing direct message thread and excludes messages sent before the application reply", () => {
    const data = makeDemoData();
    const project = { ...data.projects[0], ownerId: DEMO_USER_ID };
    data.projects[0] = project;
    const applied = applyDemoMutation(
      data,
      "maya",
      {
        action: "recruit",
        change: {
          type: "apply",
          roleId: "folio-engineer",
          introduction: "I am interested in joining you.",
        },
      },
      "application",
    );
    const replied = applyDemoMutation(
      applied,
      DEMO_USER_ID,
      {
        action: "recruit",
        change: {
          type: "review",
          applicationId: "application",
          decision: "reply",
        },
      },
      "unused",
    );
    const detail = previewProject(replied, "folio", DEMO_USER_ID);
    expect(detail?.applications[0].conversationId).toBe("convo-maya");
    expect(detail?.twoWayThreads).toBe(0);
    expect(replied.conversations.length).toBe(data.conversations.length);
  });
  it("validates optional work samples and keeps generated preview links local", () => {
    const application = {
      type: "apply",
      roleId: "role",
      introduction: "Hello, I can contribute.",
    };
    expect(
      recruitActionSchema.safeParse({
        ...application,
        workSample: "data:text/plain,sample",
      }).success,
    ).toBe(false);
    expect(recruitActionSchema.safeParse(application).success).toBe(true);
    const id = "10000000-0000-4000-8000-000000000001";
    expect(recordLink("projects", id, true)).toBe(
      "/projects/" + id + "?preview=1",
    );
    expect(recordLink("projects", id)).toBe("/projects/" + id);
  });
});
