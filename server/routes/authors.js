import Author from '../models/Author.js';
import Book from '../models/Book.js';
import { withAuthorReferenceWrite } from '../author-references.js';
import { requireRole } from '../middleware/auth.js';
import { requireObjectBody, validateId } from '../middleware/http.js';

export function addAuthorRoutes(app) {
  const adminOnly = requireRole('admin');

  app.get('/api/authors', async (req, res) => {
    res.json(await Author.find().sort({ name: 1 }));
  });

  app.get('/api/authors/:id', validateId, async (req, res) => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: 'Author not found' });
    res.json(author);
  });

  app.post('/api/authors', requireObjectBody, async (req, res) => {
    const { name, born } = req.body;
    const author = await Author.create({ name, born });
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  });

  app.patch('/api/authors/:id', validateId, adminOnly, requireObjectBody, async (req, res) => {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: 'Author not found' });
    if (Object.hasOwn(req.body, 'name')) author.name = req.body.name;
    if (Object.hasOwn(req.body, 'born')) author.born = req.body.born;
    await author.save();
    res.json(author);
  });

  app.delete('/api/authors/:id', validateId, adminOnly, withAuthorReferenceWrite(async (req, res) => {
    // A shared author may be referenced by books owned by anyone.
    if (await Book.exists({ author: req.params.id })) {
      return res.status(409).json({ error: 'Cannot delete author who still has books' });
    }
    const author = await Author.findByIdAndDelete(req.params.id);
    if (!author) return res.status(404).json({ error: 'Author not found' });
    res.status(204).end();
  }));
}
