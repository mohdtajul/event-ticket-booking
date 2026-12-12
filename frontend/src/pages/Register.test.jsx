
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Register from "./Register";

const mockRegister = vi.fn();

vi.mock("../context/useAuth", () => ({
  useAuth: () => ({
    register: mockRegister,
  }),
}));

function CurrentLocation() {
  const location = useLocation();
  return <p>Current path: {location.pathname}</p>;
}

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<CurrentLocation />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Register Component", () => {
  beforeEach(() => {
    mockRegister.mockReset();
    vi.useRealTimers();
  });

  it("should render the registration form", () => {
    renderRegister();

    expect(
      screen.getByRole("heading", { name: "Create Account" })
    ).toBeInTheDocument();

    expect(screen.getByPlaceholderText("Enter your name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter your email")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Minimum 8 characters")).toBeInTheDocument();
  });

  it("should call register with name, email and password", async () => {
    mockRegister.mockResolvedValue({});

    renderRegister();

    fireEvent.change(screen.getByPlaceholderText("Enter your name"), {
      target: { value: "Test User" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "test@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith(
        "Test User",
        "test@example.com",
        "password123"
      );
    });

    expect(
      await screen.findByText("Registration successful! Please login.")
    ).toBeInTheDocument();
  });

  it("should display an error when registration fails", async () => {
    mockRegister.mockRejectedValue({
      response: {
        data: {
          message: "Email already exists",
        },
      },
    });

    renderRegister();

    fireEvent.change(screen.getByPlaceholderText("Enter your name"), {
      target: { value: "Test User" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "test@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(
      await screen.findByText("Email already exists")
    ).toBeInTheDocument();
  });

  it("should redirect to login after successful registration", async () => {
    mockRegister.mockResolvedValue({});

    vi.useFakeTimers();

    renderRegister();

    fireEvent.change(screen.getByPlaceholderText("Enter your name"), {
      target: { value: "Test User" },
    });

    fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
      target: { value: "test@example.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await vi.waitFor(() => {
      expect(mockRegister).toHaveBeenCalled();
    });

    await vi.advanceTimersByTimeAsync(1000);

    expect(
      screen.getByText("Current path: /login")
    ).toBeInTheDocument();
  });
});
