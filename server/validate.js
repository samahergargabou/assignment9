const genres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

export function validateBook(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Send a JSON object with the book details" };
  }

  const { year, genre, read = false, rating = null } = body;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";

  if (title.length < 1 || title.length > 100) {
    return { error: "Title must contain 1 to 100 characters" };
  }

  if (author.length < 1 || author.length > 100) {
    return { error: "Author must contain 1 to 100 characters" };
  }

  const currentYear = new Date().getFullYear();
  if (!Number.isInteger(year) || year < 1000 || year > currentYear) {
    return { error: `Year must be an integer between 1000 and ${currentYear}` };
  }

  if (!genres.includes(genre)) {
    return { error: `Genre must be one of: ${genres.join(", ")}` };
  }

  if (typeof read !== "boolean") {
    return { error: "Read must be true or false" };
  }

  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return { error: "Rating must be an integer from 1 to 5 or null" };
  }

  if (rating !== null && !read) {
    return { error: "Mark the book as read before rating it" };
  }

  return { book: { title, author, year, genre, read, rating } };
}

export function validateBookQuery(query) {
  const allowed = ["genre", "read", "q", "sort", "order", "limit", "page"];

  for (const [name, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      return { error: `Query parameter "${name}" must appear only once` };
    }

    if (!allowed.includes(name) || typeof value !== "string") {
      return { error: `Unsupported query parameter "${name}"` };
    }
  }

  const {
    genre,
    read,
    q = "",
    sort,
    order = "asc",
    limit = "50",
    page = "1",
  } = query;

  if (genre !== undefined && !genres.includes(genre)) {
    return { error: `Genre must be one of: ${genres.join(", ")}` };
  }

  if (read !== undefined && read !== "true" && read !== "false") {
    return { error: "Read must be true or false" };
  }

  if (sort !== undefined && !["title", "author", "year", "rating"].includes(sort)) {
    return { error: "Sort must be title, author, year, or rating" };
  }

  if (order !== "asc" && order !== "desc") {
    return { error: "Order must be asc or desc" };
  }

  const pageSize = Number(limit);
  const pageNumber = Number(page);

  if (!/^\d+$/.test(limit) || pageSize < 1 || pageSize > 50) {
    return { error: "Limit must be an integer from 1 to 50" };
  }

  if (!/^\d+$/.test(page) || !Number.isSafeInteger(pageNumber) || pageNumber < 1) {
    return { error: "Page must be a positive integer" };
  }

  return {
    options: {
      genre,
      read,
      search: q.trim().toLowerCase(),
      sort: sort ?? "id",
      order,
      limit: pageSize,
      page: pageNumber,
    },
  };
}
