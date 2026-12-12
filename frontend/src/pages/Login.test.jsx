
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Login from "./Login";

const mockLogin = vi.fn();

vi.mock("../context/useAuth", () => ({
  useAuth: () => ({
    login: mockLogin,
  }),
}));

function CurrentLocation() {
  const location = useLocation();
  return <p>Current path: {location.pathname}</p>;
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/events" element={<CurrentLocation />} />
        <Route path="/admin" element={<CurrentLocation />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Login Component", () => {
  beforeEach(() => {
    mockLogin.mockReset();
  });

  it("should render the login form", () => {
    renderLogin();

    expect(
      screen.getByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("Enter your email")
    ).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText("Enter your password")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Login" })
    ).toBeInTheDocument();
  });

  it("should redirect a normal user to events after successful login", async () => {
    mockLogin.mockResolvedValue({ role: "user" });

    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "user@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText("Current path: /events")
    ).toBeInTheDocument();

    expect(mockLogin).toHaveBeenCalledWith(
      "user@example.com",
      "password123"
    );
  });

  it("should redirect an admin to admin dashboard after successful login", async () => {
    mockLogin.mockResolvedValue({ role: "admin" });

    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "admin@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText("Current path: /admin")
    ).toBeInTheDocument();
  });

  it("should display an error when login fails", async () => {
    mockLogin.mockRejectedValue({
      response: {
        data: {
          message: "Invalid credentials",
        },
      },
    });

    renderLogin();

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "wrong@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "wrongpassword" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(
      await screen.findByText("Invalid credentials")
    ).toBeInTheDocument();
  });
});
