import mongoose from "mongoose";
import toJSON from "./toJSON.js";

export const genres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 100,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    year: {
      type: Number,
      required: true,
      min: 1000,
      max: new Date().getFullYear(),
      validate: {
        validator: Number.isInteger,
        message: "Publication year must be an integer",
      },
    },
    genre: {
      type: String,
      enum: genres,
      default: "other",
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
      required: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
      validate: {
        validator(value) {
          return value === null || (Number.isInteger(value) && this.read === true);
        },
        message: "A rating must be an integer from 1 to 5 and requires a read book",
      },
    },
    tags: {
      type: [{
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        minLength: 1,
        maxLength: 20,
      }],
      default: [],
      required: true,
      castNonArrays: false,
      validate: {
        validator: (tags) => Array.isArray(tags) && tags.length <= 5,
        message: "A book can have at most five tags",
      },
    },
  },
  { timestamps: true, strict: true, toJSON: { transform: toJSON } }
);

bookSchema.pre("validate", function () {
  if (this.isModified("read")) {
    this.markModified("rating");
  }
});

bookSchema.index(
  { title: 1, author: 1, owner: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

export default mongoose.model("Book", bookSchema);
