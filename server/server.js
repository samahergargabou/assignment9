import Author from "./models/Author.js";
import Book from "./models/Book.js";
import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import {
  createBook,
  deleteBook,
  findBookById,
  getBookStats,
  replaceBook,
  searchBooks,
} from "./booksStore.js";
import { validateBook, validateBookQuery } from "./validate.js";

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

function parseBookId(value) {
  const id = Number(value);

  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    return null;
  }

  return id;
}

app.get("/api/books", async (req, res) => {
  const result = validateBookQuery(req.query);

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const books = await searchBooks(result.options);
  return res.json(books);
});

app.get("/api/books/:id", async (req, res) => {
  const id = parseBookId(req.params.id);

  if (id === null) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const book = await findBookById(id);

  if (!book) {
    return res.status(404).json({ error: `Book ${id} was not found` });
  }

  return res.json(book);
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
  const id = parseBookId(req.params.id);

  if (id === null) {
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

app.patch("/api/books/:id", async (req, res) => {
  const id = parseBookId(req.params.id);

  if (id === null) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const changes = req.body;

  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    return res.status(400).json({ error: "Send a JSON object with the fields to change" });
  }

  const result = await replaceBook(id, changes, { partial: true });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.json(result.book);
});

app.delete("/api/books/:id", async (req, res) => {
  const id = parseBookId(req.params.id);

  if (id === null) {
    return res.status(400).json({ error: "Book ID must be a positive integer" });
  }

  const deleted = await deleteBook(id);

  if (!deleted) {
    return res.status(404).json({ error: `Book ${id} was not found` });
  }

  return res.status(204).end();
});

app.get("/api/stats", async (req, res) => {
  const stats = await getBookStats();
  return res.json(stats);
});

app.get("/api/crash", async () => {
  throw new Error("Intentional error for testing");
});

app.get("/api/authors", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  return res.json(authors);
});

app.get("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findById(id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  return res.json(author);
});

app.post("/api/authors", async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Send a JSON object with the author details" });
  }

  const author = await Author.create({ name: body.name, born: body.born });
  return res.status(201).location(`/api/authors/${author.id}`).json(author);
});

app.patch("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Send a JSON object with the author changes" });
  }

  const author = await Author.findById(id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  if (Object.hasOwn(body, "name")) author.name = body.name;
  if (Object.hasOwn(body, "born")) author.born = body.born;

  await author.save();
  return res.json(author);
});

app.delete("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  if (await Book.exists({ author: id })) {
    return res.status(409).json({ error: "Cannot delete an author who still has books" });
  }

  const result = await Author.deleteOne({ _id: id });

  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Author not found" });
  }

  return res.status(204).end();
});

app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Not found" });
});

function translateDatabaseError(error) {
  if (error.name === "ValidationError") {
    return {
      status: 400,
      body: {
        error: "Validation failed",
        details: Object.values(error.errors).map((field) => field.message),
      },
    };
  }

  if (error.name === "CastError") {
    return { status: 400, body: { error: `Invalid value for ${error.path}` } };
  }

  if (error.code === 11000) {
    const message = error.keyPattern?.name
      ? "An author with that name already exists"
      : "A book with that title and author already exists";

    return { status: 409, body: { error: message } };
  }

  return null;
}

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body contains invalid JSON" });
  }

  const translated = translateDatabaseError(error);

  if (translated) {
    return res.status(translated.status).json(translated.body);
  }

  console.error(error);
  return res.status(500).json({ error: "Something went wrong" });
});

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log("Connected to MongoDB");

  await Promise.all([Author.init(), Book.init()]);

  app.listen(port, () => {
    console.log(`Reading List API running at http://localhost:${port}`);
  });
} catch (error) {
  console.error("Could not connect to MongoDB:", error.message);
  process.exit(1);
}