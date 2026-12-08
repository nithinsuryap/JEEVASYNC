import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, beforeEach } from "vitest";
import { vi } from "vitest";
import DashboardPage from "./DashboardPage";

const mocks = vi.hoisted(() => ({ summary: async () => ({}) }));

vi.mock("../api/dashboard", () => ({ dashboardApi: { summary: (...a) => mocks.summary(...a) } }));
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { fullName: "Asha Rao" } }) }));

const base = { fullName: "Asha Rao", currency: "INR", totalDocuments: null, pendingTasks: null, upcomingReminders: null, monthlyExpenses: null };

describe("DashboardPage", () => {
  beforeEach(() => { mocks.summary = async () => base; });

  it("shows 'Not available yet' for modules that are not built", async () => {
    render(<DashboardPage />);
    expect(await screen.findAllByText("Not available yet")).toHaveLength(4);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Asha");
  });

  it("shows a real value when the API provides one", async () => {
    mocks.summary = async () => ({ ...base, totalDocuments: 5 });
    render(<DashboardPage />);
    expect(await screen.findByText("5")).toBeInTheDocument();
    expect(screen.getAllByText("Not available yet")).toHaveLength(3);
  });

  it("shows an error with Retry that reloads", async () => {
    let calls = 0;
    mocks.summary = async () => {
      calls += 1;
      if (calls === 1) throw { response: { data: { message: "Boom" } } };
      return base;
    };
    render(<DashboardPage />);
    expect(await screen.findByText("Boom")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findAllByText("Not available yet")).toHaveLength(4);
  });
});
