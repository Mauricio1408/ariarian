import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider } from "@/lib/store";
import { ShellProvider } from "./shell-context";
import { Sidebar } from "./sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

afterEach(cleanup);

describe("Sidebar rail", () => {
  it("keeps every item named, with its count, when collapsed", async () => {
    render(<StoreProvider><ShellProvider><Sidebar /></ShellProvider></StoreProvider>);
    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    for (const name of ["Dashboard", "Asset Inventory", "Employees", "Audit Log", "Financial Reports"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Maintenance, 12" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByText("Main Navigation")).not.toBeInTheDocument();
  });

  it("closes the account menu on Escape and on an outside click", async () => {
    render(<StoreProvider><ShellProvider><Sidebar /></ShellProvider></StoreProvider>);
    const trigger = screen.getByRole("button", { expanded: false });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await userEvent.click(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});
