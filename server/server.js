import express from "express";
import cors from "cors";
import { createBook, findBookById, searchBooks, replaceBook,deleteBook,getBookStats} from "./booksStore.js";
import { validateBook,validateBookQuery } from "./validate.js";

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get("/api/books", async (req, res) => {
  const result = validateBookQuery(req.query);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const books = await searchBooks(result.options);
  return res.json(books);
});

app.post("/api/books", async (req, res) => {
  const { error, book } = validateBook(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  const createdBook = await createBook(book);

  if (!createdBook) {
    return res.status(409).json({ error: "A book with the same title and author already exists" });
  }

  return res.status(201).json(createdBook);
});

app.get("/api/books/:id", async (req, res) => {
  const rawId = req.params.id;
  const id = Number(rawId);

  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const book = await findBookById(id);

  if (!book) {
    return res.status(404).json({ error: `Book ${id} was not found` });
  }

  return res.json(book);
});

app.get("/api/stats", async (req, res) => {
  const stats = await getBookStats();
  return res.json(stats);
});

app.get("/api/crash", async (req, res) => {
  throw new Error("Intentional error for testing");
});

app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body contains invalid JSON" });
  }

  console.error(error);
  return res.status(500).json({ error: "Something went wrong" });
});

app.listen(port, () => {
  console.log(`Reading List API running at http://localhost:${port}`);
});


app.delete("/api/books/:id", async (req, res) => {
  const rawId = req.params.id;
  const id = Number(rawId);

  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const deleted = await deleteBook(id);

  if (!deleted) {
    return res.status(404).json({ error: `Book ${id} was not found` });
  }

  return res.status(204).end();
});

app.post("/api/books", async (req, res) => {
  const result = validateBook(req.body);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const book = await createBook(result.book);

  if (!book) {
    return res.status(409).json({ error: "A book with that title and author already exists" });
  }

  return res.status(201).location(`/api/books/${book.id}`).json(book);
});

app.put("/api/books/:id", async (req, res) => {
  const rawId = req.params.id;
  const id = Number(rawId);

  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const validated = validateBook(req.body);

  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  const result = await replaceBook(id, validated.book);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.json(result.book);
});
