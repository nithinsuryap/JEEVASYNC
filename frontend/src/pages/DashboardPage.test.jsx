import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, beforeEach } from "vitest";
import { vi } from "vitest";
import DashboardPage from "./DashboardPage";

const mocks = vi.hoisted(() => ({ summary: async () => ({}) }));

vi.mock("../api/dashboard", () => ({ dashboardApi: { summary: (...a) => mocks.summary(...a) } }));
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { fullName: "Asha Rao" } }) }));

const base = {
  fullName: "Asha Rao",
  currency: "INR",
  totalDocuments: 5,
  pendingTasks: 3,
  upcomingReminders: 2,
  monthlyExpenses: 125,
  currentBudget: null,
  spendingByCategory: [],
  recentExpenses: [],
  spendingTrend: [],
  subscriptionStats: { activeCount: 1, activeMonthlyCost: 99, renewalsNext7Days: 0, renewalsNext30Days: 1 },
  upcomingSubscriptions: [],
};

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  );
}

describe("DashboardPage", () => {
  beforeEach(() => { mocks.summary = async () => base; });

  it("shows live document, task, reminder, and expense totals", async () => {
    renderDashboard();
    expect(await screen.findByText("5")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText(/125\.00/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Asha");
  });

  it("keeps the unavailable state for a null metric", async () => {
    mocks.summary = async () => ({ ...base, totalDocuments: null });
    renderDashboard();
    expect(await screen.findByText("Not available yet")).toBeInTheDocument();
  });

  it("hides development progress labels and keeps available quick actions enabled", async () => {
    renderDashboard();
    expect(await screen.findByRole("heading", { name: "Quick actions" })).toBeInTheDocument();
    expect(screen.queryByText("Build progress")).not.toBeInTheDocument();
    expect(screen.queryByText("Done")).not.toBeInTheDocument();
    expect(screen.queryByText("Planned")).not.toBeInTheDocument();
    expect(screen.queryByText("Soon")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload document" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Ask assistant" })).toBeEnabled();
  });

  it("shows an error with Retry that reloads", async () => {
    let calls = 0;
    mocks.summary = async () => {
      calls += 1;
      if (calls === 1) throw { response: { data: { message: "Boom" } } };
      return base;
    };
    renderDashboard();
    expect(await screen.findByText("Boom")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("5")).toBeInTheDocument();
  });
});
