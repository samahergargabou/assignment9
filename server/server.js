import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "./models/User.js";
import Author from "./models/Author.js";
import Book, { genres } from "./models/Book.js";
import mongoose from "mongoose";
import express from "express";
import cors from "cors";

const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1h";

if (!jwtSecret || jwtSecret.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters.");
  process.exit(1);
}

const dummyPasswordHash = await bcrypt.hash("assignment11-placeholder", 12);

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

function logRequest(req, res, next) {
  const started = performance.now();

  res.once("finish", () => {
    const duration = (performance.now() - started).toFixed(1);
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });

  next();
}

app.use(logRequest);
app.use(cors({
  origin: clientOrigin,
  exposedHeaders: ["X-Total-Count"],
}));
app.use(express.json());

function validateId(resource) {
  return (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: `Invalid ${resource} ID` });
    }

    return next();
  };
}

function sendUnauthorized(res) {
  return res
    .set("WWW-Authenticate", "Bearer")
    .status(401)
    .json({ error: "Authentication required" });
}

async function requireAuth(req, res, next) {
  const authorization = req.get("Authorization");
  const match = authorization?.match(/^Bearer[ \t]+(\S+)$/i);

  if (!match) {
    return sendUnauthorized(res);
  }

  let payload;
  try {
    payload = jwt.verify(match[1], jwtSecret, { algorithms: ["HS256"] });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return sendUnauthorized(res);
    }
    return next(error);
  }

  if (typeof payload?.sub !== "string" || !mongoose.isObjectIdOrHexString(payload.sub)) {
    return sendUnauthorized(res);
  }

  const user = await User.findById(payload.sub);

  if (!user) {
    return sendUnauthorized(res);
  }

  req.user = user;
  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    return next();
  };
}

const bookFields = ["title", "author", "year", "genre", "read", "rating", "tags"];

function pickBookFields(body) {
  return Object.fromEntries(
    Object.entries(body).filter(([field]) => bookFields.includes(field))
  );
}

let pendingCatalogWrite = Promise.resolve();

function runCatalogWrite(operation) {
  const result = pendingCatalogWrite.then(operation);
  pendingCatalogWrite = result.catch(() => {});
  return result;
}

app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password must be strings" });
  }

  if ([...password].length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res
      .status(400)
      .json({ error: "Password must have at least 8 characters and at most 72 UTF-8 bytes" });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, passwordHash });
  return res.status(201).json(user);
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    email.trim() === "" ||
    typeof password !== "string" ||
    password === ""
  ) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select("+passwordHash");

  const passwordFits = Buffer.byteLength(password, "utf8") <= 72;
  const hash = user?.passwordHash ?? dummyPasswordHash;
  const matches = await bcrypt.compare(passwordFits ? password : "", hash);

  if (!user || !passwordFits || !matches) {
    return res
      .set("WWW-Authenticate", "Bearer")
      .status(401)
      .json({ error: "Invalid email or password" });
  }

  const token = jwt.sign({ role: user.role }, jwtSecret, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: jwtExpiresIn,
  });

  return res.json({ token, user: user.toJSON() });
});

app.get("/api/me", requireAuth, (req, res) => {
  return res.json(req.user);
});

app.use("/api/books", requireAuth);
app.use("/api/stats", requireAuth);
app.use("/api/authors", requireAuth);

app.get("/api/books", async (req, res) => {
  const allowed = ["genre", "read", "author", "tag", "q", "sort", "order", "limit", "page"];

  for (const [name, value] of Object.entries(req.query)) {
    if (Array.isArray(value)) {
      return res.status(400).json({ error: `Query parameter "${name}" must appear only once` });
    }

    if (!allowed.includes(name) || typeof value !== "string") {
      return res.status(400).json({ error: `Invalid query parameter "${name}"` });
    }
  }

  const {
    genre,
    read,
    author,
    tag,
    q,
    sort = "createdAt",
    order = "asc",
    limit = "10",
    page = "1",
  } = req.query;

  if (genre !== undefined && !genres.includes(genre)) {
    return res.status(400).json({ error: "Invalid genre" });
  }

  if (read !== undefined && !["true", "false"].includes(read)) {
    return res.status(400).json({ error: 'Read must be "true" or "false"' });
  }

  if (author !== undefined && !mongoose.isObjectIdOrHexString(author)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  if (tag !== undefined && (tag.trim().length < 1 || tag.trim().length > 20)) {
    return res.status(400).json({ error: "Tag must be 1 to 20 characters" });
  }

  if (!["title", "year", "rating", "createdAt"].includes(sort)) {
    return res.status(400).json({ error: "Invalid sort field" });
  }

  if (!["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: 'Order must be "asc" or "desc"' });
  }

  const pageSize = Number(limit);
  const pageNumber = Number(page);
  const offset = (pageNumber - 1) * pageSize;

  if (!/^\d+$/.test(limit) || pageSize < 1 || pageSize > 50) {
    return res.status(400).json({ error: "Limit must be an integer from 1 to 50" });
  }

  if (!/^\d+$/.test(page) || pageNumber < 1 || !Number.isSafeInteger(offset)) {
    return res.status(400).json({ error: "Invalid page number" });
  }

  const filter = { owner: req.user._id };

  if (genre !== undefined) filter.genre = genre;
  if (read !== undefined) filter.read = read === "true";
  if (author !== undefined) filter.author = author;
  if (tag !== undefined) filter.tags = tag.trim().toLowerCase();

  if (q?.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = new RegExp(escaped, "i");
  }

  const direction = order === "desc" ? -1 : 1;
  const [books, total] = await Promise.all([
    Book.find(filter)
      .sort({ [sort]: direction, _id: direction })
      .skip(offset)
      .limit(pageSize)
      .populate("author", "name"),
    Book.countDocuments(filter),
  ]);

  return res.set("X-Total-Count", String(total)).json(books);
});

app.get("/api/books/:id", validateId("book"), async (req, res) => {
  const { id } = req.params;

  const book = await Book.findOne({ _id: id, owner: req.user._id })
    .populate("author", "name");

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.json(book);
});

app.post("/api/books", async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Send a JSON object with the book details" });
  }

  const book = new Book({
    ...pickBookFields(body),
    owner: req.user._id,
  });
  await book.validate();

  return await runCatalogWrite(async () => {
    if (!(await Author.exists({ _id: book.author }))) {
      return res.status(400).json({ error: "Choose an author that exists" });
    }

    await book.save();
    await book.populate("author", "name");

    return res.status(201).location(`/api/books/${book.id}`).json(book);
  });
});

