import { requireBody } from '../utils/requireBody.js';
import express from 'express';
import mongoose from 'mongoose';
import Author from '../models/Author.js';
import Book from '../models/Book.js';
import { handleDbError } from '../utils/handleDbError.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }
    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.post('/', requireBody, async (req, res, next) => {
  try {
    const { id, _id, ...body } = req.body;
    const author = new Author(body);
    await author.save();
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.patch('/:id', requireBody, async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found' });
    }

    const { id, _id, ...body } = req.body;
    if (Object.hasOwn(body, 'name')) author.name = body.name;
    if (Object.hasOwn(body, 'born')) author.born = body.born;

    await author.save();
    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID' });
    }

    const hasBooks = await Book.exists({ author: req.params.id });
    if (hasBooks) {
      return res.status(409).json({
        error: 'Cannot delete author who still has books'
      });
    }

    const deleted = await Author.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Author not found' });
    }

    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
});

export default router;