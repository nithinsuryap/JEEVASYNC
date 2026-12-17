import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ResetPasswordPage from "./ResetPasswordPage";

const { resetPassword } = vi.hoisted(() => ({ resetPassword: vi.fn() }));
vi.mock("../api/auth", () => ({
  authApi: { resetPassword },
}));

describe("ResetPasswordPage", () => {
  beforeEach(() => resetPassword.mockReset());

  it("submits the token and matching new password", async () => {
    resetPassword.mockResolvedValue(undefined);
    render(
      <MemoryRouter initialEntries={["/reset-password?token=sample-token"]}>
        <ResetPasswordPage />
      </MemoryRouter>
    );

    await userEvent.type(screen.getByLabelText("New password"), "NewPass123");
    await userEvent.type(screen.getByLabelText("Confirm new password"), "NewPass123");
    await userEvent.click(screen.getByRole("button", { name: "Reset password" }));

    expect(resetPassword).toHaveBeenCalledWith({ token: "sample-token", newPassword: "NewPass123" });
    expect(await screen.findByText(/your password has been reset/i)).toBeInTheDocument();
  });

  it("does not submit without a token in the URL", async () => {
    render(<MemoryRouter initialEntries={["/reset-password"]}><ResetPasswordPage /></MemoryRouter>);

    await userEvent.type(screen.getByLabelText("New password"), "NewPass123");
    await userEvent.type(screen.getByLabelText("Confirm new password"), "NewPass123");
    await userEvent.click(screen.getByRole("button", { name: "Reset password" }));

    expect(resetPassword).not.toHaveBeenCalled();
    expect(await screen.findByText(/reset link is invalid or has expired/i)).toBeInTheDocument();
  });
});
