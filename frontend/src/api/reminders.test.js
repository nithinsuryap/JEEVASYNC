import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("./client", () => ({ default: client }));

import { remindersApi } from "./reminders";

describe("remindersApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client.post.mockResolvedValue({ data: { id: 1 } });
    client.get.mockResolvedValue({ data: [] });
    client.patch.mockResolvedValue({ data: { id: 1, status: "COMPLETED" } });
  });

  it("uses the shared client for reminder CRUD, filters, status actions and stats", async () => {
    await remindersApi.create({ title: "Call", reminderDateTime: "2027-01-15T09:00", priority: "HIGH" });
    await remindersApi.list({ status: "COMPLETED" });
    await remindersApi.complete(4);
    await remindersApi.stats();

    expect(client.post).toHaveBeenCalledWith("/reminders", {
      title: "Call", reminderDateTime: "2027-01-15T09:00", priority: "HIGH",
    });
    expect(client.get).toHaveBeenCalledWith("/reminders", { params: { status: "COMPLETED" } });
    expect(client.patch).toHaveBeenCalledWith("/reminders/4/complete");
    expect(client.get).toHaveBeenCalledWith("/reminders/stats");
  });
});
