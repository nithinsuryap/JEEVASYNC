import { describe, expect, it } from "vitest";

import { addDays, formatReminderDateTime, monthGridStart, startOfWeek } from "./calendar";

describe("calendar date helpers", () => {
  it("calculates week and month grid boundaries using date-only values", () => {
    expect(startOfWeek("2027-01-15")).toBe("2027-01-11");
    expect(monthGridStart("2027-01-15")).toBe("2026-12-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("formats reminder date and wall-clock time without shifting browser timezone", () => {
    expect(formatReminderDateTime("2027-01-15T09:30:00")).toMatch(/^(?:Jan 15|15 Jan),? 2027 at 09:30$/);
  });
});
