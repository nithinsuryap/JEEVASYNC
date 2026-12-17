import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import TasksPage from "./TasksPage";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  stats: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  updateStatus: vi.fn(),
  delete: vi.fn(),
}));

let persistedTasks;

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function isPastDue(task) {
  return task.status !== "COMPLETED" &&
    Boolean(task.dueDate) &&
    task.dueDate < localDateString(new Date());
}

vi.mock("../api/tasks", () => ({
  tasksApi: {
    list: (...args) => mocks.list(...args),
    stats: (...args) => mocks.stats(...args),
    create: (...args) => mocks.create(...args),
    update: (...args) => mocks.update(...args),
    updateStatus: (...args) => mocks.updateStatus(...args),
    delete: (...args) => mocks.delete(...args),
  },
}));

const task = {
  id: 21,
  title: "Finish report",
  description: "Send the draft for review.",
  status: "TODO",
  priority: "HIGH",
  dueDate: "2026-12-20",
};

function renderPage() {
  return render(
    <MemoryRouter>
      <TasksPage />
    </MemoryRouter>
  );
}

function expectStats({ pending, inProgress, completed, overdue = 0 }) {
  const valueFor = (label) =>
    screen.getByText(label, { selector: "p" }).parentElement.parentElement;
  expect(valueFor("Pending tasks")).toHaveTextContent(String(pending));
  expect(valueFor("In progress")).toHaveTextContent(String(inProgress));
  expect(valueFor("Completed")).toHaveTextContent(String(completed));
  expect(valueFor("Overdue")).toHaveTextContent(String(overdue));
}

