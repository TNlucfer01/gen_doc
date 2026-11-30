import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoginCard } from "@/components/auth/login-card";

describe("LoginCard", () => {
  it("renders the sign-in heading and Google button", () => {
    render(<LoginCard />);
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
  });

  it("renders an alert when an error message is provided", () => {
    render(<LoginCard errorMessage="This account isn't allowed." />);
    expect(screen.getByRole("alert")).toHaveTextContent("This account isn't allowed.");
  });
});
