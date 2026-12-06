import { useContext } from "react";
import { Link } from "react-router-dom";
import { ReadingListContext } from "../context/ReadingListContext";

export default function ReadingListPage() {
  const { readingList, dispatch } = useContext(ReadingListContext);

  return (
    <div className="mx-auto max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Reading List</h1>
        {readingList.length > 0 && (
          <button
            type="button"
            onClick={() => dispatch({ type: "CLEAR_LIST" })}
            className="rounded border border-gray-300 px-3 py-1 text-sm"
          >
            Clear list
          </button>
        )}
      </div>
      {readingList.length === 0 ? (
        <p>
          Your reading list is empty.{" "}
          <Link to="/" className="text-blue-600 underline">
            Browse the catalog
          </Link>{" "}
          to add books.
        </p>
      ) : (
        <ul className="space-y-3">
          {readingList.map((book) => (
            <li
              key={book.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-4"
            >
              <Link to={`/books/${book.id}`} className="block">
                <p className="font-semibold">{book.title}</p>
                <p className="text-sm text-gray-600">by {book.author}</p>
              </Link>
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: "REMOVE_BOOK", payload: book.id })
                }
                className="rounded border border-gray-300 px-3 py-1 text-sm"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
