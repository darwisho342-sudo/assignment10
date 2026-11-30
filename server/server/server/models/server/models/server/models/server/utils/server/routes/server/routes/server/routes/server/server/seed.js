import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB for seeding');

    await Promise.all([Book.deleteMany({}), Author.deleteMany({})]);
    await Promise.all([Author.init(), Book.init()]);

    const authors = await Author.insertMany([
      { name: 'Ursula K. Le Guin', born: 1929 },
      { name: 'Carl Sagan', born: 1934 },
      { name: 'Yuval Noah Harari', born: 1976 },
      { name: 'Frank Herbert', born: 1920 },
      { name: 'Octavia E. Butler', born: 1947 }
    ]);

    const [leGuin, sagan, harari, herbert, butler] = authors;

    await Book.insertMany([
      {
        title: 'The Left Hand of Darkness',
        author: leGuin._id,
        year: 1969,
        genre: 'fantasy',
        read: true,
        rating: 5,
        tags: ['classic', 'hainish', 'award-winner']
      },
      {
        title: 'A Wizard of Earthsea',
        author: leGuin._id,
        year: 1968,
        genre: 'fantasy',
        read: true,
        rating: 4,
        tags: ['magic', 'coming-of-age']
      },
      {
        title: 'Cosmos',
        author: sagan._id,
        year: 1980,
        genre: 'science',
        read: true,
        rating: 5,
        tags: ['astronomy', 'space']
      },
      {
        title: 'The Demon-Haunted World',
        author: sagan._id,
        year: 1995,
        genre: 'science',
        read: false,
        rating: null,
        tags: ['skepticism']
      },
      {
        title: 'Sapiens',
        author: harari._id,
        year: 2011,
        genre: 'history',
        read: true,
        rating: 4,
        tags: ['anthropology', 'humanity']
      },
      {
        title: 'Dune',
        author: herbert._id,
        year: 1965,
        genre: 'fantasy',
        read: false,
        rating: null,
        tags: ['epic', 'desert']
      },
      {
        title: 'Kindred',
        author: butler._id,
        year: 1979,
        genre: 'fiction',
        read: true,
        rating: 5,
        tags: ['time-travel', 'classic']
      },
      {
        title: 'Parable of the Sower',
        author: butler._id,
        year: 1993,
        genre: 'fiction',
        read: false,
        rating: null,
        tags: ['dystopia']
      }
    ]);

    console.log('Seed completed: 5 authors and 8 books inserted.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();