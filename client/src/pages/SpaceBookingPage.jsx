import { useState } from "react";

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

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // The booking API with conflict-checking arrives next week.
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
        <button type="submit" className="rounded bg-blue-600 p-2 text-white">
          Request Booking
        </button>
      </form>
    </div>
  );
}
