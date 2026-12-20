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
      max: () => new Date().getFullYear(),
      validate: {
        validator: v => v == null || Number.isInteger(v),
        message: "Birth year must be an integer"
      }
    }
  },
  { timestamps: true }
);

applyJsonTransform(authorSchema);

export default mongoose.model("Author", authorSchema);