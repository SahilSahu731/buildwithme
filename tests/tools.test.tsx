// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToolsHub } from "@/components/tools/tools-hub";
import { RunwayTool } from "@/components/tools/money-tools";
import { demoProfiles, makeDemoData } from "@/lib/demo-data";

const workspace = {
  data: makeDemoData(),
  me: demoProfiles[0],
  demo: true,
  loading: false,
  notify: vi.fn(),
  createPost: vi.fn(async () => true),
};
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));
vi.mock("@/components/layout/feedback-dialog", () => ({
  FeedbackDialog: () => null,
}));

beforeEach(() => {
  localStorage.clear();
  workspace.createPost.mockClear();
});
afterEach(cleanup);

describe("ToolsHub", () => {
  it("filters tools by what you type, and says when there's no match", async () => {
    const user = userEvent.setup();
    render(<ToolsHub />);
    await user.type(screen.getByLabelText("Search tools"), "cofounder");
    expect(
      screen.getByRole("link", { name: /Cofounder equity split/ }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: /Runway calculator/ }),
    ).toBeNull();

    await user.clear(screen.getByLabelText("Search tools"));
    await user.type(screen.getByLabelText("Search tools"), "zzz");
    expect(screen.getByText("No tool for that yet.")).toBeTruthy();
  });

  it("pins a tool to your shelf", async () => {
    const user = userEvent.setup();
    render(<ToolsHub />);
    await user.click(
      screen.getAllByRole("button", { name: "Pin Runway calculator" })[0],
    );
    expect(
      JSON.parse(localStorage.getItem("buildwithme:tools")!).pinned,
    ).toEqual(["runway"]);
  });
});

describe("RunwayTool", () => {
  it("recalculates as you type and posts the result as proof", async () => {
    const user = userEvent.setup();
    render(<RunwayTool />);
    const revenue = screen.getByLabelText("Monthly revenue");
    await user.clear(revenue);
    await user.type(revenue, "0");
    const growth = screen.getByLabelText("Revenue growth");
    await user.clear(growth);
    await user.type(growth, "0");
    // $120k cash, $14k burn, no revenue: 8 full months.
    expect(screen.getByText("8 months")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Post as proof" }));
    expect(workspace.createPost).toHaveBeenCalledWith(
      expect.stringContaining("8 months of runway"),
      "update",
    );
    expect(screen.getByRole("button", { name: "Posted" })).toBeTruthy();
  });
});
