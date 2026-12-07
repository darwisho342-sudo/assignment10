import mongoose from 'mongoose';
import User, { emailPattern } from './models/User.js';
import { connectDatabase } from './database.js';
import { hashPassword, passwordLengthMessage, validPassword } from './passwords.js';

async function seedAdmin() {
  const password = process.env.ADMIN_PASSWORD;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!validPassword(password)) {
    console.error('ADMIN_PASSWORD: %s', passwordLengthMessage);
    process.exitCode = 1;
    return;
  }
  if (!email || !emailPattern.test(email)) {
    console.error('ADMIN_EMAIL must be a valid email address.');
    process.exitCode = 1;
    return;
  }

  try {
    await connectDatabase();
    await User.updateOne(
      { email },
      { $set: { role: 'admin', passwordHash: await hashPassword(password) }, $setOnInsert: { email } },
      { upsert: true, runValidators: true }
    );
    console.log('Administrator account saved.');
  } catch (error) {
    console.error('Administrator setup failed (%s).', error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
