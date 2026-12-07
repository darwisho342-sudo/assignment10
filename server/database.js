import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';
import User from './models/User.js';

export async function connectDatabase() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist', {
    serverSelectionTimeoutMS: 5000
  });
  await Promise.all([Author.init(), Book.init(), User.init()]);

  // Replace the previous assignment's global uniqueness rule without deleting books.
  for (const index of await Book.listIndexes()) {
    const { title, author } = index.key;
    if (index.unique && title === 1 && author === 1 && Object.keys(index.key).length === 2) {
      try {
        await Book.collection.dropIndex(index.name);
      } catch (error) {
        if (error.codeName !== 'IndexNotFound') throw error;
      }
    }
  }
}
