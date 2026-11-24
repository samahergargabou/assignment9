const genres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

export default function BookFilters({ filters, onChange }) {
  return (
    <section aria-label="Book filters">
      <label>
        Search by title or author{" "}
        <input value={filters.q} onChange={(event) => onChange("q", event.target.value)} />
      </label>

      <label>
        Genre{" "}
        <select value={filters.genre} onChange={(event) => onChange("genre", event.target.value)}>
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>{genre}</option>
          ))}
        </select>
      </label>

      <label>
        Read status{" "}
        <select value={filters.read} onChange={(event) => onChange("read", event.target.value)}>
          <option value="">All books</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </label>

      <label>
        Sort by{" "}
        <select value={filters.sort} onChange={(event) => onChange("sort", event.target.value)}>
          <option value="">Book ID</option>
          <option value="title">Title</option>
          <option value="author">Author</option>
          <option value="year">Year</option>
          <option value="rating">Rating</option>
        </select>
      </label>

      <label>
        Order{" "}
        <select value={filters.order} onChange={(event) => onChange("order", event.target.value)}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>
    </section>
  );
}