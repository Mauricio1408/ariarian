import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { buildSeed } from "@/lib/seed";
import { StoreProvider } from "@/lib/store";
import { MotionProvider } from "./motion-provider";
import { PreferencesTab } from "@/components/shell/settings-modal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const KEY = "ariarian:v5";

function save(settings: object) {
  const seed = buildSeed();
  localStorage.setItem(KEY, JSON.stringify({ ...seed, role: "admin", session: null, registryEmpty: false, seq: 1, settings }));
}

function mount() {
  return render(
    <StoreProvider>
      <MotionProvider>
        <PreferencesTab />
      </MotionProvider>
    </StoreProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.motion;
});
afterEach(cleanup);

describe("MotionProvider", () => {
  it("marks the document reduced when settings.reduceMotion is true", async () => {
    save({ ...buildSeed().settings, reduceMotion: true });
    mount();
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe("reduced"));
  });

  it("falls back to the system setting for saved state without reduceMotion", async () => {
    const legacy: Record<string, unknown> = { ...buildSeed().settings };
    delete legacy.reduceMotion; // pre-v5.1 saves never had the key
    save(legacy);
    mount();
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe("system"));
    expect(screen.getByRole("switch", { name: "Interface motion" })).toHaveAttribute("aria-checked", "true");
  });

  it("flips the setting from the Interface motion toggle and keeps it across remounts", async () => {
    const user = userEvent.setup();
    const first = mount();
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe("system"));
    await user.click(screen.getByRole("switch", { name: "Interface motion" }));
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe("reduced"));
    first.unmount();

    mount();
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe("reduced"));
    expect(screen.getByRole("switch", { name: "Interface motion" })).toHaveAttribute("aria-checked", "false");
  });
});
