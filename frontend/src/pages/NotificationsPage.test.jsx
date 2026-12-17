import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NotificationsPage from "./NotificationsPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  unreadCount: vi.fn(),
  markRead: vi.fn(),
  markAllRead: vi.fn(),
}));
vi.mock("../api/notifications", () => ({
  notificationsApi: Object.fromEntries(
    Object.entries(mocks).map(([name, fn]) => [name, (...args) => fn(...args)])
  ),
}));

describe("NotificationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.list.mockResolvedValue([{
      id: 3,
      title: "Reminder due: Dentist",
      message: "Your appointment is today.",
      createdAt: "2027-01-15T09:00:00Z",
      readAt: null,
      type: "REMINDER_DUE",
    }]);
    mocks.unreadCount.mockResolvedValue(1);
    mocks.markRead.mockResolvedValue({
      id: 3,
      title: "Reminder due: Dentist",
      message: "Your appointment is today.",
      createdAt: "2027-01-15T09:00:00Z",
      readAt: "2027-01-15T09:01:00Z",
    });
  });

  it("displays stored notifications and marks an item as read", async () => {
    const user = userEvent.setup();
    render(<NotificationsPage />);

    expect(await screen.findByText("Reminder due: Dentist")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark read" }));
    expect(mocks.markRead).toHaveBeenCalledWith(3);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Mark read" })).not.toBeInTheDocument());
  });

  it("does not show the caught-up state after a failed load and can retry", async () => {
    const user = userEvent.setup();
    mocks.list.mockRejectedValueOnce({
      response: { data: { message: "Notifications unavailable" } },
    });
    render(<NotificationsPage />);

    expect(await screen.findByText("Notifications unavailable")).toBeInTheDocument();
    expect(screen.getByText("Notifications could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("You're all caught up")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Reminder due: Dentist")).toBeInTheDocument();
  });
});
