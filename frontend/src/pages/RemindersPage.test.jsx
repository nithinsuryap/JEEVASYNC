import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RemindersPage from "./RemindersPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  upcoming: vi.fn(),
  overdue: vi.fn(),
  stats: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  complete: vi.fn(),
  dismiss: vi.fn(),
  delete: vi.fn(),
}));

let reminders;

vi.mock("../api/reminders", () => ({
  remindersApi: Object.fromEntries(
    Object.entries(mocks).map(([name, fn]) => [name, (...args) => fn(...args)])
  ),
}));
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { timezone: "Asia/Kolkata" } }) }));

function renderPage() {
  return render(<MemoryRouter><RemindersPage /></MemoryRouter>);
}

function getStats(label) {
  return screen.getByText(label, { selector: "p" }).parentElement.parentElement;
}

describe("RemindersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reminders = [{
      id: 8,
      title: "Doctor appointment",
      description: "Bring reports",
      reminderDateTime: "2027-01-15T10:30:00",
      status: "PENDING",
      priority: "HIGH",
      overdue: false,
    }];
    mocks.list.mockImplementation(async ({ status } = {}) =>
      reminders.filter((item) => !status || item.status === status)
    );
    mocks.upcoming.mockImplementation(async () => reminders.filter((item) => item.status === "PENDING"));
    mocks.overdue.mockImplementation(async () => []);
    mocks.stats.mockImplementation(async () => ({
      total: reminders.length,
      pending: reminders.filter((item) => item.status === "PENDING").length,
      upcoming: reminders.filter((item) => item.status === "PENDING").length,
      overdue: 0,
      completed: reminders.filter((item) => item.status === "COMPLETED").length,
      dismissed: 0,
    }));
    mocks.create.mockImplementation(async (payload) => {
      const item = { ...payload, id: 9, status: "PENDING", overdue: false };
      reminders.push(item);
      return item;
    });
    mocks.complete.mockImplementation(async (id) => {
      const item = reminders.find((entry) => entry.id === id);
      item.status = "COMPLETED";
      return item;
    });
    mocks.dismiss.mockImplementation(async (id) => {
      const item = reminders.find((entry) => entry.id === id);
      item.status = "DISMISSED";
      return item;
    });
    mocks.delete.mockImplementation(async (id) => {
      reminders = reminders.filter((entry) => entry.id !== id);
    });
  });

  it("loads real upcoming reminders and summary statistics", async () => {
    renderPage();

    expect(await screen.findByText("Doctor appointment")).toBeInTheDocument();
    expect(mocks.upcoming).toHaveBeenCalled();
    expect(getStats("Upcoming")).toHaveTextContent("1");
    expect(screen.getByText("HIGH")).toBeInTheDocument();
    expect(screen.getByText(/2027 at 10:30/)).toBeInTheDocument();
  });

  it("creates a reminder with local date-time and refreshes the list and statistics", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Doctor appointment");
    await user.click(screen.getByRole("button", { name: "Create reminder" }));

    const dialog = screen.getByRole("dialog", { name: "Create reminder" });
    await user.type(within(dialog).getByLabelText("Title"), "Call the clinic");
    fireEvent.change(within(dialog).getByLabelText("Date and time"), {
      target: { value: "2027-01-16T11:45" },
    });
    await user.click(within(dialog).getByRole("button", { name: "Create reminder" }));

    expect(await screen.findByText("Reminder created.")).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledWith({
      title: "Call the clinic",
      description: null,
      reminderDateTime: "2027-01-16T11:45",
      priority: "MEDIUM",
    });
    await waitFor(() => {
      expect(mocks.upcoming).toHaveBeenCalledTimes(2);
      expect(mocks.stats).toHaveBeenCalledTimes(2);
    });
  });

  it("completes a reminder and refreshes it out of upcoming", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Doctor appointment");
    await user.click(screen.getByRole("button", { name: "Complete Doctor appointment" }));

    expect(mocks.complete).toHaveBeenCalledWith(8);
    expect(await screen.findByText("Reminder completed.")).toBeInTheDocument();
    await waitFor(() => expect(mocks.stats).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Doctor appointment")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Completed" }));
    expect(await screen.findByText("Doctor appointment")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledWith({ status: "COMPLETED" });
    expect(getStats("Completed")).toHaveTextContent("1");
  });

  it("searches titles within the selected reminder filter", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Doctor appointment");
    const search = screen.getByRole("searchbox", { name: "Search reminders" });
    await user.type(search, "dentist");

    expect(await screen.findByText("No matching reminders")).toBeInTheDocument();
    await user.clear(search);
    expect(await screen.findByText("Doctor appointment")).toBeInTheDocument();
  });

  it("asks for confirmation before deleting a reminder", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("Doctor appointment");
    await user.click(screen.getByRole("button", { name: "Delete Doctor appointment" }));
    expect(mocks.delete).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: "Delete reminder?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete reminder" }));

    expect(await screen.findByText("Reminder deleted.")).toBeInTheDocument();
    expect(mocks.delete).toHaveBeenCalledWith(8);
  });
});
