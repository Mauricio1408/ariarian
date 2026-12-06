import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { buildSeed } from "@/lib/seed";
import { RegistryRows } from "@/components/assets/registry-table";

afterEach(cleanup);

const sample = buildSeed().assets.slice(0, 3);

describe("RegistryRows", () => {
  it("renders no button inside another button or [role=button]", () => {
    const { container } = render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={vi.fn()} onView={vi.fn()} />,
    );
    const buttons = container.querySelectorAll("button");
    expect(buttons.length).toBe(sample.length * 2);
    for (const btn of buttons) {
      expect(btn.parentElement?.closest("button, [role='button']")).toBeNull();
    }
    expect(container.querySelectorAll("[role='button']")).toHaveLength(0);
    for (const row of container.querySelectorAll("tbody tr")) {
      expect(row).not.toHaveAttribute("role");
      expect(row).not.toHaveAttribute("tabindex");
    }
  });

  it("renders 6 column headers in list mode and 3 in split mode", () => {
    const { rerender } = render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={vi.fn()} onView={vi.fn()} />,
    );
    expect(screen.getAllByRole("columnheader")).toHaveLength(6);

    rerender(
      <RegistryRows assets={sample} split={true} selectedId={sample[0].id} onSelect={vi.fn()} onView={vi.fn()} />,
    );
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("toggles aria-pressed on the select button and calls onSelect(id)", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { rerender } = render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={onSelect} onView={vi.fn()} />,
    );

    const selectBtn = screen.getByRole("button", { name: sample[0].name });
    expect(selectBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(selectBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(sample[0].id);

    rerender(
      <RegistryRows assets={sample} split={false} selectedId={sample[0].id} onSelect={onSelect} onView={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: sample[0].name })).toHaveAttribute("aria-pressed", "true");
  });

  it("clicking View → calls onView(id) and not onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onView = vi.fn();
    render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={onSelect} onView={onView} />,
    );

    const viewButtons = screen.getAllByRole("button", { name: /View/ });
    await user.click(viewButtons[0]);

    expect(onView).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledWith(sample[0].id);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("reaches select then View via Tab and activates with Enter and Space", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onView = vi.fn();
    render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={onSelect} onView={onView} />,
    );

    await user.tab();
    expect(screen.getByRole("button", { name: sample[0].name })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(sample[0].id);

    await user.tab();
    const viewButtons = screen.getAllByRole("button", { name: /View/ });
    expect(viewButtons[0]).toHaveFocus();
    await user.keyboard(" ");
    expect(onView).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledWith(sample[0].id);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("clicking a non-interactive cell on the row selects the asset for mouse convenience", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <RegistryRows assets={sample} split={false} selectedId={null} onSelect={onSelect} onView={vi.fn()} />,
    );

    await user.click(screen.getByText(sample[1].serial));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(sample[1].id);
  });
});
