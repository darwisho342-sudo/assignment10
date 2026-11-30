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