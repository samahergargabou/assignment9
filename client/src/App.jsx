import { useEffect, useState } from "react";
import { getAuthors } from "./api/authors.js";
import {
  createBook,
  deleteBook,
  getBooks,
  getStats,
  replaceBook,
  updateBook,
} from "./api/books.js";
import AuthorManager from "./components/AuthorManager.jsx";
import BookFilters from "./components/BookFilters.jsx";
import BookForm from "./components/BookForm.jsx";
import { useAuth } from "./auth/AuthContext.jsx";

const pageSize = 5;

const initialFilters = {
  q: "",
  genre: "",
  author: "",
  read: "",
  sort: "",
  order: "asc",
  page: 1,
  limit: pageSize,
};

const loadingState = { books: [], total: 0, error: "", loading: true };

export default function App() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState(loadingState);
  const [reloadCount, setReloadCount] = useState(0);
  const [editingBook, setEditingBook] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [actionError, setActionError] = useState("");
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [authors, setAuthors] = useState([]);
  const [authorsError, setAuthorsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadAuthors() {
      try {
        const items = await getAuthors(controller.signal);

        if (!controller.signal.aborted) {
          setAuthors(items);
          setAuthorsError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setAuthorsError(error.message);
        }
      }
    }

    loadAuthors();
    return () => controller.abort();
  }, [reloadCount]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      try {
        const { books, total } = await getBooks(filters, controller.signal);

        if (controller.signal.aborted) return;

        const lastPage = Math.max(1, Math.ceil(total / pageSize));

        if (filters.page > lastPage) {
          setFilters((previous) => ({ ...previous, page: lastPage }));
          return;
        }

        setResult({ books, total, error: "", loading: false });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            books: [],
            total: 0,
            error: error.message,
            loading: false,
          });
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

  function changeFilter(name, value) {
    setResult(loadingState);
    setFilters((previous) => ({ ...previous, [name]: value, page: 1 }));
  }

  function goToPage(page) {
    setResult(loadingState);
    setFilters((previous) => ({ ...previous, page }));
  }

  function selectBookToEdit(book) {
    setSaveError("");
    setEditingBook(book);
  }

  function refreshBooksAndStats() {
    setResult(loadingState);
    setReloadCount((count) => count + 1);
  }

  function refreshAfterAuthorChange(deletedId) {
    if (deletedId) {
      setFilters((previous) =>
        previous.author === deletedId
          ? { ...previous, author: "", page: 1 }
          : previous
      );
    }

    refreshBooksAndStats();
  }

  async function runBookAction(sendRequest) {
    setSaving(true);
    setActionError("");

    try {
      await sendRequest();
      refreshBooksAndStats();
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
      tags: String(fields.get("tags") ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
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
      refreshBooksAndStats();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  const lastPage = Math.max(1, Math.ceil(result.total / pageSize));

  return (
    <main>
      <h1>Reading List</h1>
      <p>
        Signed in as <strong>{user.email}</strong> ({user.role})
        {" "}<button type="button" onClick={logout}>Log out</button>
      </p>

      <BookForm
        key={editingBook?.id ?? "new"}
        book={editingBook}
        authors={authors}
        saving={saving}
        error={saveError}
        onSave={saveBook}
        onCancel={() => selectBookToEdit(null)}
      />

      {authorsError && <p role="alert">{authorsError}</p>}

      <BookFilters
        filters={filters}
        authors={authors}
        onChange={changeFilter}
      />

      {result.loading && <p>Loading books…</p>}
      {result.error && <p role="alert">{result.error}</p>}
      {!result.loading && !result.error && result.books.length === 0 && (
        <p>No books found.</p>
      )}

      <ul>
        {result.books.map((book) => (
          <li key={book.id}>
            <strong>{book.title}</strong> by{" "}
            {book.author?.name ?? "Unknown author"} ({book.year})
            {" · "}{book.genre}{" · "}{book.read ? "Read" : "Unread"}
            {" · "}{book.rating === null ? "Unrated" : `${book.rating}/5`}
            {book.tags?.length > 0 && (
              <span> · Tags: {book.tags.join(", ")}</span>
            )}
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
                  <option key={rating} value={rating}>{rating}</option>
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

      {!result.loading && !result.error && (
        <nav aria-label="Book pages">
          <button
            type="button"
            disabled={filters.page <= 1}
            onClick={() => goToPage(filters.page - 1)}
          >
            Previous
          </button>
          {" "}Page {filters.page} of {lastPage}{" "}
          <button
            type="button"
            disabled={filters.page >= lastPage}
            onClick={() => goToPage(filters.page + 1)}
          >
            Next
          </button>
        </nav>
      )}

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

      <AuthorManager
        authors={authors}
        canManage={user.role === "admin"}
        onChanged={refreshAfterAuthorChange}
      />
    </main>
  );
}
