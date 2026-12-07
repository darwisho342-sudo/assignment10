import mongoose from "mongoose";
import { applyJsonTransform } from "./transform.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
      unique: true
    },
    born: {
      type: Number,
      min: 1000,
      validate: {
        validator: v => v == null || (Number.isInteger(v) && v <= new Date().getFullYear()),
        message: "Birth year must be an integer and cannot be in the future"
      }
    }
  },
  { timestamps: true }
);

applyJsonTransform(authorSchema);

export default mongoose.model("Author", authorSchema);
