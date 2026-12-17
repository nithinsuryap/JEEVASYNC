
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import SupportPage from "./SupportPage";

const welcomeMessage = [
  "Hello! 👋 Welcome to JEEVASYNC Support.",
  "",
  "Thank you for reaching out to us. I'm here to help you with any questions, issues, or assistance related to JEEVASYNC.",
  "",
  "Please briefly describe your concern, and I'll get back to you as soon as possible.",
  "",
  "Thank you! 😊",
].join("\n");

function renderPage() {
  return render(
    <MemoryRouter>
      <SupportPage />
    </MemoryRouter>
  );
}

describe("SupportPage", () => {
  it("provides a correctly encoded WhatsApp chat link", () => {
    renderPage();

    const link = screen.getByRole("link", {
      name: "Chat with Nithin Surya P on WhatsApp (opens in a new tab)",
    });

    const expectedUrl = new URL("https://wa.me/916301608356");
    expectedUrl.searchParams.set("text", welcomeMessage);

    expect(link).toHaveAttribute("href", expectedUrl.toString());
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent("Chat on WhatsApp");

    const actualUrl = new URL(link.getAttribute("href"));
    expect(actualUrl.searchParams.get("text")).toBe(welcomeMessage);
    expect(actualUrl.searchParams.get("text")).toContain("👋");
    expect(actualUrl.searchParams.get("text")).toContain("😊");
  });

  it("shows all six requested FAQ topics and response-time note", () => {
    renderPage();

    const topics = [
      "log in",
      "tasks and reminders",
      "documents",
      "expenses and monthly budgets",
      "subscription",
      "technical issue",
    ];

    for (const topic of topics) {
      expect(
        screen.getByText(new RegExp(topic, "i"), {
          selector: "summary",
        })
      ).toBeInTheDocument();
    }

    expect(
      screen.getByText(/response times may vary/i)
    ).toBeInTheDocument();

    expect(screen.getByText(/Nithin Surya P/)).toBeInTheDocument();
  });
});
