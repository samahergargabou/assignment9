const genres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

export default function BookForm({
  book,
  authors = [],
  saving,
  error,
  onSave,
  onCancel,
}) {
  return (
    <section>
      <h2>{book ? "Edit book" : "Add a book"}</h2>

      <form onSubmit={onSave}>
        <fieldset disabled={saving}>
          <p>
            <label>
              Title{" "}
              <input
                name="title"
                defaultValue={book?.title ?? ""}
                required
                maxLength={100}
              />
            </label>
          </p>

          <p>
            <label>
              Author{" "}
              <select name="author" defaultValue={book?.author?.id ?? ""} required>
                <option value="" disabled>Choose an author</option>
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>{author.name}</option>
                ))}
              </select>
            </label>
          </p>

          <p>
            <label>
              Year{" "}
              <input name="year" type="number" defaultValue={book?.year ?? ""} required />
            </label>
          </p>

          <p>
            <label>
              Genre{" "}
              <select name="genre" defaultValue={book?.genre ?? "fiction"}>
                {genres.map((genre) => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
            </label>
          </p>

          <p>
            <label>
              <input name="read" type="checkbox" defaultChecked={book?.read ?? false} />
              {" "}I’ve read this book
            </label>
          </p>

          <p>
            <label>
              Rating{" "}
              <select name="rating" defaultValue={book?.rating ?? ""}>
                <option value="">Unrated</option>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <option key={rating} value={rating}>{rating}</option>
                ))}
              </select>
            </label>
          </p>

          <p>
            <label>
              Tags{" "}
              <input
                name="tags"
                defaultValue={book?.tags?.join(", ") ?? ""}
                placeholder="space, classic"
              />
            </label>
          </p>

          <button type="submit">
            {saving ? "Saving…" : book ? "Save changes" : "Add book"}
          </button>
          {book && <button type="button" onClick={onCancel}>Cancel</button>}
        </fieldset>

        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}