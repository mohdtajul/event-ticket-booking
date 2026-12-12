
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Events from "./Events";
import api from "../api/axios";

vi.mock("../api/axios", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock("../context/useAuth", () => ({
  useAuth: () => ({
    user: { role: "user" },
    logout: vi.fn(),
  }),
}));

const mockEvent = {
  _id: "event123",
  name: "Tech Conference",
  eventCode: "TECH101",
  category: "Technology",
  venue: "Bhopal",
  dateTime: "2030-12-20T10:00:00.000Z",
  ticketPrice: 500,
  seatsAvailable: 10,
};

function renderEvents() {
  return render(
    <MemoryRouter>
      <Events />
    </MemoryRouter>
  );
}

describe("Events Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({
      data: { events: [mockEvent] },
    });
  });

  it("should display the events fetched from API", async () => {
    renderEvents();

    expect(
      await screen.findByRole("heading", { name: "Tech Conference" })
    ).toBeInTheDocument();

    expect(api.get).toHaveBeenCalledWith("/events");
  });

  it("should search events using the search API", async () => {
    renderEvents();

    await screen.findByText("TECH101");

    fireEvent.change(
      screen.getByPlaceholderText("Search event name or code"),
      { target: { value: "Tech" } }
    );

    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith("/events/search", {
        params: {
          q: "Tech",
          category: "",
          venue: "",
        },
      });
    });
  });

  it("should book tickets with the selected quantity", async () => {
    api.post.mockResolvedValue({
      data: {
        message: "Booking successful",
        booking: { totalPrice: 1000 },
      },
    });

    renderEvents();

    await screen.findByText("TECH101");

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "2" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Book Tickets" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/events/event123/book", {
        ticketCount: 2,
      });
    });

    expect(
      await screen.findByText(/Total: ₹1000/)
    ).toBeInTheDocument();
  });

  it("should reject a quantity greater than available seats", async () => {
    renderEvents();

    await screen.findByText("TECH101");

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "11" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Book Tickets" }));

    expect(
      await screen.findByText("Requested tickets exceed available seats")
    ).toBeInTheDocument();

    expect(api.post).not.toHaveBeenCalled();
  });
});
