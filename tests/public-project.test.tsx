// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectPage } from "@/components/features/public-project";
import { makeDemoData, DEMO_USER_ID } from "@/lib/demo-data";
import { previewProject } from "@/lib/recruiting";
const data = makeDemoData();
const workspace = {
  data,
  me: data.profiles[0],
  demo: true,
  loading: false,
  recruit: vi.fn().mockResolvedValue(true),
  createPost: vi.fn(),
  notify: vi.fn(),
};
const router = { refresh: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));
vi.mock("@/components/features/community-controls", () => ({
  FollowButton: () => null,
}));
vi.mock("@/components/features/safety-menu", () => ({
  SafetyMenu: () => null,
}));
afterEach(() => {
  cleanup();
  workspace.demo = true;
  vi.clearAllMocks();
});
describe("public project recruiting", () => {
  it("preserves the selected role across authentication and opens its application form", async () => {
    const user = userEvent.setup();
    const project = previewProject(data, "folio", "")!;
    render(
      <ProjectPage id="folio" initial={project} preview={false} page={1} />,
    );
    const href = screen
      .getByRole("link", { name: "Sign in to apply" })
      .getAttribute("href")!;
    expect(new URL(href, "https://example.test").searchParams.get("next")).toBe(
      "/projects/folio?role=folio-engineer#roles",
    );
    expect(
      screen.queryByRole("textbox", { name: "Your introduction" }),
    ).toBeNull();
    cleanup();
    workspace.demo = false;
    render(
      <ProjectPage
        id="folio"
        initial={project}
        preview={false}
        page={1}
        roleIntent="folio-engineer"
      />,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Your introduction" }),
      "I can build the frontend.",
    );
    await user.type(
      screen.getByRole("textbox", { name: /Work sample/ }),
      "https://example.test/work",
    );
    await user.click(
      screen.getByRole("button", { name: "Submit application" }),
    );
    expect(workspace.recruit).toHaveBeenCalledWith({
      type: "apply",
      roleId: "folio-engineer",
      introduction: "I can build the frontend.",
      workSample: "https://example.test/work",
    });
    expect(router.refresh).toHaveBeenCalled();
  });
  it("offers both conversation and team acceptance to the project owner", async () => {
    const user = userEvent.setup();
    const project = previewProject(data, "buildboard", DEMO_USER_ID)!;
    render(<ProjectPage id="buildboard" initial={project} preview page={1} />);
    await user.click(screen.getByRole("button", { name: "Reply privately" }));
    expect(workspace.recruit).toHaveBeenCalledWith({
      type: "review",
      applicationId: "buildboard-application",
      decision: "reply",
    });
    await user.click(screen.getByRole("button", { name: "Accept to team" }));
    expect(workspace.recruit).toHaveBeenCalledWith({
      type: "review",
      applicationId: "buildboard-application",
      decision: "accepted",
    });
  });
});
