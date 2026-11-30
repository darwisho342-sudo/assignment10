import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';
// import your routes and error handlers...

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const app = express();

app.use(cors({
  origin: CLIENT_ORIGIN,
  exposedHeaders: ['X-Total-Count', 'Location'] // Crucial so React can read X-Total-Count!
}));
app.use(express.json());

// Mount /api/authors, /api/books, /api/stats here...

// 404 fallback for /api
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// 4-parameter error middleware (handles malformed JSON + 500s)
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('Connected to MongoDB');

    // Ensure unique indexes exist before accepting requests
    await Promise.all([Author.init(), Book.init()]);

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();