import { requireBody } from '../utils/requireBody.js';
import express from 'express';
import mongoose from 'mongoose';
import Book, { GENRES } from '../models/Book.js';
import Author from '../models/Author.js';
import { handleDbError } from '../utils/handleDbError.js';

const router = express.Router();

async function verifyAuthorExists(authorId) {
  if (!mongoose.isObjectIdOrHexString(authorId)) {
    return false;
  }
  const exists = await Author.exists({ _id: authorId });
  return Boolean(exists);
}

router.get('/', async (req, res, next) => {
  try {
    const {
      genre,
      read,
      author,
      tag,
      q,
      sort = 'createdAt',
      order = 'asc',
      limit = '10',
      page = '1'
    } = req.query;

    for (const val of [genre, read, author, tag, q, sort, order, limit, page]) {
      if (Array.isArray(val)) {
        return res.status(400).json({ error: 'Duplicate query parameters are not allowed' });
      }
    }

    const filter = {};

    if (genre !== undefined) {
      if (!GENRES.includes(genre)) {
        return res.status(400).json({ error: 'Invalid genre' });
      }
      filter.genre = genre;
    }

    if (read !== undefined) {
      if (read !== 'true' && read !== 'false') {
        return res.status(400).json({ error: 'Invalid read parameter' });
      }
      filter.read = read === 'true';
    }

    if (author !== undefined) {
      if (!mongoose.isObjectIdOrHexString(author)) {
        return res.status(400).json({ error: 'Invalid author ID' });
      }
      filter.author = author;
    }

    if (tag !== undefined) {
      if (typeof tag !== 'string' || !tag.trim()) {
        return res.status(400).json({ error: 'Invalid tag parameter' });
      }
      filter.tags = tag.trim().toLowerCase();
    }

    if (q !== undefined) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = { $regex: escaped, $options: 'i' };
    }

    const validSorts = ['title', 'year', 'rating', 'createdAt'];
    if (!validSorts.includes(sort)) {
      return res.status(400).json({ error: 'Invalid sort field' });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({ error: 'Invalid order parameter' });
    }

    const limitNum = Number(limit);
    const pageNum = Number(page);
    if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 50) {
      return res.status(400).json({ error: 'Limit must be an integer between 1 and 50' });
    }
    if (!Number.isInteger(pageNum) || pageNum < 1) {
      return res.status(400).json({ error: 'Page must be an integer >= 1' });
    }

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .sort({ [sort]: order === 'desc' ? -1 : 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate('author', 'name'),
      Book.countDocuments(filter)
    ]);

    res.set('X-Total-Count', String(totalCount));
    res.json(books);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    const book = await Book.findById(req.params.id).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.post('/', requireBody, async (req, res, next) => {
  try {
    const { id, _id, ...body } = req.body;

    if (body.author !== undefined && !(await verifyAuthorExists(body.author))) {
      return res.status(400).json({ error: 'Author does not exist' });
    }

    const book = new Book(body);
    await book.save();
    await book.populate('author', 'name');

    res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.put('/:id', requireBody, async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, _id, ...body } = req.body;

    if (body.author !== undefined && !(await verifyAuthorExists(body.author))) {
      return res.status(400).json({ error: 'Author does not exist' });
    }

    book.title = body.title;
    book.author = body.author;
    book.year = body.year;
    book.genre = body.genre ?? 'other';
    book.read = body.read ?? false;
    book.rating = body.rating ?? null;
    book.tags = body.tags ?? [];

    await book.save();
    await book.populate('author', 'name');
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.patch('/:id', requireBody, async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    const { id, _id, ...body } = req.body;

    if (body.author !== undefined && !(await verifyAuthorExists(body.author))) {
      return res.status(400).json({ error: 'Author does not exist' });
    }

    const allowedFields = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];
    for (const field of allowedFields) {
      if (Object.hasOwn(body, field)) {
        book[field] = body[field];
      }
    }

    await book.save();
    await book.populate('author', 'name');
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    const deleted = await Book.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
});

export default router;