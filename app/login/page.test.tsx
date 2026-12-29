import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StoreProvider, useStore } from "@/lib/store";
import { CUSTODIAN_ID, ME_ID } from "@/lib/seed";
import LoginPage from "./page";

const replace = vi.fn();
const router = { push: vi.fn(), replace };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

function SessionProbe() {
  const { state } = useStore();
  return (
    <>
      <span data-testid="session-employee-id">{state.session?.employeeId ?? ""}</span>
      <span data-testid="session-role">{state.role}</span>
    </>
  );
}

function renderLogin() {
  return render(
    <StoreProvider>
      <LoginPage />
      <SessionProbe />
    </StoreProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  replace.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("LoginPage", () => {
  it("signs in ME_ID as admin and redirects when clicking the Admin demo button", () => {
    vi.useFakeTimers();
    renderLogin();

    const adminButton = screen.getByRole("button", { name: /admin/i });
    expect(adminButton).toHaveTextContent("Ramon Villanueva");

    fireEvent.click(adminButton);
    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(screen.getByTestId("session-employee-id")).toHaveTextContent(ME_ID);
    expect(screen.getByTestId("session-role")).toHaveTextContent("admin");
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("signs in CUSTODIAN_ID as custodian when clicking the Custodian demo button", () => {
    vi.useFakeTimers();
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: /custodian/i }));
    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(screen.getByTestId("session-employee-id")).toHaveTextContent(CUSTODIAN_ID);
    expect(screen.getByTestId("session-role")).toHaveTextContent("custodian");
  });

  it("shows an error and starts no session for an unknown email", () => {
    vi.useFakeTimers();
    renderLogin();

    fireEvent.change(screen.getByLabelText("Work email", { selector: "input" }), {
      target: { value: "unknown@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText(/We couldn't find an account for that email/i)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(screen.getByTestId("session-employee-id")).toBeEmptyDOMElement();
  });

  it("shows an error and starts no session when password is empty", () => {
    renderLogin();

    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Enter your password to continue.")).toBeInTheDocument();
    expect(screen.getByTestId("session-employee-id")).toBeEmptyDOMElement();
  });

  it("signs in CUSTODIAN_ID as custodian for juandelacruz@example.com with any password", () => {
    vi.useFakeTimers();
    renderLogin();

    fireEvent.change(screen.getByLabelText("Work email", { selector: "input" }), {
      target: { value: "juandelacruz@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password", { selector: "input" }), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(screen.getByTestId("session-employee-id")).toHaveTextContent(CUSTODIAN_ID);
    expect(screen.getByTestId("session-role")).toHaveTextContent("custodian");
  });
});
