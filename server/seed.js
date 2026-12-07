import bcrypt from "bcrypt";
import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

const seedPassword = process.env.SEED_PASSWORD;

try {
  if (!seedPassword || [...seedPassword].length < 8 || Buffer.byteLength(seedPassword, "utf8") > 72) {
    throw new Error("Set SEED_PASSWORD to a password with at least 8 characters and at most 72 UTF-8 bytes.");
  }

  const demoAccounts = [
    { email: "reader1@example.com", role: "user" },
    { email: "reader2@example.com", role: "user" },
    { email: "admin@example.com", role: "admin" },
  ];

  const accountsWithHashes = await Promise.all(
    demoAccounts.map(async (account) => ({
      ...account,
      passwordHash: await bcrypt.hash(seedPassword, 12),
    }))
  );

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init(), User.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  const [reader1, reader2] = await User.insertMany(accountsWithHashes);

  const [tolkien, austen, hawking, sagan] = await Author.insertMany([
    { name: "J.R.R. Tolkien" },
    { name: "Jane Austen" },
    { name: "Stephen Hawking" },
    { name: "Carl Sagan" },
  ]);

  const books = await Book.insertMany([
    {
      title: "The Hobbit",
      owner: reader1._id,
      author: tolkien._id,
      year: 1937,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["adventure", "classic"],
    },
    {
      title: "The Fellowship of the Ring",
      owner: reader1._id,
      author: tolkien._id,
      year: 1954,
      genre: "fantasy",
      tags: ["adventure"],
    },
    {
      title: "Pride and Prejudice",
      owner: reader1._id,
      author: austen._id,
      year: 1813,
      genre: "fiction",
      read: true,
      rating: 4,
      tags: ["classic", "romance"],
    },
    {
      title: "Emma",
      owner: reader2._id,
      author: austen._id,
      year: 1815,
      genre: "fiction",
    },
    {
      title: "A Brief History of Time",
      owner: reader2._id,
      author: hawking._id,
      year: 1988,
      genre: "science",
      tags: ["physics"],
    },
    {
      title: "The Universe in a Nutshell",
      owner: reader2._id,
      author: hawking._id,
      year: 2001,
      genre: "science",
    },
    {
      title: "Cosmos",
      owner: reader2._id,
      author: sagan._id,
      year: 1980,
      genre: "science",
      read: true,
      rating: 4,
      tags: ["space"],
    },
    {
      title: "Pale Blue Dot",
      owner: reader2._id,
      author: sagan._id,
      year: 1994,
      genre: "science",
    },
  ]);

  console.log(`Seeded ${accountsWithHashes.length} users, 4 authors, and ${books.length} books.`);
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
