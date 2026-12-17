import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ExpensesPage from "./ExpensesPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  analytics: vi.fn(),
  current: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  createBudget: vi.fn(),
  updateBudget: vi.fn(),
}));

vi.mock("../api/expenses", () => ({
  expensesApi: {
    list: (...args) => mocks.list(...args),
    analytics: (...args) => mocks.analytics(...args),
    create: (...args) => mocks.create(...args),
    update: (...args) => mocks.update(...args),
    delete: (...args) => mocks.remove(...args),
  },
}));

vi.mock("../api/budgets", () => ({
  budgetsApi: {
    current: (...args) => mocks.current(...args),
    create: (...args) => mocks.createBudget(...args),
    update: (...args) => mocks.updateBudget(...args),
  },
}));

vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { currency: "INR", timezone: "Asia/Kolkata" } }) }));

const expense = {
  id: 5,
  title: "Lunch",
  description: "Office meal",
  amount: 125,
  category: "FOOD",
  expenseDate: "2026-12-10",
  paymentMethod: "UPI",
};

function renderPage() {
  return render(<MemoryRouter><ExpensesPage /></MemoryRouter>);
}

describe("ExpensesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.list.mockResolvedValue([expense]);
    mocks.analytics.mockResolvedValue({
      month: "2026-12",
      totalSpent: 125,
      expenseCount: 1,
      categories: [{ category: "FOOD", amount: 125, expenseCount: 1 }],
      recentExpenses: [expense],
      spendingTrend: [{ month: "2026-12", totalSpent: 125, expenseCount: 1 }],
    });
    mocks.current.mockResolvedValue({
      id: 3,
      amount: 500,
      spent: 125,
      remaining: 375,
      usagePercentage: 25,
      warning: "NONE",
    });
    mocks.create.mockResolvedValue({});
    mocks.update.mockResolvedValue({});
    mocks.remove.mockResolvedValue({});
    mocks.createBudget.mockResolvedValue({});
    mocks.updateBudget.mockResolvedValue({});
  });

  it("loads real expense totals and sends search and category filters", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText("Lunch")).toBeInTheDocument();
    expect(screen.getByText("Expenses this month", { selector: "p" }).parentElement.parentElement).toHaveTextContent("1");
    await user.selectOptions(screen.getByLabelText("Category"), "FOOD");
    await user.type(screen.getByRole("searchbox", { name: "Search expenses" }), "office");

    await waitFor(() => {
      expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({
        search: "office",
        category: "FOOD",
      }));
    });
  });

  it("creates an expense and refreshes the expense and budget data", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Lunch");
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Title"), "Bus fare");
    await user.type(within(dialog).getByLabelText("Amount"), "40");
    await user.click(within(dialog).getByRole("button", { name: "Add expense" }));

    expect(await screen.findByText("Expense added.")).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      title: "Bus fare",
      amount: 40,
      category: "FOOD",
      paymentMethod: "UPI",
    }));
    await waitFor(() => expect(mocks.analytics).toHaveBeenCalledTimes(2));
  });

  it("saves a monthly budget through the budget API", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Lunch");
    const budgetField = screen.getByLabelText("Budget amount");
    await user.clear(budgetField);
    await user.type(budgetField, "1000");
    await user.click(screen.getByRole("button", { name: "Update budget" }));

    await waitFor(() => expect(mocks.updateBudget).toHaveBeenCalledWith(
      3, expect.objectContaining({ amount: 1000 })
    ));
    expect(await screen.findByText("Monthly budget saved.")).toBeInTheDocument();
  });

  it("shows loading errors and a useful empty state", async () => {
    mocks.list.mockRejectedValueOnce({ response: { data: { message: "Expenses unavailable" } } });
    renderPage();
    expect(await screen.findByText("Expenses unavailable")).toBeInTheDocument();
    expect(screen.getByText("Expense history could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("No expenses found")).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Lunch")).toBeInTheDocument();

    mocks.list.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No expenses found")).toBeInTheDocument();
  });
});
