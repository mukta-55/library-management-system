import { Link } from "react-router-dom";

function BookCard({ book }) {
  return (
    <Link
      to={`/books/${book.id}`}
      className="block rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md"
    >
      <h2 className="text-lg font-semibold">{book.title}</h2>
      <p className="text-gray-600">by {book.author}</p>
      {book.genre && <p className="text-sm text-gray-500">{book.genre.name}</p>}
      <p className="mt-2 text-sm">
        {book.availableCopies} of {book.totalCopies} copies available
      </p>
    </Link>
  );
}

export default BookCard;
