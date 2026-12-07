import express from 'express';
import cors from 'cors';
import { connectDatabase } from './database.js';
import { makeDummyHash } from './passwords.js';
import { requireAuth } from './middleware/auth.js';
import { handleError, logRequest } from './middleware/http.js';
import { addAuthRoutes } from './routes/auth.js';
import { addBookRoutes } from './routes/books.js';
import { addAuthorRoutes } from './routes/authors.js';
import { addStatsRoute } from './routes/stats.js';

const port = Number(process.env.PORT || 3000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const duration = process.env.JWT_EXPIRES_IN || '1h';

async function start() {
  if ((process.env.JWT_SECRET?.length ?? 0) < 32) {
    console.error('JWT_SECRET must contain at least 32 characters.');
    process.exit(1);
  }
  if (!/^[1-9]\d*[smhd]?$/.test(duration)) {
    console.error('JWT_EXPIRES_IN must be positive seconds or a duration such as 1h.');
    process.exit(1);
  }

  const expiresIn = /^\d+$/.test(duration) ? Number(duration) : duration;
  const dummyHash = await makeDummyHash();
  await connectDatabase();

  const app = express();
  app.use(logRequest);
  app.use(cors({ origin: clientOrigin, exposedHeaders: ['X-Total-Count', 'Location'] }));
  app.use(express.json());

  addAuthRoutes(app, dummyHash, expiresIn);
  app.use(['/api/books', '/api/authors', '/api/stats', '/api/me'], requireAuth);

  app.get('/api/me', (req, res) => res.json(req.user));
  addBookRoutes(app);
  addAuthorRoutes(app);
  addStatsRoute(app);

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(handleError);
  app.listen(port, () => console.log('Server listening on http://localhost:%d', port));
}

start().catch((error) => {
  console.error('Server startup failed (%s). Check the MongoDB connection and environment.', error.name);
  process.exit(1);
});
