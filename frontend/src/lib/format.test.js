import { describe, expect, it } from "vitest";
import { formatMoney, greetingFor, initials } from "./format";

describe("format helpers", () => {
  it("greets by time of day", () => {
    expect(greetingFor(new Date(2026, 0, 1, 8))).toBe("Good morning");
    expect(greetingFor(new Date(2026, 0, 1, 14))).toBe("Good afternoon");
    expect(greetingFor(new Date(2026, 0, 1, 20))).toBe("Good evening");
  });

  it("builds initials", () => {
    expect(initials("Nithin Surya P")).toBe("NP");
    expect(initials("asha")).toBe("A");
    expect(initials("")).toBe("?");
  });

  it("formats money and shows a dash for missing amounts", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(1500, "INR")).toContain("1,500");
  });
});
