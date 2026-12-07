import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';
import User from './models/User.js';
import { connectDatabase } from './database.js';
import { hashPassword, passwordLengthMessage, validPassword } from './passwords.js';

async function seed() {
  const password = process.env.SEED_PASSWORD;
  if (!validPassword(password)) {
    console.error('SEED_PASSWORD: %s', passwordLengthMessage);
    process.exitCode = 1;
    return;
  }

  try {
    await connectDatabase();
    const hashes = await Promise.all([
      hashPassword(password), hashPassword(password), hashPassword(password)
    ]);

    await Book.deleteMany({});
    await Author.deleteMany({});
    await User.deleteMany({});

    const [firstReader, secondReader] = await User.insertMany([
      { email: 'reader1@example.test', passwordHash: hashes[0] },
      { email: 'reader2@example.test', passwordHash: hashes[1] },
      { email: 'admin@example.test', passwordHash: hashes[2], role: 'admin' }
    ]);

    const authors = await Author.insertMany([
      { name: 'Ursula K. Le Guin', born: 1929 },
      { name: 'Carl Sagan', born: 1934 },
      { name: 'Yuval Noah Harari', born: 1976 },
      { name: 'Frank Herbert', born: 1920 },
      { name: 'Octavia E. Butler', born: 1947 }
    ]);

    const [leGuin, sagan, harari, herbert, butler] = authors;

    const books = [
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
    ];
    await Book.insertMany(books.map((book, index) => ({
      ...book,
      owner: (index < 5 ? firstReader : secondReader)._id
    })));

    console.log('Seeded two readers, one admin, five authors and eight books.');
  } catch (err) {
    console.error('Seed failed (%s).', err.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
