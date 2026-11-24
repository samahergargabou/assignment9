let books = [
  {
    id: 1, title: "The Hobbit", author: "J.R.R. Tolkien",
    year: 1937, genre: "fantasy", read: true, rating: 5,
  },
  {
    id: 2, title: "Pride and Prejudice", author: "Jane Austen",
    year: 1813, genre: "fiction", read: true, rating: 4,
  },
  {
    id: 3, title: "A Brief History of Time", author: "Stephen Hawking",
    year: 1988, genre: "science", read: false, rating: null,
  },
  {
    id: 4, title: "The Little Prince", author: "Antoine de Saint-Exupéry",
    year: 1943, genre: "fiction", read: true, rating: 5,
  },
  {
    id: 5, title: "The Fellowship of the Ring", author: "J.R.R. Tolkien",
    year: 1954, genre: "fantasy", read: false, rating: null,
  },
  {
    id: 6, title: "Cosmos", author: "Carl Sagan",
    year: 1980, genre: "science", read: true, rating: 4,
  },
];

export async function listBooks() {
  await new Promise((resolve) => setTimeout(resolve, 25));
  return books;
}

export async function findBookById(id) {
  const allBooks = await listBooks();
  return allBooks.find((book) => book.id === id);
}

let nextId = 7;

export async function createBook(details) {
  await new Promise((resolve) => setTimeout(resolve, 25));

  const duplicate = books.some((book) =>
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

