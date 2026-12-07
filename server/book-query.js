import mongoose from 'mongoose';
import { GENRES } from './models/Book.js';

export function parseBookQuery(query, owner) {
  const { q, genre, read, author, tag, sort = 'createdAt', order = 'asc', limit = '10', page = '1' } = query;

  if ([q, genre, read, author, tag, sort, order, limit, page].some((value) => Array.isArray(value))) {
    return { error: 'Duplicate query parameters are not allowed' };
  }
  if (genre !== undefined && !GENRES.includes(genre)) return { error: 'Invalid genre' };
  if (read !== undefined && !['true', 'false'].includes(read)) return { error: 'Invalid read parameter' };
  if (author !== undefined && !mongoose.isObjectIdOrHexString(author)) return { error: 'Invalid author ID' };
  if (tag !== undefined && !tag.trim()) return { error: 'Invalid tag parameter' };
  if (!['title', 'year', 'rating', 'createdAt'].includes(sort)) return { error: 'Invalid sort field' };
  if (!['asc', 'desc'].includes(order)) return { error: 'Invalid order parameter' };

  const size = Number(limit);
  const offset = (Number(page) - 1) * size;
  if (!Number.isInteger(size) || size < 1 || size > 50) {
    return { error: 'Limit must be an integer between 1 and 50' };
  }
  if (!Number.isInteger(Number(page)) || !Number.isSafeInteger(offset) || offset < 0) {
    return { error: 'Page must be an integer >= 1' };
  }

  const filter = { owner };
  if (q !== undefined) filter.title = { $regex: q.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'), $options: 'i' };
  if (genre !== undefined) filter.genre = genre;
  if (read !== undefined) filter.read = read === 'true';
  if (author !== undefined) filter.author = author;
  if (tag !== undefined) filter.tags = tag.trim().toLowerCase();

  return { filter, offset, size, sort: { [sort]: order === 'asc' ? 1 : -1, _id: 1 } };
}
