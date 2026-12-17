import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GlobalSearch from "./GlobalSearch";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  search: vi.fn(),
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mocks.navigate };
});

vi.mock("../../api/search", () => ({
  searchApi: { search: (...args) => mocks.search(...args) },
}));

const taskResult = {
  category: "Tasks",
  results: [{
    type: "TASK",
    id: 21,
    title: "Review quarterly plan",
    description: "Prepare the final review.",
  }],
};

function renderSearch() {
  return render(
    <MemoryRouter>
      <GlobalSearch />
    </MemoryRouter>
  );
}

describe("GlobalSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.search.mockResolvedValue({ query: "plan", groups: [taskResult] });
  });

  it("debounces non-empty queries and renders grouped results", async () => {
    const user = userEvent.setup();
    renderSearch();
    const input = screen.getByRole("combobox", { name: /search tasks/i });
    await user.type(input, "plan");

    expect(mocks.search).not.toHaveBeenCalled();

    expect(await screen.findByRole("option", { name: /review quarterly plan/i })).toBeInTheDocument();
    expect(mocks.search).toHaveBeenCalledTimes(1);
    expect(mocks.search).toHaveBeenCalledWith("plan", expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it("does not call the API for an empty query and can clear entered text", async () => {
    const user = userEvent.setup();
    renderSearch();
    const input = screen.getByRole("combobox", { name: /search tasks/i });

    await user.type(input, "plan");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    await new Promise((resolve) => window.setTimeout(resolve, 300));

    expect(input).toHaveValue("");
    expect(mocks.search).not.toHaveBeenCalled();
  });

  it("shows a friendly message when no records match", async () => {
    const user = userEvent.setup();
    mocks.search.mockResolvedValue({ query: "missing", groups: [] });
    renderSearch();

    await user.type(screen.getByRole("combobox", { name: /search tasks/i }), "missing");

    expect(await screen.findByText("No results found.")).toBeInTheDocument();
  });

  it("shows a safe error and retries the failed request", async () => {
    const user = userEvent.setup();
    mocks.search.mockRejectedValueOnce(new Error("Internal database details"));
    renderSearch();
    await user.type(screen.getByRole("combobox", { name: /search tasks/i }), "plan");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Search is temporarily unavailable. Please try again."
    );
    expect(screen.queryByText("Internal database details")).not.toBeInTheDocument();

    mocks.search.mockResolvedValueOnce({ query: "plan", groups: [taskResult] });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("option", { name: /review quarterly plan/i })).toBeInTheDocument();
  });

  it("opens a result's existing route using keyboard selection", async () => {
    const user = userEvent.setup();
    renderSearch();
    const input = screen.getByRole("combobox", { name: /search tasks/i });
    await user.type(input, "plan");
    await screen.findByRole("option", { name: /review quarterly plan/i });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith("/tasks"));
  });

  it("navigates when a result is clicked", async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.type(screen.getByRole("combobox", { name: /search tasks/i }), "plan");
    await user.click(await screen.findByRole("option", { name: /review quarterly plan/i }));

    expect(mocks.navigate).toHaveBeenCalledWith("/tasks");
  });

  it("clears the query and closes results with Escape", async () => {
    const user = userEvent.setup();
    renderSearch();
    const input = screen.getByRole("combobox", { name: /search tasks/i });
    await user.type(input, "plan");
    await screen.findByRole("option", { name: /review quarterly plan/i });
    await user.keyboard("{Escape}");

    expect(input).toHaveValue("");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
