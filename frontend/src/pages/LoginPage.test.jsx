
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./LoginPage";

const { loginMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    login: loginMock,
  }),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <LoginPage />
    </MemoryRouter>
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    loginMock.mockReset();
  });

  it("shows validation errors and does not call the API for an empty form", async () => {
    renderPage();

    await userEvent.click(
      screen.getByRole("button", { name: /sign in/i })
    );

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("shows the server's message when sign-in fails", async () => {
    loginMock.mockRejectedValue({
      response: {
        data: {
          message: "Invalid email or password.",
        },
      },
    });

    renderPage();

    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "WrongPass1");

    await userEvent.click(
      screen.getByRole("button", { name: /sign in/i })
    );

    expect(
      await screen.findByText("Invalid email or password.")
    ).toBeInTheDocument();
  });

  it("shows a friendly message when the server cannot be reached", async () => {
    loginMock.mockRejectedValue(new Error("Network Error"));

    renderPage();

    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123");

    await userEvent.click(
      screen.getByRole("button", { name: /sign in/i })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/cannot reach the server/i);
  });

  it("toggles password visibility", async () => {
    renderPage();

    const password = screen.getByLabelText("Password");

    expect(password).toHaveAttribute("type", "password");

    await userEvent.click(
      screen.getByRole("button", { name: /show password/i })
    );

    expect(password).toHaveAttribute("type", "text");
  });

  it("links to password recovery", () => {
    renderPage();

    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/forgot-password");
  });
});
