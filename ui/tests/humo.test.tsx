import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../src/App";

describe("App", () => {
  it("renders the frontend placeholder", () => {
    vi.stubGlobal(
      "EventSource",
      class {
        addEventListener() {}
        removeEventListener() {}
        close() {}
      },
    );
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Penguin Ops" }),
    ).toBeInTheDocument();
    // La barra lateral es genérica: Estado y Analizar y liberar.
    expect(screen.getByRole("link", { name: "Estado" })).toHaveAttribute(
      "href",
      "/estado",
    );
    expect(
      screen.getByRole("link", { name: "Analizar y liberar" }),
    ).toHaveAttribute("href", "/liberar");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});