describe("TasksPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    persistedTasks = [{ ...task, overdue: isPastDue(task) }];
    mocks.list.mockImplementation(async (filters = {}) =>
      persistedTasks.filter((item) =>
        (!filters.overdue || item.overdue) &&
        (!filters.status || item.status === filters.status) &&
        (!["TODO", "IN_PROGRESS"].includes(filters.status) || !item.overdue) &&
        (!filters.priority || item.priority === filters.priority) &&
        (!filters.search || item.title.toLowerCase().includes(filters.search.toLowerCase()))
      )
    );
    mocks.stats.mockImplementation(async () => ({
      total: persistedTasks.length,
      todo: persistedTasks.filter((item) => item.status === "TODO" && !item.overdue).length,
      inProgress: persistedTasks.filter((item) => item.status === "IN_PROGRESS" && !item.overdue).length,
      completed: persistedTasks.filter((item) => item.status === "COMPLETED").length,
      overdue: persistedTasks.filter((item) => item.overdue).length,
    }));
    mocks.create.mockImplementation(async (newTask) => {
      const created = { ...newTask, id: 22, status: "TODO" };
      persistedTasks.push(created);
      return created;
    });
    mocks.update.mockImplementation(async (id, updated) => {
      const index = persistedTasks.findIndex((item) => item.id === id);
      persistedTasks[index] = { ...persistedTasks[index], ...updated };
      persistedTasks[index].overdue = isPastDue(persistedTasks[index]);
      return persistedTasks[index];
    });
    mocks.updateStatus.mockImplementation(async (id, status) => {
      const item = persistedTasks.find((candidate) => candidate.id === id);
      item.status = status;
      item.overdue = isPastDue(item);
      return item;
    });
    mocks.delete.mockImplementation(async (id) => {
      persistedTasks = persistedTasks.filter((item) => item.id !== id);
    });
  });

  it("loads task data, status filters, priority filters and task search", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(
      screen.getByText("Total tasks", { selector: "p" }).parentElement.parentElement
    ).toHaveTextContent("1");
    await user.click(screen.getByRole("button", { name: "To Do" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter tasks by priority" }), "HIGH");
    await user.type(screen.getByRole("searchbox", { name: "Search tasks by title" }), "report");

    await waitFor(() => {
      expect(mocks.list).toHaveBeenLastCalledWith({
        status: "TODO",
        priority: "HIGH",
        search: "report",
      });
    });
  });

  it("creates a task and reloads tasks and statistics", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Finish report");
    await user.click(screen.getByRole("button", { name: "Create task" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Title"), "Call dentist");
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));

    expect(await screen.findByText("Task created.")).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledWith({
      title: "Call dentist",
      description: null,
      priority: "MEDIUM",
      dueDate: null,
    });
    await waitFor(() => {
      expect(mocks.list).toHaveBeenCalledTimes(2);
      expect(mocks.stats).toHaveBeenCalledTimes(2);
    });
  });

  it("confirms deletion before deleting and refreshing the summary", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Finish report");
    await user.click(screen.getByRole("button", { name: "Delete Finish report" }));
    expect(mocks.delete).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: "Delete task?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete task" }));

    expect(await screen.findByText("Task deleted.")).toBeInTheDocument();
    expect(mocks.delete).toHaveBeenCalledWith(21);
    await waitFor(() => expect(mocks.stats).toHaveBeenCalledTimes(2));
  });

  it("moves TODO to IN_PROGRESS, filters by it, and retains it after reload", async () => {
    const user = userEvent.setup();
    const page = renderPage();

    await screen.findByText("Finish report");
    expectStats({ pending: 1, inProgress: 0, completed: 0 });
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Change status for Finish report" }),
      "IN_PROGRESS"
    );

    expect(mocks.updateStatus).toHaveBeenCalledWith(21, "IN_PROGRESS");
    expect(await screen.findByText("Task status updated.")).toBeInTheDocument();
    await waitFor(() => expectStats({ pending: 0, inProgress: 1, completed: 0 }));

    await user.click(screen.getByRole("button", { name: "In Progress" }));
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ status: "IN_PROGRESS" });
    expect(
      screen.getByRole("combobox", { name: "Change status for Finish report" })
    ).toHaveValue("IN_PROGRESS");

    page.unmount();
    renderPage();
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Change status for Finish report" })
    ).toHaveValue("IN_PROGRESS");
    expectStats({ pending: 0, inProgress: 1, completed: 0 });
  });

  it("moves IN_PROGRESS to COMPLETED and shows the task in the Completed filter after reload", async () => {
    const user = userEvent.setup();
    persistedTasks = [{ ...task, status: "IN_PROGRESS" }];
    const page = renderPage();

    await screen.findByText("Finish report");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Change status for Finish report" }),
      "COMPLETED"
    );

    expect(mocks.updateStatus).toHaveBeenCalledWith(21, "COMPLETED");
    await waitFor(() => expectStats({ pending: 0, inProgress: 0, completed: 1 }));

    await user.click(screen.getByRole("button", { name: "Completed" }));
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ status: "COMPLETED" });
    expect(
      screen.getByRole("combobox", { name: "Change status for Finish report" })
    ).toHaveValue("COMPLETED");

    page.unmount();
    renderPage();
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Change status for Finish report" })
    ).toHaveValue("COMPLETED");
  });

  it("returns a completed task to TODO and refreshes the pending count", async () => {
    const user = userEvent.setup();
    persistedTasks = [{ ...task, status: "COMPLETED" }];
    renderPage();

    await screen.findByText("Finish report");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Change status for Finish report" }),
      "TODO"
    );

    expect(mocks.updateStatus).toHaveBeenCalledWith(21, "TODO");
    await waitFor(() => expectStats({ pending: 1, inProgress: 0, completed: 0 }));
  });

  it("shows overdue TODO tasks only in Overdue and removes them when completed", async () => {
    const user = userEvent.setup();
    persistedTasks = [{
      ...task,
      dueDate: localDateOffset(-1),
      overdue: true,
    }];
    renderPage();

    expect(await screen.findByText("OVERDUE")).toBeInTheDocument();
    expectStats({ pending: 0, inProgress: 0, completed: 0, overdue: 1 });
    await user.click(screen.getByRole("button", { name: "To Do" }));
    expect(await screen.findByText("No matching tasks")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ status: "TODO" });

    await user.click(screen.getByRole("button", { name: "Overdue" }));
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ overdue: true });
    expect(
      screen.getByRole("combobox", { name: "Change status for Finish report" })
    ).toHaveValue("TODO");

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Change status for Finish report" }),
      "COMPLETED"
    );
    await waitFor(() => expectStats({ pending: 0, inProgress: 0, completed: 1, overdue: 0 }));
    expect(await screen.findByText("No matching tasks")).toBeInTheDocument();
    expect(persistedTasks[0].status).toBe("COMPLETED");
    expect(persistedTasks[0].overdue).toBe(false);

    await user.click(screen.getByRole("button", { name: "Completed" }));
    expect(await screen.findByText("Finish report")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ status: "COMPLETED" });
  });

  it("clears overdue classification when the due date is extended into the future", async () => {
    const user = userEvent.setup();
    persistedTasks = [{
      ...task,
      dueDate: localDateOffset(-1),
      overdue: true,
    }];
    renderPage();

    expect(await screen.findByText("OVERDUE")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Overdue" }));
    await screen.findByText("Finish report");
    await user.click(screen.getByRole("button", { name: "Edit Finish report" }));

    const dialog = screen.getByRole("dialog");
    const futureDate = localDateOffset(3);
    await user.clear(within(dialog).getByLabelText("Due date"));
    await user.type(within(dialog).getByLabelText("Due date"), futureDate);
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Task updated.")).toBeInTheDocument();
    await waitFor(() => expectStats({ pending: 1, inProgress: 0, completed: 0, overdue: 0 }));
    expect(persistedTasks[0].dueDate).toBe(futureDate);
    expect(persistedTasks[0].overdue).toBe(false);
    expect(await screen.findByText("No matching tasks")).toBeInTheDocument();
  });

  it("filters only past-due active tasks and counts overdue records from server statistics", async () => {
    const user = userEvent.setup();
    persistedTasks = [
      { ...task, title: "acceleration", dueDate: localDateOffset(-1), overdue: true },
      {
        ...task,
        id: 22,
        title: "Past in progress",
        status: "IN_PROGRESS",
        dueDate: localDateOffset(-2),
        overdue: true,
      },
      {
        ...task,
        id: 23,
        title: "Gate Exam",
        dueDate: "2027-02-11",
        overdue: false,
      },
      {
        ...task,
        id: 24,
        title: "Past completed",
        status: "COMPLETED",
        dueDate: localDateOffset(-3),
        overdue: false,
      },
      {
        ...task,
        id: 25,
        title: "No due date",
        status: "IN_PROGRESS",
        dueDate: null,
        overdue: false,
      },
    ];
    renderPage();

    expect(await screen.findByText("Gate Exam")).toBeInTheDocument();
    expectStats({ pending: 1, inProgress: 1, completed: 1, overdue: 2 });
    expect(screen.getAllByText("OVERDUE")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Overdue" }));
    expect(await screen.findByText("acceleration")).toBeInTheDocument();
    expect(await screen.findByText("Past in progress")).toBeInTheDocument();
    expect(screen.queryByText("Gate Exam")).not.toBeInTheDocument();
    expect(screen.queryByText("Past completed")).not.toBeInTheDocument();
    expect(screen.queryByText("No due date")).not.toBeInTheDocument();
    expect(mocks.list).toHaveBeenLastCalledWith({ overdue: true });
  });
});
