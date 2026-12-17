import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import Sidebar from "./Sidebar";

describe("Sidebar", () => {
  it("does not label implemented modules as soon while keeping planned routes marked", () => {
    render(
      <MemoryRouter>
        <Sidebar user={{ fullName: "Asha Rao", email: "asha@example.test" }} collapsed={false} />
      </MemoryRouter>
    );

    for (const label of ["Reminders", "Calendar", "Subscriptions", "Expenses", "Notifications"]) {
      expect(screen.getByRole("link", { name: label })).not.toHaveTextContent("Soon");
    }
    expect(screen.getByRole("link", { name: /Life Timeline/ })).toHaveTextContent("Soon");
  });
});
