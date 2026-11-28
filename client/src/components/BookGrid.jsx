import { useState, useEffect } from "react";
import axios from "axios";
import BookCard from "./BookCard.jsx";

function BookGrid({ search, genreId }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    axios
      .get(`${import.meta.env.VITE_API_URL}/books`, {
        params: { genreId: genreId || undefined, search: search || undefined },
      })
      .then((res) => {
        if (!ignore) setBooks(res.data);
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError("Failed to load books.");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [search, genreId]);

  if (loading) return <p>Loading books...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (books.length === 0) return <p>No books found.</p>;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {books.map((b) => (
        <BookCard key={b.id} book={b} />
      ))}
    </div>
  );
}

export default BookGrid;
