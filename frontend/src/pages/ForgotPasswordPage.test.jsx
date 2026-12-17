import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ForgotPasswordPage from "./ForgotPasswordPage";

const { requestPasswordReset } = vi.hoisted(() => ({ requestPasswordReset: vi.fn() }));
vi.mock("../api/auth", () => ({
  authApi: { requestPasswordReset },
}));

describe("ForgotPasswordPage", () => {
  beforeEach(() => requestPasswordReset.mockReset());

  it("submits email and shows an account-enumeration-safe confirmation", async () => {
    requestPasswordReset.mockResolvedValue(undefined);
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);

    await userEvent.type(screen.getByLabelText("Email"), "person@example.test");
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(requestPasswordReset).toHaveBeenCalledWith({ email: "person@example.test" });
    expect(await screen.findByText(/if an account exists for that email/i)).toBeInTheDocument();
  });
});
