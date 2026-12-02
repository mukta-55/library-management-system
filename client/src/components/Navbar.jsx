import { useContext } from "react";
import { Link } from "react-router-dom";
import { ReadingListContext } from "../context/ReadingListContext";

export default function Navbar() {
  const { readingList } = useContext(ReadingListContext);

  return (
    <nav className="flex items-center gap-4 border-b border-gray-200 px-6 py-3">
      <Link to="/" className="font-semibold">
        Library
      </Link>
      <Link to="/book-space">Book a Space</Link>
      <Link to="/login">Login</Link>
      <Link to="/register">Register</Link>
      <span className="ml-auto">Reading list: {readingList.length}</span>
    </nav>
  );
}
