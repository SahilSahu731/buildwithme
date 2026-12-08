// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { LegacyPostLink } from "@/components/feed/legacy-post-link";
import MissingProject from "@/app/(platform)/projects/[id]/not-found";
import { makeDemoData } from "@/lib/demo-data";

const id = "cf0afab5-4db9-4adf-ade6-f763110745e3";
const workspace = { data: makeDemoData(), demo: true, loading: false };
const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id }),
}));
vi.mock("@/components/providers/workspace-provider", () => ({
  useWorkspace: () => workspace,
}));
afterEach(() => {
  cleanup();
  workspace.data = makeDemoData();
  workspace.demo = true;
  router.replace.mockClear();
  history.replaceState({}, "", "/");
});
describe("legacy share URLs", () => {
  it("opens a real post outside the signed-out visitor's preview feed", () => {
    history.replaceState({}, "", "/#post-" + id);
    render(<LegacyPostLink />);
    expect(router.replace).toHaveBeenCalledWith("/posts/" + id);
  });
  it("preserves an existing browser-local post and project with UUIDs", () => {
    workspace.data.posts[0].id = id;
    workspace.data.projects[0].id = id;
    history.replaceState({}, "", "/#post-" + id);
    render(<LegacyPostLink />);
    expect(router.replace).toHaveBeenCalledWith("/posts/" + id + "?preview=1");
    render(<MissingProject />);
    expect(router.replace).toHaveBeenCalledWith(
      "/projects/" + id + "?preview=1",
    );
  });
  it("leaves unrelated hashes and unavailable live projects alone", () => {
    history.replaceState({}, "", "/#main-content");
    render(<LegacyPostLink />);
    render(<MissingProject />);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
