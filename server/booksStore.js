import { validateBook } from "./validate.js";

let books = [
  {
    id: 1,
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    year: 1937,
    genre: "fantasy",
    read: true,
    rating: 5,
  },
  {
    id: 2,
    title: "Pride and Prejudice",
    author: "Jane Austen",
    year: 1813,
    genre: "fiction",
    read: true,
    rating: 4,
  },
  {
    id: 3,
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    year: 1988,
    genre: "science",
    read: false,
    rating: null,
  },
  {
    id: 4,
    title: "The Little Prince",
    author: "Antoine de Saint-Exupéry",
    year: 1943,
    genre: "fiction",
    read: true,
    rating: 5,
  },
  {
    id: 5,
    title: "The Fellowship of the Ring",
    author: "J.R.R. Tolkien",
    year: 1954,
    genre: "fantasy",
    read: false,
    rating: null,
  },
  {
    id: 6,
    title: "Cosmos",
    author: "Carl Sagan",
    year: 1980,
    genre: "science",
    read: true,
    rating: 4,
  },
];

let nextId = 7;

export async function listBooks() {
  await new Promise((resolve) => setTimeout(resolve, 25));
  return books;
}

export async function getBookStats() {
  const allBooks = await listBooks();
  const byGenre = {};
  let readCount = 0;
  let ratedCount = 0;
  let ratingSum = 0;

  for (const book of allBooks) {
    byGenre[book.genre] = (byGenre[book.genre] ?? 0) + 1;

    if (book.read) {
      readCount += 1;
    }

    if (book.rating !== null) {
      ratedCount += 1;
      ratingSum += book.rating;
    }
  }

  return {
    total: allBooks.length,
    read: readCount,
    unread: allBooks.length - readCount,
    averageRating: ratedCount === 0 ? null : ratingSum / ratedCount,
    byGenre,
  };
}

export async function searchBooks({ genre, read, search, sort, order, limit, page }) {
  const allBooks = await listBooks();

  const matches = allBooks.filter((book) => {
    const matchesGenre = genre === undefined || book.genre === genre;
    const matchesRead = read === undefined || book.read === (read === "true");
    const matchesSearch =
      book.title.toLowerCase().includes(search) ||
      book.author.toLowerCase().includes(search);

    return matchesGenre && matchesRead && matchesSearch;
  });

  const direction = order === "desc" ? -1 : 1;

  matches.sort((first, second) => {
    const firstValue = first[sort];
    const secondValue = second[sort];

    if (sort === "rating") {
      if (firstValue === null && secondValue === null) return 0;
      if (firstValue === null) return 1;
      if (secondValue === null) return -1;
    }

    if (typeof firstValue === "string") {
      return direction * firstValue.localeCompare(secondValue);
    }

    return direction * (firstValue - secondValue);
  });

  const start = (page - 1) * limit;
  return matches.slice(start, start + limit);
}

export async function findBookById(id) {
  const allBooks = await listBooks();
  return allBooks.find((book) => book.id === id);
}

export async function createBook(details) {
  await new Promise((resolve) => setTimeout(resolve, 25));

  const duplicate = books.some(
    (book) =>
      book.title.toLowerCase() === details.title.toLowerCase() &&
      book.author.toLowerCase() === details.author.toLowerCase()
  );

  if (duplicate) {
    return null;
  }

  const book = { id: nextId, ...details };
  nextId += 1;
  books = [...books, book];

  return book;
}

export async function replaceBook(id, details, { partial = false } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 25));

  const existingBook = books.find((book) => book.id === id);

  if (!existingBook) {
    return { status: 404, error: `Book ${id} was not found` };
  }

  const candidate = partial ? { ...existingBook, ...details } : details;
  const validated = validateBook(candidate);

  if (validated.error) {
    return { status: 400, error: validated.error };
  }

  const updatedBook = { id, ...validated.book };
  const duplicate = books.some(
    (book) =>
      book.id !== id &&
      book.title.toLowerCase() === updatedBook.title.toLowerCase() &&
      book.author.toLowerCase() === updatedBook.author.toLowerCase()
  );

  if (duplicate) {
    return {
      status: 409,
      error: "A book with that title and author already exists",
    };
  }

  books = books.map((book) => (book.id === id ? updatedBook : book));
  return { book: updatedBook };
}

export async function deleteBook(id) {
  await new Promise((resolve) => setTimeout(resolve, 25));

  const remainingBooks = books.filter((book) => book.id !== id);

  if (remainingBooks.length === books.length) {
    return false;
  }

  books = remainingBooks;
  return true;
}