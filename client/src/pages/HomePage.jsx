import { useState, useEffect } from "react";
import axios from "axios";
import BookGrid from "../components/BookGrid.jsx";
import SearchBar from "../components/SearchBar.jsx";

function HomePage() {
  const [search, setSearch] = useState("");
  const [genreId, setGenreId] = useState("");
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/genres`)
      .then((res) => setGenres(res.data))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Library Catalog</h1>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchBar onSearch={setSearch} />
        <select
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          className="rounded border border-gray-300 p-2"
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
      <BookGrid search={search} genreId={genreId} />
    </div>
  );
}

export default HomePage;
