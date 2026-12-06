import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { authHeaders, getToken } from "../utils/auth";

function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [requestMessage, setRequestMessage] = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    axios
      .get(`${import.meta.env.VITE_API_URL}/books/${id}`)
      .then((res) => {
        if (!ignore) setBook(res.data);
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError(
            err.response?.status === 404
              ? "Book not found."
              : "Failed to load book.",
          );
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleRequest = async () => {
    setRequesting(true);
    setRequestMessage(null);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/borrow-requests`,
        { bookId: book.id },
        { headers: authHeaders() },
      );
      setRequestMessage({
        type: "success",
        text: "Request submitted. You can track it under My Requests.",
      });
    } catch (err) {
      console.error(err);
      setRequestMessage({
        type: "error",
        text:
          err.response?.status === 401
            ? "Your session has expired. Please log in again."
            : "Could not submit the request. Please try again.",
      });
    } finally {
      setRequesting(false);
    }
  };

  if (loading) return <p>Loading book...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-bold">{book.title}</h1>
      <p className="text-gray-600">by {book.author}</p>
      <dl className="mt-4 space-y-1">
        <div>
          <dt className="inline font-semibold">ISBN: </dt>
          <dd className="inline">{book.isbn}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Genre ID: </dt>
          <dd className="inline">{book.genreId}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Copies available: </dt>
          <dd className="inline">
            {book.availableCopies} of {book.totalCopies}
          </dd>
        </div>
      </dl>
      <div className="mt-6">
        {getToken() ? (
          <button
            type="button"
            onClick={handleRequest}
            disabled={requesting}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {requesting ? "Requesting..." : "Request to borrow"}
          </button>
        ) : (
          <p>
            <Link to="/login" className="text-blue-600 underline">
              Log in
            </Link>{" "}
            to request this book.
          </p>
        )}
        {requestMessage && (
          <p
            role="status"
            className={
              requestMessage.type === "success"
                ? "mt-2 text-green-700"
                : "mt-2 text-red-600"
            }
          >
            {requestMessage.text}
          </p>
        )}
      </div>
    </div>
  );
}

export default BookDetail;
