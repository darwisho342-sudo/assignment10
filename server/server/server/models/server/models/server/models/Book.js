import mongoose from 'mongoose';
import { applyJsonTransform } from './transform.js';

export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
const currentYear = () => new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title must be at least 1 character'],
      maxlength: [100, 'Title must be at most 100 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'Author is required']
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1000, 'Year must be at least 1000'],
      max: [currentYear, 'Year cannot be in the future'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer'
      }
    },
    genre: {
      type: String,
      enum: {
        values: GENRES,
        message: `Genre must be one of: ${GENRES.join(', ')}`
      },
      default: 'other'
    },
    read: {
      type: Boolean,
      default: false
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator: (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 5),
          message: 'Rating must be an integer between 1 and 5, or null'
        },
        {
          validator: function (v) {
            // Only allow a non-null rating when read is true
            if (v !== null && !this.read) return false;
            return true;
          },
          message: 'Rating is only allowed when read is true'
        }
      ]
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, 'Each tag must be at least 1 character'],
          maxlength: [20, 'Each tag must be at most 20 characters']
        }
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: 'A book can have at most 5 tags'
      }
    }
  },
  { timestamps: true }
);

// Case-insensitive uniqueness on (title + author)
bookSchema.index(
  { title: 1, author: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

applyJsonTransform(bookSchema);

export default mongoose.model('Book', bookSchema);