function saveBookChanges(replace) {
  return async (req, res) => {
    const { id } = req.params;
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Send a JSON object with the book details" });
    }

    const changes = pickBookFields(body);

    return await runCatalogWrite(async () => {
      const book = await Book.findOne({ _id: id, owner: req.user._id });

      if (!book) {
        return res.status(404).json({ error: "Book not found" });
      }

      if (replace) {
        book.set({
          title: changes.title,
          author: changes.author,
          year: changes.year,
          genre: "other",
          read: false,
          rating: null,
          tags: [],
          ...changes,
        });
      } else {
        book.set(changes);
      }

      if (replace || Object.hasOwn(changes, "author")) {
        await book.validate();

        if (!(await Author.exists({ _id: book.author }))) {
          return res.status(400).json({ error: "Choose an author that exists" });
        }
      }

      await book.save();
      await book.populate("author", "name");
      return res.json(book);
    });
  };
}

app.put("/api/books/:id", validateId("book"), saveBookChanges(true));
app.patch("/api/books/:id", validateId("book"), saveBookChanges(false));

app.delete("/api/books/:id", validateId("book"), async (req, res) => {
  const { id } = req.params;

  return await runCatalogWrite(async () => {
    const result = await Book.deleteOne({ _id: id, owner: req.user._id });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(204).end();
  });
});

app.get("/api/stats", async (req, res) => {
  const books = await Book.find({ owner: req.user._id }).select("read rating genre");
  const byGenre = {};
  let read = 0;
  let ratedCount = 0;
  let ratingSum = 0;

  for (const book of books) {
    byGenre[book.genre] = (byGenre[book.genre] ?? 0) + 1;

    if (book.read) {
      read += 1;
    }

    if (book.rating !== null) {
      ratedCount += 1;
      ratingSum += book.rating;
    }
  }

  return res.json({
    total: books.length,
    read,
    unread: books.length - read,
    averageRating: ratedCount === 0 ? null : ratingSum / ratedCount,
    byGenre,
  });
});

app.get("/api/authors", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  return res.json(authors);
});

app.get("/api/authors/:id", validateId("author"), async (req, res) => {
  const { id } = req.params;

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

app.patch("/api/authors/:id", requireRole("admin"), validateId("author"), async (req, res) => {
  const { id } = req.params;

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

app.delete("/api/authors/:id", requireRole("admin"), validateId("author"), async (req, res) => {
  const { id } = req.params;

  return await runCatalogWrite(async () => {
    if (await Book.exists({ author: id })) {
      return res.status(409).json({ error: "Cannot delete an author who still has books" });
    }

    const result = await Author.deleteOne({ _id: id });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Author not found" });
    }

    return res.status(204).end();
  });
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
    if (error.keyPattern?.email) {
      return { status: 409, body: { error: "An account with that email already exists" } };
    }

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

  console.error("Request failed:", error.name, error.code ?? "");
  return res.status(500).json({ error: "Something went wrong" });
});

async function removeLegacyBookIndex() {
  const legacyIndexName = "title_1_author_1";
  const indexes = await Book.listIndexes();

  if (!indexes.some((index) => index.name === legacyIndexName)) {
    return;
  }

  try {
    await Book.collection.dropIndex(legacyIndexName);
  } catch (error) {
    // Another server instance may have removed the index after we listed it.
    if (error.codeName !== "IndexNotFound") {
      throw error;
    }
  }
}

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log("Connected to MongoDB");

  await Promise.all([Author.init(), Book.init(), User.init()]);
  await removeLegacyBookIndex();

  app.listen(port, () => {
    console.log(`Reading List API running at http://localhost:${port}`);
  });
} catch (error) {
  console.error("Could not connect to MongoDB:", error.message);
  process.exit(1);
}
