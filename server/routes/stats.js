import Book from '../models/Book.js';

export function addStatsRoute(app) {
  app.get('/api/stats', async (req, res) => {
    const [statistics] = await Book.aggregate([
      { $match: { owner: req.user._id } },
      { $facet: {
        totals: [{
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: ['$read', 1, 0] } },
            averageRating: { $avg: '$rating' }
          }
        }],
        genres: [{ $group: { _id: '$genre', count: { $sum: 1 } } }]
      } }
    ]);
    const { total, read, averageRating } = statistics.totals[0] ?? { total: 0, read: 0, averageRating: null };
    res.json({
      total,
      read,
      unread: total - read,
      averageRating: averageRating === null ? null : Number(averageRating.toFixed(2)),
      byGenre: Object.fromEntries(statistics.genres.map(({ _id, count }) => [_id, count]))
    });
  });
}
