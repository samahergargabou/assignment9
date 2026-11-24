import { useEffect, useState } from "react";
import { getBooks } from "./api/books.js";
import BookFilters from "./components/BookFilters.jsx";

const initialFilters = { q: "", genre: "", read: "", sort: "", order: "asc" };
const loadingState = { books: [], error: "", loading: true };

export default function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState(loadingState);

  function changeFilter(name, value) {
    setResult(loadingState);
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      try {
        const books = await getBooks(filters, controller.signal);

        if (!controller.signal.aborted) {
          setResult({ books, error: "", loading: false });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ books: [], error: error.message, loading: false });
        }
      }
    }

    loadBooks();
    return () => controller.abort();
  }, [filters]);

  return (
    <main>
      <h1>Reading List</h1>
      <BookFilters filters={filters} onChange={changeFilter} />

      {result.loading && <p>Loading books…</p>}
      {result.error && <p role="alert">{result.error}</p>}
      {!result.loading && !result.error && result.books.length === 0 && (
        <p>No books found.</p>
      )}

      <ul>
        {result.books.map((book) => (
          <li key={book.id}>
            <strong>{book.title}</strong> by {book.author} ({book.year})
            {" · "}{book.genre}{" · "}{book.read ? "Read" : "Unread"}
            {" · "}{book.rating === null ? "Unrated" : `${book.rating}/5`}
          </li>
        ))}
      </ul>
    </main>
  );
}