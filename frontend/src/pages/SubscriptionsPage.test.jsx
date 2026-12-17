import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SubscriptionsPage from "./SubscriptionsPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  upcoming: vi.fn(),
  stats: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  updateStatus: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("../api/subscriptions", () => ({
  subscriptionsApi: {
    list: (...args) => mocks.list(...args),
    upcoming: (...args) => mocks.upcoming(...args),
    stats: (...args) => mocks.stats(...args),
    create: (...args) => mocks.create(...args),
    update: (...args) => mocks.update(...args),
    updateStatus: (...args) => mocks.updateStatus(...args),
    delete: (...args) => mocks.remove(...args),
  },
}));

vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { currency: "INR", timezone: "Asia/Kolkata" } }) }));

const subscription = {
  id: 7,
  name: "Music plan",
  amount: 99,
  monthlyEquivalent: 99,
  billingCycle: "MONTHLY",
  nextBillingDate: "2027-01-10",
  category: "ENTERTAINMENT",
  paymentMethod: "CARD",
  status: "ACTIVE",
  description: "",
};

function renderPage() {
  return render(<MemoryRouter><SubscriptionsPage /></MemoryRouter>);
}

describe("SubscriptionsPage", () => {
  let currentStatus;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    currentStatus = "ACTIVE";
    mocks.list.mockImplementation(async () => [{ ...subscription, status: currentStatus }]);
    mocks.upcoming.mockResolvedValue([subscription]);
    mocks.stats.mockResolvedValue({
      activeCount: 1,
      activeMonthlyCost: 99,
      renewalsNext7Days: 0,
      renewalsNext30Days: 1,
    });
    mocks.create.mockResolvedValue({});
    mocks.update.mockResolvedValue({});
    mocks.updateStatus.mockImplementation(async (_id, status) => { currentStatus = status; });
    mocks.remove.mockResolvedValue({});
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("shows active subscription cost and upcoming renewal", async () => {
    renderPage();
    expect(await screen.findAllByText("Music plan")).toHaveLength(2);
    expect(screen.getByText("Renewing in 30 days", { selector: "p" }).parentElement.parentElement).toHaveTextContent("1");
    expect(mocks.upcoming).toHaveBeenCalledWith(30);
  });

  it("creates a subscription with the selected billing cycle", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("Music plan");
    await user.click(screen.getByRole("button", { name: "Add subscription" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Subscription name"), "Cloud storage");
    await user.type(within(dialog).getByLabelText("Amount per billing cycle"), "30");
    await user.selectOptions(within(dialog).getByLabelText("Billing cycle"), "YEARLY");
    await user.click(within(dialog).getByRole("button", { name: "Add subscription" }));

    expect(await screen.findByText("Subscription added.")).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Cloud storage",
      amount: 30,
      billingCycle: "YEARLY",
      status: "ACTIVE",
    }));
  });

  it("pauses and resumes active subscriptions through status updates", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText("Music plan");
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(mocks.updateStatus).toHaveBeenLastCalledWith(7, "PAUSED");
    await user.click(await screen.findByRole("button", { name: "Resume" }));
    expect(mocks.updateStatus).toHaveBeenLastCalledWith(7, "ACTIVE");
  });

  it("shows a load error instead of an empty list and retries", async () => {
    const user = userEvent.setup();
    mocks.list.mockRejectedValueOnce({
      response: { data: { message: "Subscriptions unavailable" } },
    });
    renderPage();

    expect(await screen.findByText("Subscriptions unavailable")).toBeInTheDocument();
    expect(screen.getByText("Subscriptions could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("No subscriptions found")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findAllByText("Music plan")).toHaveLength(2);
  });
});
