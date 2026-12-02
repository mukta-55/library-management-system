import { useContext } from "react";
import { Link } from "react-router-dom";
import { ReadingListContext } from "../context/ReadingListContext";

function BookCard({ book }) {
  const { readingList, dispatch } = useContext(ReadingListContext);
  const inList = readingList.some((b) => b.id === book.id);

  return (
    <div className="rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md">
      <Link to={`/books/${book.id}`} className="block">
        <h2 className="text-lg font-semibold">{book.title}</h2>
        <p className="text-gray-600">by {book.author}</p>
        {book.genre && (
          <p className="text-sm text-gray-500">{book.genre.name}</p>
        )}
        <p className="mt-2 text-sm">
          {book.availableCopies} of {book.totalCopies} copies available
        </p>
      </Link>
      <button
        type="button"
        onClick={() =>
          dispatch(
            inList
              ? { type: "REMOVE_BOOK", payload: book.id }
              : { type: "ADD_BOOK", payload: book },
          )
        }
        className="mt-3 rounded border border-gray-300 px-3 py-1 text-sm"
      >
        {inList ? "Remove from reading list" : "Add to reading list"}
      </button>
    </div>
  );
}

export default BookCard;
