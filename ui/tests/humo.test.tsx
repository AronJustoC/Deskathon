import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("App", () => {
  it("renders the frontend placeholder", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Deskathon" }),
    ).toBeInTheDocument();
  });
});
