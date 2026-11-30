import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

  const [tolkien, austen, hawking, sagan] = await Author.insertMany([
    { name: "J.R.R. Tolkien" },
    { name: "Jane Austen" },
    { name: "Stephen Hawking" },
    { name: "Carl Sagan" },
  ]);

  const books = await Book.insertMany([
    {
      title: "The Hobbit",
      author: tolkien._id,
      year: 1937,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["adventure", "classic"],
    },
    {
      title: "The Fellowship of the Ring",
      author: tolkien._id,
      year: 1954,
      genre: "fantasy",
      tags: ["adventure"],
    },
    {
      title: "Pride and Prejudice",
      author: austen._id,
      year: 1813,
      genre: "fiction",
      read: true,
      rating: 4,
      tags: ["classic", "romance"],
    },
    {
      title: "Emma",
      author: austen._id,
      year: 1815,
      genre: "fiction",
    },
    {
      title: "A Brief History of Time",
      author: hawking._id,
      year: 1988,
      genre: "science",
      tags: ["physics"],
    },
    {
      title: "The Universe in a Nutshell",
      author: hawking._id,
      year: 2001,
      genre: "science",
    },
    {
      title: "Cosmos",
      author: sagan._id,
      year: 1980,
      genre: "science",
      read: true,
      rating: 4,
      tags: ["space"],
    },
    {
      title: "Pale Blue Dot",
      author: sagan._id,
      year: 1994,
      genre: "science",
    },
  ]);

  console.log(`Seeded 4 authors and ${books.length} books.`);
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}