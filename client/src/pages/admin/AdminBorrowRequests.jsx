import { useEffect, useState } from "react";
import axios from "axios";
import { authHeaders } from "../../utils/auth";

// Mirrors the transitions the API allows, so only valid actions are offered.
const NEXT_STATUSES = {
  REQUESTED: ["APPROVED", "CANCELLED"],
  APPROVED: ["BORROWED", "CANCELLED"],
  BORROWED: ["RETURNED", "OVERDUE"],
  OVERDUE: ["RETURNED"],
  RETURNED: [],
  CANCELLED: [],
};

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : "-";

export default function AdminBorrowRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    let ignore = false;
    axios
      .get(`${import.meta.env.VITE_API_URL}/admin/borrow-requests`, {
        headers: authHeaders(),
      })
      .then((res) => {
        if (!ignore) setRequests(res.data);
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError(
            err.response?.status === 403
              ? "Only librarians can view borrow requests."
              : "Failed to load borrow requests.",
          );
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const changeStatus = async (id, status) => {
    setActionError(null);
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/admin/borrow-requests/${id}`,
        { status },
        { headers: authHeaders() },
      );
      setRequests((current) =>
        current.map((r) => (r.id === id ? res.data : r)),
      );
    } catch (err) {
      console.error(err);
      setActionError(
        err.response?.data?.message || "Could not update the request.",
      );
    }
  };

  if (loading) return <p className="p-4">Loading borrow requests...</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  return (
    <div className="mx-auto max-w-6xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Borrow Requests</h1>
      {actionError && <p className="mb-3 text-red-600">{actionError}</p>}
      {requests.length === 0 ? (
        <p>There are no borrow requests yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="p-2">ID</th>
                <th className="p-2">User</th>
                <th className="p-2">Book</th>
                <th className="p-2">Status</th>
                <th className="p-2">Requested</th>
                <th className="p-2">Due</th>
                <th className="p-2">Returned</th>
                <th className="p-2">Fine</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-gray-200">
                  <td className="p-2">{r.id}</td>
                  <td className="p-2">{r.userId}</td>
                  <td className="p-2">{r.bookTitle}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2">{formatDate(r.requestDate)}</td>
                  <td className="p-2">{formatDate(r.dueDate)}</td>
                  <td className="p-2">{formatDate(r.returnDate)}</td>
                  <td className="p-2">{r.fineAmount}</td>
                  <td className="flex flex-wrap gap-2 p-2">
                    {NEXT_STATUSES[r.status].map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => changeStatus(r.id, next)}
                        className="rounded border border-gray-300 px-2 py-1"
                      >
                        {next}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
