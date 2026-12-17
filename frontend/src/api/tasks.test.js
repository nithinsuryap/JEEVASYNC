import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("./client", () => ({ default: client }));

import { tasksApi } from "./tasks";

describe("tasksApi status workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client.patch.mockResolvedValue({ data: { id: 21, status: "IN_PROGRESS" } });
    client.get.mockResolvedValue({ data: [] });
  });

  it("sends the selected status to the status endpoint", async () => {
    await tasksApi.updateStatus(21, "IN_PROGRESS");

    expect(client.patch).toHaveBeenCalledWith("/tasks/21/status", {
      status: "IN_PROGRESS",
    });
  });

  it("passes the selected enum value as the backend list filter", async () => {
    await tasksApi.list({ status: "IN_PROGRESS", priority: "HIGH", search: "report" });

    expect(client.get).toHaveBeenCalledWith("/tasks", {
      params: { status: "IN_PROGRESS", priority: "HIGH", search: "report" },
    });
  });

  it("returns the backend overdue statistics payload", async () => {
    const stats = { total: 5, todo: 1, inProgress: 1, completed: 2, overdue: 1 };
    client.get.mockResolvedValueOnce({ data: stats });

    await expect(tasksApi.stats()).resolves.toEqual(stats);
    expect(client.get).toHaveBeenCalledWith("/tasks/stats");
  });
});
