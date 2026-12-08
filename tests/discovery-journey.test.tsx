// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { People } from "@/components/features/people";
import { CommunityProvider } from "@/components/providers/community-provider";
import { makeDemoData, demoProfiles } from "@/lib/demo-data";
const workspace = {
  data: makeDemoData(),
  me: demoProfiles[0],
  demo: true,
  loading: false,
  notify: vi.fn(),
  requestConnection: vi.fn(),
  respondConnection: vi.fn(),
};
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));
vi.mock("@/components/ui/modal", () => ({
  Modal: ({
    open,
    title,
    children,
  }: {
    open: boolean;
    title: string;
    children: ReactNode;
  }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        {children}
      </section>
    ) : null,
}));
beforeEach(() => {
  localStorage.clear();
  workspace.requestConnection.mockClear();
});
afterEach(cleanup);
function start() {
  return render(
    <CommunityProvider>
      <People />
    </CommunityProvider>,
  );
}
describe("matching and following in preview", () => {
  it("opts in, explains a match, saves a private shortlist across a reload, passes and restores the builder", async () => {
    const user = userEvent.setup();
    const mounted = start();
    await user.click(
      await screen.findByRole("button", { name: "Set up matching" }),
    );
    await user.clear(screen.getByLabelText("What skills can you offer?"));
    await user.type(
      screen.getByLabelText("What skills can you offer?"),
      "Design",
    );
    await user.clear(screen.getByLabelText(/Which skills/));
    await user.type(screen.getByLabelText(/Which skills/), "React");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      (screen.getByRole("checkbox", { name: /Show me/ }) as HTMLInputElement)
        .checked,
    ).toBe(false);
    await user.type(screen.getByLabelText("Hours available per week"), "8");
    const hours = screen.getByLabelText(
      "Hours available per week",
    ) as HTMLInputElement;
    expect([
      hours.value,
      hours.checkValidity(),
      hours.validationMessage,
    ]).toEqual(["8", true, ""]);
    await user.click(screen.getByRole("checkbox", { name: /Show me/ }));
    await user.click(screen.getByRole("button", { name: "Save preferences" }));
    expect(screen.queryByRole("dialog")?.textContent).toBeUndefined();
    const card = () =>
      within(
        screen.getByRole("link", { name: "Arjun Patel" }).closest("article")!,
      );
    expect(card().getByText("Why you match")).toBeTruthy();
    await user.click(card().getByRole("button", { name: "Follow builder" }));
    expect(
      card()
        .getByRole("button", { name: "Following builder" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(workspace.requestConnection).not.toHaveBeenCalled();
    await user.click(card().getByRole("button", { name: "Shortlist" }));
    expect(screen.queryByRole("link", { name: "Arjun Patel" })).toBeNull();
    mounted.unmount();
    start();
    await user.click(
      (await screen.findAllByRole("button", { name: "Shortlist" }))[0],
    );
    expect(card().getByRole("button", { name: "Shortlisted" })).toBeTruthy();
    await user.click(card().getByRole("button", { name: "Pass" }));
    await user.click(screen.getByRole("button", { name: "Passed" }));
    await user.click(card().getByRole("button", { name: "Undo pass" }));
    await user.click(screen.getByRole("button", { name: "Matches" }));
    expect(
      card().getByRole("button", { name: "Following builder" }),
    ).toBeTruthy();
  });
});
