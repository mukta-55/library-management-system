import { useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ReadingListContext } from "../context/ReadingListContext";
import { getRole, getToken, logout } from "../utils/auth";

export default function Navbar() {
  const { readingList } = useContext(ReadingListContext);
  const navigate = useNavigate();
  // Subscribing to the location re-renders the navbar after every navigation,
  // so the login state shown here stays current.
  useLocation();
  const token = getToken();
  const role = getRole();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="flex flex-wrap items-center gap-4 border-b border-gray-200 px-6 py-3">
      <Link to="/" className="font-semibold">
        Library
      </Link>
      <Link to="/book-space">Book a Space</Link>
      {token && <Link to="/my-requests">My Requests</Link>}
      {role === "LIBRARIAN" && <Link to="/admin/borrow-requests">Admin</Link>}
      {!token && <Link to="/login">Login</Link>}
      {!token && <Link to="/register">Register</Link>}
      {token && (
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      )}
      <Link to="/reading-list" className="ml-auto">
        Reading list: {readingList.length}
      </Link>
    </nav>
  );
}
