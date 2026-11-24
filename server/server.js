import express from "express";
import cors from "cors";
import { listBooks } from "./booksStore.js";

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get("/api/books", async (req, res) => {
  const books = await listBooks();
  return res.json(books);
});

app.listen(port, () => {
  console.log(`Reading List API running at http://localhost:${port}`);
});