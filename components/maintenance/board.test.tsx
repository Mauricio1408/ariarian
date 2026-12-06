import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreProvider, useStore } from "@/lib/store";
import { Toaster } from "@/components/ui/overlay";
import { movesFor } from "@/lib/board-moves";
import { Board } from "./board";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(cleanup);

function BoardHarness({
  onResolve = () => {},
  onNew = () => {},
  onOpen = () => {},
}: {
  onResolve?: (id: string) => void;
  onNew?: () => void;
  onOpen?: (id: string) => void;
}) {
  const { state } = useStore();
  return (
    <>
      <Board orders={state.workOrders} onResolve={onResolve} onNew={onNew} onOpen={onOpen} />
      <Toaster />
    </>
  );
}

describe("movesFor", () => {
  it("returns valid target stages and [] for resolved", () => {
    expect(movesFor("reported")).toEqual(["in_repair", "resolved"]);
    expect(movesFor("in_repair")).toEqual(["reported", "resolved"]);
    expect(movesFor("resolved")).toEqual([]);
  });
});

describe("Board keyboard path", () => {
  it("moves 'Recurring paper jam' to In repair via menu and announces a status toast", async () => {
    const user = userEvent.setup();
    render(
      <StoreProvider>
        <BoardHarness />
      </StoreProvider>,
    );

    const reportedCol = screen.getByText("Awaiting triage decision").parentElement!;
    const inRepairCol = screen.getByText("Assigned to a technician or vendor").parentElement!;
    expect(reportedCol).toHaveTextContent("Recurring paper jam");
    expect(inRepairCol).not.toHaveTextContent("Recurring paper jam");
    expect(within(reportedCol).getByText("12")).toBeInTheDocument();
    expect(within(inRepairCol).getByText("10")).toBeInTheDocument();

    const moveBtn = screen.getByRole("button", { name: "Move Recurring paper jam" });
    await user.click(moveBtn);

    const inRepairOption = await screen.findByRole("button", { name: "In repair" });
    await user.click(inRepairOption);

    await waitFor(() => {
      expect(inRepairCol).toHaveTextContent("Recurring paper jam");
      expect(within(reportedCol).getByText("11")).toBeInTheDocument();
      expect(within(inRepairCol).getByText("11")).toBeInTheDocument();
    });

    const saved = JSON.parse(localStorage.getItem("ariarian:v5")!);
    expect(saved.workOrders.find((w: { id: string }) => w.id === "WO-1001").stage).toBe("in_repair");

    const statusRegion = screen.getByRole("status");
    expect(within(statusRegion).getByText("Moved to In repair")).toBeInTheDocument();
    // The card remounts in its new column; focus follows it instead of dropping to <body>.
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Move Recurring paper jam"));
  });

  it("calls onResolve(id) without changing stage when choosing Resolved", async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();
    render(
      <StoreProvider>
        <BoardHarness onResolve={onResolve} />
      </StoreProvider>,
    );

    const reportedCol = screen.getByText("Awaiting triage decision").parentElement!;
    const moveBtn = screen.getByRole("button", { name: "Move Recurring paper jam" });
    await user.click(moveBtn);

    const resolvedOption = await screen.findByRole("button", { name: "Resolved this month" });
    await user.click(resolvedOption);

    expect(onResolve).toHaveBeenCalledTimes(1);
    expect(onResolve).toHaveBeenCalledWith("WO-1001");
    expect(within(reportedCol).getByText("12")).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem("ariarian:v5")!);
    expect(saved.workOrders.find((w: { id: string }) => w.id === "WO-1001").stage).toBe("reported");
  });

  it("renders no Move button on resolved cards and has no nested buttons", () => {
    const { container } = render(
      <StoreProvider>
        <BoardHarness />
      </StoreProvider>,
    );

    const resolvedCol = screen.getByText("Closed since Mar 1").parentElement!;
    expect(resolvedCol).toHaveTextContent("Preventive service · 20,000 km");
    expect(within(resolvedCol).queryByRole("button", { name: /^Move / })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Move Preventive service · 20,000 km" })).not.toBeInTheDocument();

    const buttons = container.querySelectorAll("button");
    for (const btn of buttons) {
      expect(btn.parentElement?.closest("button, [role='button']")).toBeNull();
    }
  });

  it("opens card via a real button wrapping the title area", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <StoreProvider>
        <BoardHarness onOpen={onOpen} />
      </StoreProvider>,
    );

    const resolvedCol = screen.getByText("Closed since Mar 1").parentElement!;
    const titleBtn = within(resolvedCol).getByRole("button", { name: /Ford Transit Van/ });
    expect(titleBtn).toHaveAttribute("type", "button");
    await user.click(titleBtn);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith("WO-1013");
  });

  it("supports keyboard Enter + ArrowDown + Enter to move a card", async () => {
    const user = userEvent.setup();
    render(
      <StoreProvider>
        <BoardHarness />
      </StoreProvider>,
    );

    const inRepairCol = screen.getByText("Assigned to a technician or vendor").parentElement!;
    const moveBtn = screen.getByRole("button", { name: "Move Recurring paper jam" });
    moveBtn.focus();
    expect(moveBtn).toHaveFocus();

    await user.keyboard("{Enter}{ArrowDown}{Enter}");

    await waitFor(() => {
      expect(inRepairCol).toHaveTextContent("Recurring paper jam");
    });
  });
});
