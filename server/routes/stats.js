import express from 'express';
import Book from '../models/Book.js';
import { handleDbError } from '../utils/handleDbError.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [summaryResult, genreResult] = await Promise.all([
      Book.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ['$read', 1, 0] } },
            averageRating: { $avg: '$rating' }
          }
        }
      ]),
      Book.aggregate([
        {
          $group: {
            _id: '$genre',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const summary = summaryResult[0] || { total: 0, read: 0, averageRating: null };
    const byGenre = {};
    for (const entry of genreResult) {
      byGenre[entry._id] = entry.count;
    }

    res.json({
      total: summary.total,
      read: summary.read,
      unread: summary.total - summary.read,
      averageRating:
        summary.averageRating !== null ? Number(summary.averageRating.toFixed(2)) : null,
      byGenre
    });
  } catch (err) {
    handleDbError(err, res, next);
  }
});

export default router;