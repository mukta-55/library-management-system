import { useState } from "react";
import axios from "axios";
import { authHeaders } from "../utils/auth";

const SPACES = [
  { id: "1", name: "Room A (4 seats)" },
  { id: "2", name: "Room B (6 seats)" },
  { id: "3", name: "Study Pod (2 seats)" },
];

export default function SpaceBookingPage() {
  const [form, setForm] = useState({
    spaceId: "",
    date: "",
    startTime: "",
    endTime: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/bookings`,
        { ...form, spaceId: Number(form.spaceId) },
        { headers: authHeaders() },
      );
      setMessage({ type: "success", text: "Booking confirmed." });
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.message;
      let text = "Booking failed. Please try again.";
      if (status === 409) {
        text = "That space is already booked for the selected time.";
      } else if (status === 401) {
        text = "Your session has expired. Please log in again.";
      } else if (status === 400 || status === 404) {
        text = Array.isArray(detail) ? detail.join(", ") : detail || text;
      }
      setMessage({ type: "error", text });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-semibold">Book a Study Space</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <select
          name="spaceId"
          value={form.spaceId}
          onChange={handleChange}
          required
          className="rounded border p-2"
        >
          <option value="">Select a study space</option>
          {SPACES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          name="date"
          type="date"
          value={form.date}
          onChange={handleChange}
          required
          className="rounded border p-2"
        />
        <input
          name="startTime"
          type="time"
          value={form.startTime}
          onChange={handleChange}
          required
          className="rounded border p-2"
        />
        <input
          name="endTime"
          type="time"
          value={form.endTime}
          onChange={handleChange}
          required
          className="rounded border p-2"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
        >
          {submitting ? "Booking..." : "Request Booking"}
        </button>
        {message && (
          <p
            role="status"
            className={
              message.type === "success" ? "text-green-700" : "text-red-600"
            }
          >
            {message.text}
          </p>
        )}
      </form>
    </div>
  );
}
