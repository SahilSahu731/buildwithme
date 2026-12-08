// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Select } from "@/components/ui/select";

const options = [
  { value: "idea", label: "Idea" },
  { value: "beta", label: "Beta" },
  { value: "launched", label: "Launched" },
];
afterEach(cleanup);

describe("Select", () => {
  it("picks with the mouse and reports the change", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <Select
        aria-label="Stage"
        value="idea"
        onChange={change}
        options={options}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Stage" }));
    expect(
      screen
        .getByRole("option", { name: "Idea" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(change).toHaveBeenCalledWith("beta");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("supports the keyboard and posts its value in forms", async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <label>
          Stage
          <Select name="stage" defaultValue="idea" options={options} />
        </label>
      </form>,
    );
    const trigger = screen.getByRole("button", { name: "Stage" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeTruthy();
    await user.keyboard("l{Enter}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(new FormData(form).get("stage")).toBe("launched");
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
