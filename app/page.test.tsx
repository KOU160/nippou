import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home", () => {
  it("renders the shared UI component preview", () => {
    render(<Home />);
    expect(
      screen.getByText("共通UIコンポーネント基盤"),
    ).toBeInTheDocument();
  });

  it("renders the app header", () => {
    render(<Home />);
    expect(screen.getByText("営業日報システム")).toBeInTheDocument();
  });
});
