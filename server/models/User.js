import mongoose from 'mongoose';
import { applyJsonTransform } from './transform.js';

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const schema = new mongoose.Schema({
  email: { type: String, required: true, trim: true, lowercase: true, match: emailPattern, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

applyJsonTransform(schema);

export default mongoose.model('User', schema);
