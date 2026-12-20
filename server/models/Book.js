import mongoose from "mongoose";
import { applyJsonTransform } from "./transform.js";

export const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other"
];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },
    year: {
      type: Number,
      required: true,
      min: 1000,
      max: () => new Date().getFullYear(),
      validate: Number.isInteger
    },
    genre: {
      type: String,
      enum: GENRES,
      default: "other"
    },
    read: {
      type: Boolean,
      default: false
    },
    rating: {
      type: Number,
      default: null,
      validate: {
        validator: function (v) {
          return v === null ||
            (this.read &&
              Number.isInteger(v) &&
              v >= 1 &&
              v <= 5);
        },
        message: "Rating requires a read book and must be between 1 and 5"
      }
    },
    tags: {
      type: [{
        type: String,
        trim: true,
        lowercase: true,
        minlength: 1,
        maxlength: 20
      }],
      default: [],
      validate: {
        validator: arr => arr.length <= 5,
        message: "Maximum 5 tags"
      }
    }
  },
  { timestamps: true }
);

bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  {
    unique: true,
    collation: {
      locale: "en",
      strength: 2
    }
  }
);

applyJsonTransform(bookSchema);

export default mongoose.model("Book", bookSchema);