import { useEffect, useState } from "react";
import axios from "axios";
import { authHeaders } from "../utils/auth";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : "-";

export default function MyBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    axios
      .get(`${import.meta.env.VITE_API_URL}/borrow-requests/mine`, {
        headers: authHeaders(),
      })
      .then((res) => {
        if (!ignore) setRequests(res.data);
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError(
            err.response?.status === 401
              ? "Your session has expired. Please log in again."
              : "Failed to load your borrow requests.",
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

  if (loading) return <p className="p-4">Loading your requests...</p>;
  if (error) return <p className="p-4 text-red-600">{error}</p>;

  return (
    <div className="mx-auto max-w-4xl p-4">
      <h1 className="mb-4 text-2xl font-bold">My Borrow Requests</h1>
      {requests.length === 0 ? (
        <p>You have not requested any books yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="p-2">Book</th>
                <th className="p-2">Status</th>
                <th className="p-2">Requested</th>
                <th className="p-2">Due</th>
                <th className="p-2">Returned</th>
                <th className="p-2">Fine</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-gray-200">
                  <td className="p-2">
                    {r.bookTitle}
                    <span className="block text-gray-500">{r.bookAuthor}</span>
                  </td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2">{formatDate(r.requestDate)}</td>
                  <td className="p-2">{formatDate(r.dueDate)}</td>
                  <td className="p-2">{formatDate(r.returnDate)}</td>
                  <td className="p-2">{r.fineAmount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
