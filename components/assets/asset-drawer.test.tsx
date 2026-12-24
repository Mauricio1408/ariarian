import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useStore, StoreProvider } from "@/lib/store";
import { AssetDrawer } from "./asset-drawer";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const ID = "DOST-2023-0117";

function Harness() {
  const { dispatch } = useStore();
  return <AssetDrawer assetId={ID} onClose={() => {}} onTransfer={() => {}} onDelete={() => dispatch({ type: "removeAssets", ids: [ID] })} />;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

it.each(["Overview", "Service", "Value", "Documents"])("survives deleting the open asset from the %s tab", async (tab) => {
  const user = userEvent.setup();
  render(<StoreProvider><p>Registry</p><Harness /></StoreProvider>);
  const drawer = await screen.findByRole("dialog", { name: "Asset details" });
  await user.click(within(drawer).getByRole("tab", { name: tab }));
  await user.click(within(drawer).getByRole("button", { name: "Delete" }));
  expect(screen.getByText("Registry")).toBeInTheDocument();
});
