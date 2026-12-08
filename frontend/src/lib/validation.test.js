import { describe, expect, it } from "vitest";
import { loginSchema, passwordStrength, registerSchema } from "./validation";

describe("loginSchema", () => {
  it("rejects an empty form", () => {
    const result = loginSchema.safeParse({ email: "", password: "" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "x" });
    expect(result.success).toBe(false);
  });

  it("accepts valid credentials", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "anything" }).success).toBe(true);
  });
});

describe("registerSchema", () => {
  const valid = { fullName: "Nithin S", email: "a@b.com", password: "Secret123", confirmPassword: "Secret123" };

  it("accepts a valid registration", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a password without a number", () => {
    expect(registerSchema.safeParse({ ...valid, password: "OnlyLetters", confirmPassword: "OnlyLetters" }).success).toBe(false);
  });

  it("rejects a short password", () => {
    expect(registerSchema.safeParse({ ...valid, password: "Ab1", confirmPassword: "Ab1" }).success).toBe(false);
  });

  it("rejects mismatched passwords and reports it on confirmPassword", () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: "Different123" });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].path).toEqual(["confirmPassword"]);
  });
});

describe("passwordStrength", () => {
  it("scores empty as 0 and a long mixed password as 4", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("Abcdef12!xyz")).toBe(4);
  });
});
