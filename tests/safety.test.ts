import { describe, expect, it } from "vitest";
import { makeDemoData, DEMO_USER_ID } from "@/lib/demo-data";
import {
  applyPreviewSafety,
  previewSafety,
  visiblePreview,
} from "@/lib/safety";
import { workspaceSchema } from "@/lib/validation";
const time = "2026-12-02T10:00:00.000Z";
describe("local moderation", () => {
  it("persists a block and restores the original posts on unblock", () => {
    const original = makeDemoData(),
      post = original.posts.find((p) => p.authorId !== DEMO_USER_ID)!;
    const blocked = applyPreviewSafety(
      original,
      DEMO_USER_ID,
      { type: "block", id: post.authorId, blocked: true },
      "block",
      time,
    );
    const saved = workspaceSchema.parse(blocked);
    expect(
      visiblePreview(saved).profiles.some((p) => p.id === post.authorId),
    ).toBe(false);
    expect(visiblePreview(saved).posts.some((p) => p.id === post.id)).toBe(
      false,
    );
    const restored = applyPreviewSafety(
      saved,
      DEMO_USER_ID,
      { type: "block", id: post.authorId, blocked: false },
      "unblock",
      time,
    );
    expect(visiblePreview(restored).posts.some((p) => p.id === post.id)).toBe(
      true,
    );
  });
  it("captures the reported excerpt and allows a preview moderator to remove it", () => {
    const original = makeDemoData(),
      post = original.posts.find((p) => p.authorId !== DEMO_USER_ID)!;
    const change = {
      type: "report" as const,
      kind: "post" as const,
      id: post.id,
      reason: "Needs review",
    };
    const reported = applyPreviewSafety(
      original,
      DEMO_USER_ID,
      change,
      "report",
      time,
    );
    expect(reported.safety?.reports[0].excerpt).toBe(
      post.content.slice(0, 1200),
    );
    expect(
      applyPreviewSafety(reported, DEMO_USER_ID, change, "duplicate", time),
    ).toBe(reported);
    const resolved = applyPreviewSafety(
      reported,
      DEMO_USER_ID,
      { type: "review", id: "report", decision: "remove" },
      "remove",
      time,
    );
    expect(resolved.posts.some((p) => p.id === post.id)).toBe(false);
    expect(resolved.safety?.reports).toEqual([]);
  });
  it("limits the private message reporting flow to the conversation participants", () => {
    const data = makeDemoData();
    data.conversations = [
      {
        id: "private",
        memberIds: ["someone", "another"],
        messages: [
          {
            id: "private-message",
            senderId: "someone",
            content: "Private",
            createdAt: time,
          },
        ],
      },
    ];
    expect(
      applyPreviewSafety(
        data,
        DEMO_USER_ID,
        {
          type: "report",
          kind: "message",
          id: "private-message",
          reason: "Please review",
        },
        "report",
        time,
      ),
    ).toBe(data);
    expect(previewSafety.reports).toEqual([]);
  });
});
