import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CalendarPage from "./CalendarPage";
import { dateInTimezone } from "../lib/calendar";

const mocks = vi.hoisted(() => ({ events: vi.fn() }));
vi.mock("../api/calendar", () => ({ calendarApi: { events: (...args) => mocks.events(...args) } }));
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { timezone: "UTC" } }) }));

function LocationReader() {
  const location = useLocation();
  return <output data-testid="location-state">{JSON.stringify(location.state)}</output>;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/calendar"]}>
      <Routes>
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/reminders" element={<LocationReader />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("CalendarPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.events.mockResolvedValue([
      {
        id: 12,
        type: "REMINDER",
        title: "Dentist",
        description: "Bring x-rays",
        date: dateInTimezone(new Date(), "UTC"),
        time: "09:30:00",
        status: "PENDING",
        priority: "HIGH",
        overdue: false,
      },
    ]);
  });

  it("loads actual calendar events, supports week view and opens event details", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText("Dentist")).toBeInTheDocument();
    expect(mocks.events).toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Week" }));
    await waitFor(() => expect(mocks.events).toHaveBeenCalledTimes(2));
    await user.click(screen.getAllByRole("button", { name: /Dentist/ })[0]);
    expect(screen.getByRole("dialog", { name: "Dentist" })).toHaveTextContent("Bring x-rays");
  });

  it("opens reminder creation prefilled with the selected calendar date", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Dentist");
    await user.click(screen.getByRole("button", { name: "Add reminder" }));

    expect(screen.getByTestId("location-state")).toHaveTextContent('"createReminderDate"');
  });

  it("shows a load error instead of an empty calendar and retries", async () => {
    const user = userEvent.setup();
    mocks.events.mockRejectedValueOnce({
      response: { data: { message: "Calendar unavailable" } },
    });
    renderPage();

    expect(await screen.findByText("Calendar unavailable")).toBeInTheDocument();
    expect(screen.getByText("Calendar events could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("Nothing scheduled")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Dentist")).toBeInTheDocument();
    expect(mocks.events).toHaveBeenCalledTimes(2);
  });
});
