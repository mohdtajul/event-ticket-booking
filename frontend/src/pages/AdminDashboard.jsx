
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";

const initialForm = {
    eventCode: "",
    name: "",
    venue: "",
    category: "",
    dateTime: "",
    ticketPrice: "",
    seatsAvailable: "",
};

function AdminDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [events, setEvents] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [addingSeatsId, setAddingSeatsId] = useState(null);
    const [additionalSeats, setAdditionalSeats] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchEvents = async () => {

        try {
            const response = await api.get("/events");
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

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        setSaving(true);

        const payload = {
            eventCode: form.eventCode.trim(),
            name: form.name.trim(),
            venue: form.venue.trim(),
            category: form.category.trim(),
            dateTime: new Date(form.dateTime).toISOString(),
            ticketPrice: Number(form.ticketPrice),
            seatsAvailable: Number(form.seatsAvailable),
        };

        try {
            if (editingId) {
                const response = await api.put(`/events/${editingId}`, payload);
                setMessage(response.data.message);
            } else {
                const response = await api.post("/events", payload);
                setMessage(response.data.message);
            }

            resetForm();
            await fetchEvents();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to save event");
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (event) => {
        setEditingId(event._id);
        setAddingSeatsId(null);

        setForm({
            eventCode: event.eventCode,
            name: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: new Date(event.dateTime).toISOString().slice(0, 16),
            ticketPrice: String(event.ticketPrice),
            seatsAvailable: String(event.seatsAvailable),
        });

        setError("");
        setMessage("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (eventId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            const response = await api.delete(`/events/${eventId}`);
            setMessage(response.data.message);

            if (editingId === eventId) {
                resetForm();
            }

            await fetchEvents();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete event");
        }
    };

    const handleAddSeats = async (eventId) => {
        const seats = Number(additionalSeats);

        if (!Number.isInteger(seats) || seats < 1) {
            setError("Please enter a positive whole number of seats");
            return;
        }

        setError("");
        setMessage("");

        try {
            const response = await api.post(
                `/events/${eventId}/add-seats`,
                { seats }
            );

            setMessage(response.data.message);
            setAdditionalSeats("");
            setAddingSeatsId(null);

            await fetchEvents();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add seats");
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="dashboard">
            <nav className="navbar">
                <h2>EventBook Admin</h2>

                <div className="nav-links">
                    <Link to="/events">Events</Link>
                    <Link to="/my-bookings">My Bookings</Link>
                    <Link to="/admin">Admin</Link>
                    <button onClick={handleLogout}>Logout</button>
                </div>
            </nav>

            <main className="admin-content">
                <section className="admin-heading">
                    <div>
                        <h1>Admin Dashboard</h1>
                        <p>Welcome, {user?.name}. Manage your events here.</p>
                    </div>

                    <div className="admin-count">
                        <strong>{events.length}</strong>
                        <span>Upcoming Events</span>
                    </div>
                </section>

                {error && <div className="error-message">{error}</div>}
                {message && <div className="success-message">{message}</div>}

                <section className="admin-form-section">
                    <h2>{editingId ? "Edit Event" : "Create New Event"}</h2>

                    <form className="admin-form" onSubmit={handleSubmit}>
                        <div className="form-grid">
                            <div>
                                <label>Event Code</label>
                                <input
                                    name="eventCode"
                                    value={form.eventCode}
                                    onChange={handleFormChange}
                                    placeholder="EVT001"
                                    required
                                />
                            </div>

                            <div>
                                <label>Event Name</label>
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleFormChange}
                                    placeholder="Tech Conference"
                                    required
                                />
                            </div>

                            <div>
                                <label>Venue</label>
                                <input
                                    name="venue"
                                    value={form.venue}
                                    onChange={handleFormChange}
                                    placeholder="Bhopal"
                                    required
                                />
                            </div>

                            <div>
                                <label>Category</label>
                                <input
                                    name="category"
                                    value={form.category}
                                    onChange={handleFormChange}
                                    placeholder="Technology"
                                    required
                                />
                            </div>

                            <div>
                                <label>Date and Time</label>
                                <input
                                    type="datetime-local"
                                    name="dateTime"
                                    value={form.dateTime}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>Ticket Price (₹)</label>
                                <input
                                    type="number"
                                    name="ticketPrice"
                                    min="0"
                                    step="0.01"
                                    value={form.ticketPrice}
                                    onChange={handleFormChange}
                                    placeholder="500"
                                    required
                                />
                            </div>

                            <div>
                                <label>Available Seats</label>
                                <input
                                    type="number"
                                    name="seatsAvailable"
                                    min="0"
                                    step="1"
                                    value={form.seatsAvailable}
                                    onChange={handleFormChange}
                                    placeholder="100"
                                    required
                                />
                            </div>
                        </div>

                        <div className="admin-form-actions">
                            <button type="submit" disabled={saving}>
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Event"
                                        : "Create Event"}
                            </button>

                            {editingId && (
                                <button
                                    type="button"
                                    className="secondary-btn"
                                    onClick={resetForm}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="admin-events-section">
                    <div className="section-heading">
                        <h2>Manage Events</h2>
                        <button className="secondary-btn" onClick={fetchEvents}>
                            Refresh
                        </button>
                    </div>

                    {loading ? (
                        <p className="status-message">Loading events...</p>
                    ) : events.length === 0 ? (
                        <p className="status-message">
                            No upcoming events. Create your first event above.
                        </p>
                    ) : (
                        <div className="admin-events-grid">
                            {events.map((event) => (
                                <article className="admin-event-card" key={event._id}>
                                    <div className="admin-event-top">
                                        <span className="event-category">{event.category}</span>
                                        <span className="admin-event-code">{event.eventCode}</span>
                                    </div>

                                    <h3>{event.name}</h3>

                                    <div className="admin-event-details">
                                        <p>📍 {event.venue}</p>
                                        <p>
                                            📅 {new Date(event.dateTime).toLocaleString()}
                                        </p>
                                        <p>🎟️ {event.seatsAvailable} seats available</p>
                                        <p>₹{event.ticketPrice} per ticket</p>
                                    </div>

                                    <div className="admin-event-actions">
                                        <button onClick={() => handleEdit(event)}>
                                            Edit
                                        </button>

                                        <button
                                            className="delete-btn"
                                            onClick={() => handleDelete(event._id)}
                                        >
                                            Delete
                                        </button>

                                        <button
                                            className="secondary-btn"
                                            onClick={() => {
                                                setAddingSeatsId(
                                                    addingSeatsId === event._id ? null : event._id
                                                );
                                                setAdditionalSeats("");
                                            }}
                                        >
                                            Add Seats
                                        </button>
                                    </div>

                                    {addingSeatsId === event._id && (
                                        <div className="add-seats-form">
                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                placeholder="Number of seats"
                                                value={additionalSeats}
                                                onChange={(e) => setAdditionalSeats(e.target.value)}
                                            />

                                            <button onClick={() => handleAddSeats(event._id)}>
                                                Confirm
                                            </button>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default AdminDashboard;
