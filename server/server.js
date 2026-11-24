import express from "express";
import cors from "cors";
import { findBookById, listBooks } from "./booksStore.js";

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get("/api/books", async (req, res) => {
  const books = await listBooks();
  return res.json(books);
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

app.listen(port, () => {
  console.log(`Reading List API running at http://localhost:${port}`);
});