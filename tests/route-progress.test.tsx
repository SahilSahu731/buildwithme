// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouteProgress } from "@/components/layout/route-progress";
import { onRouterTransitionStart } from "@/instrumentation-client";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  nav.pathname = "/";
});

describe("RouteProgress", () => {
  it("shows while a navigation runs and leaves once the page renders", () => {
    vi.useFakeTimers();
    const { rerender } = render(<RouteProgress />);
    expect(screen.queryByRole("progressbar")).toBeNull();

    act(() => onRouterTransitionStart("http://localhost/explore"));
    expect(
      screen.getByRole("progressbar", { name: "Loading page" }),
    ).toBeTruthy();

    nav.pathname = "/explore";
    rerender(<RouteProgress />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "100",
    );
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("ignores navigations that stay on the same page", () => {
    render(<RouteProgress />);
    act(() => onRouterTransitionStart("http://localhost/#week"));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
