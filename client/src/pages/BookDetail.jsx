import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
    </div>
  );
}

export default BookDetail;
