import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { buildSeed, CUSTODIAN_ID, ME_ID } from "@/lib/seed";
import { StoreProvider } from "@/lib/store";
import { ShellProvider } from "@/components/shell/shell-context";
import DashboardPage from "@/app/(app)/page";
import { Dashboard } from "./dashboard";
import { DASH_CARDS, DashboardActions } from "./customize";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// jsdom has no IntersectionObserver; CountUp waits for one.
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const KEY = "ariarian:v5";

function save(settings: object) {
  const seed = buildSeed();
  localStorage.setItem(KEY, JSON.stringify({ ...seed, role: "admin", session: null, registryEmpty: false, seq: 1, settings }));
}

function mount(withActions = false) {
  return render(
    <StoreProvider>
      {withActions && <DashboardActions />}
      <Dashboard />
    </StoreProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});
afterEach(cleanup);

describe("Dashboard grid", () => {
  it("renders all seven card headings", () => {
    mount();
    for (const card of DASH_CARDS) {
      expect(screen.getByRole("heading", { name: card.label })).toBeInTheDocument();
    }
  });

  it.each([
    ["Total assets", "/assets"],
    ["Net book value", "/financial-reports"],
    ["Open work orders", "/maintenance"],
    ["Under warranty", "/?view=warranty"],
  ])("links the %s card to %s", (label, href) => {
    mount();
    const figures = within(screen.getByRole("region", { name: "Key figures" }));
    expect(figures.getByRole("link", { name: new RegExp(label) })).toHaveAttribute("href", href);
  });

  it("hides cards listed in saved settings.dashboardHidden", async () => {
    save({ ...buildSeed().settings, dashboardHidden: ["warranty", "activity"] });
    mount();
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Warranty coverage" })).not.toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Recent activity" })).not.toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Portfolio value" })).toBeInTheDocument();
  });

  it("shows the empty state when all cards are hidden and restores them on Show all cards", async () => {
    const user = userEvent.setup();
    save({ ...buildSeed().settings, dashboardHidden: DASH_CARDS.map((c) => c.id) });
    mount();
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "All cards are hidden" })).toBeInTheDocument();
    });
    expect(screen.getByText("Turn cards back on in Customize.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show all cards" }));
    await waitFor(() => {
      for (const card of DASH_CARDS) {
        expect(screen.getByRole("heading", { name: card.label })).toBeInTheDocument();
      }
    });
  });

  it("toggles a card from DashboardActions Customize popover and persists to localStorage", async () => {
    const user = userEvent.setup();
    mount(true);
    await waitFor(() => expect(localStorage.getItem(KEY)).not.toBeNull());

    await user.click(screen.getByRole("button", { name: "Customize" }));
    const toggle = screen.getByRole("switch", { name: "Warranty coverage" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(toggle);

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Warranty coverage" })).not.toBeInTheDocument();
    });
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      expect(saved.settings?.dashboardHidden).toContain("warranty");
    });
  });

  it.each([["admin", ME_ID], ["custodian", CUSTODIAN_ID]])("greets the signed-in %s by first name", async (role, employeeId) => {
    const seed = buildSeed();
    localStorage.setItem(KEY, JSON.stringify({ ...seed, role, session: { employeeId, remember: true }, registryEmpty: false, seq: 1 }));
    render(<StoreProvider><ShellProvider><DashboardPage /></ShellProvider></StoreProvider>);
    const first = seed.employees.find((e) => e.id === employeeId)!.name.split(" ")[0];
    expect(await screen.findByRole("heading", { level: 1, name: `Hello, ${first}` })).toBeInTheDocument();
  });

  it("hides portfolio-wide peso totals from custodians", async () => {
    const seed = buildSeed();
    localStorage.setItem(KEY, JSON.stringify({ ...seed, role: "custodian", session: { employeeId: CUSTODIAN_ID, remember: true }, registryEmpty: false, seq: 1 }));
    mount();
    await waitFor(() => expect(screen.queryByText("Net book value")).not.toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "Portfolio value" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Assets by category" })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("₱");
  });
});
