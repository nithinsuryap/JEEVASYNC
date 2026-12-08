import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./LoginPage";

// The page calls auth.login(...). Tests swap in whatever behaviour they need.
const auth = vi.hoisted(() => ({ login: async () => {} }));

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({ user: null, loading: false, login: (...args) => auth.login(...args) }),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <LoginPage />
    </MemoryRouter>
  );
}

async function fillAndSubmit(email, password) {
  await userEvent.type(screen.getByLabelText("Email"), email);
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
}

describe("LoginPage", () => {
  beforeEach(() => {
    auth.login = vi.fn();
  });

  it("shows validation errors and does not call the API for an empty form", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it("shows the server's message when sign-in fails", async () => {
    auth.login = async () => {
      throw { response: { data: { message: "Invalid email or password." } } };
    };
    renderPage();
    await fillAndSubmit("a@b.com", "WrongPass1");

    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
  });

  it("shows a friendly message when the server cannot be reached", async () => {
    auth.login = async () => {
      throw new Error("Network Error");
    };
    renderPage();
    await fillAndSubmit("a@b.com", "Secret123");

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/cannot reach the server/i));
  });

  it("toggles password visibility", async () => {
    renderPage();
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(password).toHaveAttribute("type", "text");
  });
});