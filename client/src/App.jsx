import { useEffect, useState } from "react";
import {
  createBook,
  deleteBook,
  getBooks,
  getStats,
  replaceBook,
  updateBook,
} from "./api/books.js";


import BookFilters from "./components/BookFilters.jsx";
import BookForm from "./components/BookForm.jsx";

const initialFilters = { q: "", genre: "", read: "", sort: "", order: "asc" };
const loadingState = { books: [], error: "", loading: true };

export default function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState(loadingState);
  const [reloadCount, setReloadCount] = useState(0);
  const [editingBook, setEditingBook] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [actionError, setActionError] = useState("");
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  function changeFilter(name, value) {
    setResult(loadingState);
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  function selectBookToEdit(book) {
    setSaveError("");
    setEditingBook(book);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      try {
        const { books, total } = await getBooks(filters, controller.signal);

        if (!controller.signal.aborted) {
         setResult({ books, total, error: "", loading: false });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ books: [], error: error.message, loading: false });
        }
      }
    }

    loadBooks();
    return () => controller.abort();
  }, [filters, reloadCount]);

  useEffect(() => {
  const controller = new AbortController();

  async function loadStats() {
    try {
      const currentStats = await getStats(controller.signal);
      if (!controller.signal.aborted) {
        setStats(currentStats);
        setStatsError("");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setStatsError(error.message);
      }
    }
  }

  loadStats();
  return () => controller.abort();
}, [reloadCount]);

async function runBookAction(sendRequest) {
  setSaving(true);
  setActionError("");

  try {
    await sendRequest();
    setResult(loadingState);
    setReloadCount((count) => count + 1);
  } catch (error) {
    setActionError(error.message);
  } finally {
    setSaving(false);
  }
}

  async function saveBook(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const rating = fields.get("rating");

    const details = {
      title: fields.get("title"),
      author: fields.get("author"),
      year: Number(fields.get("year")),
      genre: fields.get("genre"),
      read: fields.has("read"),
      rating: rating === "" ? null : Number(rating),
    };

    setSaving(true);
    setSaveError("");

    try {
      if (editingBook) {
        await replaceBook(editingBook.id, details);
      } else {
        await createBook(details);
      }

      form.reset();
      setEditingBook(null);
      setResult(loadingState);
      setReloadCount((count) => count + 1);
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <h1>Reading List</h1>

      <BookForm
        key={editingBook?.id ?? "new"}
        book={editingBook}
        saving={saving}
        error={saveError}
        onSave={saveBook}
        onCancel={() => selectBookToEdit(null)}
      />

      <BookFilters filters={filters} onChange={changeFilter} />

      {result.loading && <p>Loading books…</p>}
      {result.error && <p role="alert">{result.error}</p>}
      {!result.loading && !result.error && result.books.length === 0 && (
        <p>No books found.</p>
      )}

            <ul>
        {result.books.map((book) => (
          <li key={book.id}>
            <strong>{book.title}</strong> by {book.author?.name ?? "Unknown author"} ({book.year})
            {" · "}{book.genre}{" · "}{book.read ? "Read" : "Unread"}
            {" · "}{book.rating === null ? "Unrated" : `${book.rating}/5`}
            {" "}
            <button
              type="button"
              disabled={saving}
              onClick={() => selectBookToEdit(book)}
            >
              Edit
            </button>
            {" "}
            <button
              type="button"
              disabled={saving || Boolean(editingBook)}
              onClick={() => {
                const changes = book.read
                  ? { read: false, rating: null }
                  : { read: true };
                runBookAction(() => updateBook(book.id, changes));
              }}
            >
              {book.read ? "Mark unread" : "Mark read"}
            </button>
            {" "}
            <label>
              Rating{" "}
              <select
                value={book.rating ?? ""}
                disabled={!book.read || saving || Boolean(editingBook)}
                onChange={(event) => {
                  const value = event.target.value;
                  const rating = value === "" ? null : Number(value);
                  runBookAction(() => updateBook(book.id, { rating }));
                }}
              >
                <option value="">Unrated</option>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating}
                  </option>
                ))}
              </select>
            </label>
            {" "}
            <button
              type="button"
              disabled={saving || Boolean(editingBook)}
              onClick={() => runBookAction(() => deleteBook(book.id))}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      {actionError && <p role="alert">{actionError}</p>}

      <section>
        <h2>Statistics</h2>
        {statsError && <p role="alert">{statsError}</p>}
        {!stats && !statsError && <p>Loading statistics…</p>}
        {stats && (
          <>
            <p>Total: {stats.total} · Read: {stats.read} · Unread: {stats.unread}</p>
            <p>Average rating: {stats.averageRating?.toFixed(2) ?? "No ratings yet"}</p>
            <ul>
              {Object.entries(stats.byGenre).map(([genre, count]) => (
                <li key={genre}>{genre}: {count}</li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}