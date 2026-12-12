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
  });
});
