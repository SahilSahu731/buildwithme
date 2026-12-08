// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Messages } from "@/components/features/messages";
import { demoProfiles, makeDemoData } from "@/lib/demo-data";

const workspace = {
  data: makeDemoData(),
  me: demoProfiles[0],
  demo: true,
  loading: false,
  notify: vi.fn(),
  sendMessage: vi.fn().mockResolvedValue(true),
  markConversationRead: vi.fn().mockResolvedValue(true),
  applySafety: vi.fn(),
};
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  workspace.data = makeDemoData();
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("chat", () => {
  it("sends with Enter and keeps Shift + Enter for new lines", async () => {
    const user = userEvent.setup();
    render(<Messages />);
    const box = screen.getByRole("textbox", { name: "Message" });
    await user.type(box, "First line{Shift>}{Enter}{/Shift}second");
    expect(workspace.sendMessage).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(workspace.sendMessage).toHaveBeenCalledWith(
      "convo-maya",
      "First line\nsecond",
    );
  });

  it("pins a conversation and filters the inbox to pinned ones", async () => {
    const user = userEvent.setup();
    render(<Messages />);
    const tabs = screen.getByLabelText("Filter conversations");
    await user.click(within(tabs).getByRole("button", { name: "Pinned" }));
    expect(
      screen.getByText("Pin a conversation to keep it on top."),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Pin conversation" }));
    expect(
      screen.getByRole("button", { name: "Unpin conversation" }),
    ).toBeTruthy();
    expect(
      screen.queryByText("Pin a conversation to keep it on top."),
    ).toBeNull();
    expect(
      JSON.parse(localStorage.getItem("buildwithme:preferences")!).pinned,
    ).toEqual(["convo-maya"]);
  });
});
