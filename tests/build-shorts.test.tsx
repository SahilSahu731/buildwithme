// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuildShorts } from "@/components/features/build-shorts";
import { buildShorts } from "@/lib/shorts";
import { demoProfiles, makeDemoData } from "@/lib/demo-data";

const workspace = {
  data: makeDemoData(),
  me: demoProfiles[0],
  demo: true,
  loading: false,
};
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));

beforeEach(() => {
  workspace.data = makeDemoData();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
});
afterEach(cleanup);

describe("buildShorts", () => {
  it("tells five different stories from the week, never your own", () => {
    const shorts = buildShorts(workspace.data, "demo-me");
    expect(shorts).toHaveLength(5);
    expect(new Set(shorts.map((s) => s.kind)).size).toBe(5);
    expect(shorts.every((s) => s.who.id !== "demo-me")).toBe(true);
  });

  it("leaves out people you blocked", () => {
    const maya = workspace.data.profiles.find((p) => p.name === "Maya Chen")!;
    const data = {
      ...workspace.data,
      safety: { blocked: [{ id: maya.id }], reports: [] } as never,
    };
    const shorts = buildShorts(data, "demo-me");
    expect(shorts.some((s) => s.who.id === maya.id)).toBe(false);
  });
});

describe("BuildShorts", () => {
  it("opens a short full screen and steps through with the keyboard", async () => {
    const user = userEvent.setup();
    render(<BuildShorts />);
    const cards = await screen.findAllByRole("button", { name: /^Watch .+: / });
    expect(cards).toHaveLength(5);

    await user.click(cards[1]);
    const player = screen.getByRole("dialog");
    expect(player.getAttribute("aria-label")).toMatch(/short 2 of 5/);
    expect(document.activeElement).toBe(
      within(player).getByRole("button", { name: "Close" }),
    );

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toMatch(
      /short 3 of 5/,
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
