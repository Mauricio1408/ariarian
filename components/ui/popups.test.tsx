import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CategoryPopup, OptionPopup } from "./popups";
import { ASSET_CATEGORY } from "@/lib/types";

afterEach(cleanup);

describe("CategoryPopup", () => {
  it("renders every category as its colored chip and marks the selected one", () => {
    render(<CategoryPopup open onClose={() => {}} value="Software" onPick={() => {}} />);
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(ASSET_CATEGORY.length);
    const sw = screen.getByRole("option", { name: "Software" });
    expect(sw.className).toContain("bg-cat-sw-bg");
    expect(sw.className).toContain("w-full");
    expect(sw).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Hardware" }).className).toContain("bg-cat-hw-bg");
  });

  it("picks and closes", async () => {
    const onPick = vi.fn(); const onClose = vi.fn();
    render(<CategoryPopup open onClose={onClose} value={null} onPick={onPick} />);
    await userEvent.setup().click(screen.getByRole("option", { name: "Vehicles" }));
    expect(onPick).toHaveBeenCalledWith("Vehicles");
    expect(onClose).toHaveBeenCalled();
  });

  it("focuses the selected chip on open and moves with arrow keys", async () => {
    const user = userEvent.setup();
    render(<CategoryPopup open onClose={() => {}} value="Software" onPick={() => {}} />);
    expect(screen.getByRole("listbox", { name: "Category" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("option", { name: "Software" })).toHaveFocus());
    await user.keyboard("{Home}");
    expect(screen.getByRole("option", { name: "Hardware" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: "Others" })).toHaveFocus();
  });
});

describe("OptionPopup", () => {
  it("stretches the list to the popup instead of fixing its width", () => {
    render(<OptionPopup open onClose={() => {}} label="Condition" options={["All", "Excellent"] as const} value="Excellent" onPick={() => {}} width={180} />);
    const list = screen.getByRole("listbox", { name: "Condition" });
    expect(list.className).toContain("w-full");
    expect(list.style.width).toBe("");
    expect(list.style.minWidth).toBe("180px");
  });
});
