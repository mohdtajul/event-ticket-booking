
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchBookings = useCallback(async () => {

        try {
            const response = await api.get("/bookings/me");
            setBookings(response.data.bookings || []);
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load your bookings"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        api.get("/bookings/me")
            .then((response) => {
                setBookings(response.data.bookings || []);
            })
            .catch((err) => {
                setError(
                    err.response?.data?.message || "Unable to load your bookings"
                );
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    const handleCancel = async (bookingId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        setCancellingId(bookingId);
        setError("");
        setMessage("");

        try {
            const response = await api.post(
                `/bookings/${bookingId}/cancel`
            );

            setMessage(response.data.message);
            await fetchBookings();
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to cancel booking"
            );
        } finally {
            setCancellingId(null);
        }
    };

    return (
        <div className="my-bookings-page">
            <nav className="navbar">
                <h2>EventBook</h2>

                <div className="nav-links">
                    <Link to="/events">Events</Link>
                    <Link to="/my-bookings">My Bookings</Link>
                    <Link to="/admin">Admin</Link>
                </div>
            </nav>

            <main className="my-bookings-content">
                <div className="my-bookings-heading">
                    <div>
                        <h1>My Bookings</h1>
                        <p>View and manage your event bookings.</p>
                    </div>

                    <button onClick={fetchBookings} disabled={loading}>
                        Refresh
                    </button>
                </div>

                {error && <div className="booking-error">{error}</div>}
                {message && <div className="booking-success">{message}</div>}

                {loading ? (
                    <p className="booking-status">Loading your bookings...</p>
                ) : bookings.length === 0 ? (
                    <div className="empty-bookings">
                        <h2>No bookings yet</h2>
                        <p>You haven't booked any events yet.</p>
                        <Link to="/events">Explore Events</Link>
                    </div>
                ) : (
                    <div className="bookings-grid">
                        {bookings.map((booking) => {
                            const event = booking.event;

                            const eventStarted =
                                !event || new Date(event.dateTime) <= new Date();

                            const isCancelled = booking.status === "cancelled";

                            return (
                                <article className="booking-card" key={booking._id}>
                                    <div className="booking-card-header">
                                        <span className="booking-event-code">
                                            {event?.eventCode || "Event unavailable"}
                                        </span>

                                        <span
                                            className={`booking-status-badge ${isCancelled ? "cancelled" : "confirmed"
                                                }`}
                                        >
                                            {booking.status}
                                        </span>
                                    </div>

                                    <h2>{event?.name || "Event no longer available"}</h2>

                                    <div className="booking-details">
                                        <p>
                                            <strong>Venue:</strong> {event?.venue || "N/A"}
                                        </p>

                                        <p>
                                            <strong>Category:</strong> {event?.category || "N/A"}
                                        </p>

                                        <p>
                                            <strong>Event Date:</strong>{" "}
                                            {event?.dateTime
                                                ? new Date(event.dateTime).toLocaleString()
                                                : "N/A"}
                                        </p>

                                        <p>
                                            <strong>Tickets:</strong> {booking.ticketCount}
                                        </p>

                                        <p>
                                            <strong>Price per ticket:</strong> ₹
                                            {booking.ticketPrice}
                                        </p>

                                        <p>
                                            <strong>Total Price:</strong> ₹{booking.totalPrice}
                                        </p>

                                        <p>
                                            <strong>Booking Date:</strong>{" "}
                                            {booking.bookingDate
                                                ? new Date(booking.bookingDate).toLocaleString()
                                                : "N/A"}
                                        </p>
                                    </div>

                                    {!isCancelled && (
                                        <button
                                            className="cancel-booking-btn"
                                            disabled={eventStarted || cancellingId === booking._id}
                                            onClick={() => handleCancel(booking._id)}
                                        >
                                            {cancellingId === booking._id
                                                ? "Cancelling..."
                                                : eventStarted
                                                    ? "Cancellation unavailable"
                                                    : "Cancel Booking"}
                                        </button>
                                    )}

                                    {isCancelled && (
                                        <p className="cancelled-note">
                                            This booking has been cancelled.
                                        </p>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}

export default MyBookings;
