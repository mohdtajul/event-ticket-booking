
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";

function Events() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [events, setEvents] = useState([]);
    const [quantities, setQuantities] = useState({});
    const [search, setSearch] = useState({
        q: "",
        category: "",
        venue: "",
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchEvents = async (filters = {}) => {

        try {
            const hasFilters = Object.values(filters).some(
                (value) => value.trim() !== ""
            );

            const endpoint = hasFilters ? "/events/search" : "/events";

            const response = await api.get(endpoint, {
                params: filters,
            });

            setEvents(response.data.events);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load events");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        api.get("/events")
            .then((response) => {
                setEvents(response.data.events);
            })
            .catch((err) => {
                setError(err.response?.data?.message || "Unable to load events");
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        setMessage("");
        fetchEvents(search);
    };

    const clearSearch = () => {
        const emptyFilters = { q: "", category: "", venue: "" };
        setSearch(emptyFilters);
        setMessage("");
        fetchEvents();
    };

    const handleQuantity = (eventId, value) => {
        setQuantities((previous) => ({
            ...previous,
            [eventId]: value,
        }));
    };


    const handleBooking = async (eventId) => {
        const event = events.find((item) => item._id === eventId);
        const rawQuantity = quantities[eventId] ?? 1;
        const ticketCount = Number(rawQuantity);

        if (
            rawQuantity === "" ||
            !Number.isInteger(ticketCount) ||
            ticketCount < 1
        ) {
            setError("Please enter a valid ticket quantity");
            return;
        }

        if (!event || ticketCount > event.seatsAvailable) {
            setError("Requested tickets exceed available seats");
            return;
        }

        setError("");
        setMessage("");

        try {
            const response = await api.post(`/events/${eventId}/book`, {
                ticketCount,
            });

            setMessage(
                `${response.data.message}. Total: ₹${response.data.booking.totalPrice}`
            );

            await fetchEvents(search);
        } catch (err) {
            setError(err.response?.data?.message || "Booking failed");
        }
    };


    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="dashboard">
            <nav className="navbar">
                <h2>EventBook</h2>

                <div className="nav-links">
                    <Link to="/events">Events</Link>
                    <Link to="/my-bookings">My Bookings</Link>

                    {user?.role === "admin" && (
                        <Link to="/admin">Admin</Link>
                    )}

                    <button onClick={handleLogout}>Logout</button>
                </div>
            </nav>

            <main className="dashboard-content">
                <div className="page-heading">
                    <div>
                        <h1>Discover Events</h1>
                        <p>Find and book your next experience.</p>
                    </div>
                </div>

                <form className="search-form" onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Search event name or code"
                        value={search.q}
                        onChange={(e) =>
                            setSearch({ ...search, q: e.target.value })
                        }
                    />

                    <input
                        type="text"
                        placeholder="Category"
                        value={search.category}
                        onChange={(e) =>
                            setSearch({ ...search, category: e.target.value })
                        }
                    />

                    <input
                        type="text"
                        placeholder="Venue"
                        value={search.venue}
                        onChange={(e) =>
                            setSearch({ ...search, venue: e.target.value })
                        }
                    />

                    <button type="submit">Search</button>
                    <button type="button" className="clear-btn" onClick={clearSearch}>
                        Clear
                    </button>
                </form>

                {error && <div className="error-message">{error}</div>}
                {message && <div className="success-message">{message}</div>}

                {loading ? (
                    <p className="status-message">Loading events...</p>
                ) : events.length === 0 ? (
                    <p className="status-message">No upcoming events found.</p>
                ) : (
                    <div className="events-grid">
                        {events.map((event) => (
                            <article className="event-card" key={event._id}>
                                <div className="event-category">{event.category}</div>

                                <h2>{event.name}</h2>
                                <p className="event-code">{event.eventCode}</p>

                                <div className="event-details">
                                    <p>📍 {event.venue}</p>
                                    <p>
                                        📅 {new Date(event.dateTime).toLocaleString()}
                                    </p>
                                    <p>🎟️ {event.seatsAvailable} seats available</p>
                                </div>

                                <div className="event-footer">
                                    <strong>₹{event.ticketPrice}</strong>
                                    <span>per ticket</span>
                                </div>

                                {event.seatsAvailable > 0 ? (
                                    <div className="booking-controls">
                                        <input
                                            type="number"
                                            min="1"
                                            max={event.seatsAvailable}
                                            required
                                            value={quantities[event._id] ?? 1}
                                            onChange={(e) =>
                                                handleQuantity(event._id, e.target.value)
                                            }
                                        />

                                        <button
                                            onClick={() => handleBooking(event._id)}
                                        >
                                            Book Tickets
                                        </button>
                                    </div>
                                ) : (
                                    <p className="sold-out">Sold Out</p>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default Events;
