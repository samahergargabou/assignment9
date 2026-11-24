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
