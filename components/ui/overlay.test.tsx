import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Drawer, Modal } from "./overlay";

afterEach(cleanup);

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open modal</button>
      <Modal open={open} onClose={() => setOpen(false)} label="Test modal">
        <button>First</button>
        <button>Last</button>
      </Modal>
    </>
  );
}

function StackHarness() {
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  return (
    <>
      <button onClick={() => setDrawer(true)}>Open drawer</button>
      <Drawer open={drawer} onClose={() => setDrawer(false)} label="Test drawer">
        <button onClick={() => setModal(true)}>Transfer</button>
        <button>Drawer other</button>
      </Drawer>
      <Modal open={modal} onClose={() => setModal(false)} label="Transfer modal">
        <button>Confirm</button>
        <button onClick={() => setDrawer(false)}>Close drawer underneath</button>
      </Modal>
    </>
  );
}

describe("Modal focus management", () => {
  it("moves focus into the dialog on open", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByText("Open modal"));
    const dialog = await screen.findByRole("dialog", { name: "Test modal" });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
  });

  it("wraps Tab and Shift+Tab inside the dialog", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByText("Open modal"));
    await waitFor(() => expect(screen.getByText("First")).toHaveFocus());
    await user.tab();
    expect(screen.getByText("Last")).toHaveFocus();
    await user.tab();
    expect(screen.getByText("First")).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByText("Last")).toHaveFocus();
  });

  it("restores focus to the opener after Escape", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByText("Open modal"));
    await waitFor(() => expect(screen.getByText("First")).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByText("Open modal")).toHaveFocus());
  });
});

describe("Stacked overlays", () => {
  it("traps in the top modal, closes only it on Escape, and returns focus into the drawer", async () => {
    const user = userEvent.setup();
    render(<StackHarness />);
    await user.click(screen.getByText("Open drawer"));
    await waitFor(() => expect(screen.getByText("Transfer")).toHaveFocus());
    await user.click(screen.getByText("Transfer"));
    await waitFor(() => expect(screen.getByText("Confirm")).toHaveFocus());

    await user.tab();
    await user.tab();
    expect(screen.getByText("Confirm")).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Transfer modal" })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Test drawer" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Transfer")).toHaveFocus());
  });

  it("does not steal focus from the top modal when an overlay underneath closes", async () => {
    const user = userEvent.setup();
    render(<StackHarness />);
    await user.click(screen.getByText("Open drawer"));
    await user.click(await screen.findByText("Transfer"));
    await waitFor(() => expect(screen.getByText("Confirm")).toHaveFocus());
    await user.click(screen.getByText("Close drawer underneath"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Test drawer" })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Transfer modal" })).toContainElement(document.activeElement as HTMLElement);
  });
});
