import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ME_ID } from "@/lib/seed";
import { StoreProvider, useStore } from "@/lib/store";
import { ShellProvider } from "@/components/shell/shell-context";
import AuditLogPage from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/audit-log", useSearchParams: () => new URLSearchParams() }));

function TransferButton() {
  const { dispatch } = useStore();
  return <button onClick={() => dispatch({ type: "transfer", assetIds: ["DOST-2023-0117"], to: ME_ID })}>do transfer</button>;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

it("starts with the ten registrations and adds a transfer when one is made", async () => {
  render(<StoreProvider><ShellProvider><TransferButton /><AuditLogPage /></ShellProvider></StoreProvider>);
  expect(await screen.findByText("10 records shown · Newest first")).toBeInTheDocument();
  await userEvent.setup().click(screen.getByText("do transfer"));
  expect(await screen.findByText(/^Transferred to Mauricio Bergancia · by /)).toBeInTheDocument();
  expect(screen.getByText("11 records shown · Newest first")).toBeInTheDocument();
});
