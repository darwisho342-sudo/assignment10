import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User, { emailPattern } from '../models/User.js';
import { sendUnauthorized } from '../middleware/auth.js';
import { fitsBcrypt, hashPassword, passwordLengthMessage, validPassword } from '../passwords.js';

export function addAuthRoutes(app, dummyHash, expiresIn) {
  app.post('/api/auth/register', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    if (!validPassword(password)) {
      return res.status(400).json({ error: passwordLengthMessage });
    }
    try {
      const user = await User.create({ email, passwordHash: await hashPassword(password) });
      res.status(201).json(user);
    } catch (error) {
      if (error.code !== 11000) throw error;
      res.status(409).json({ error: 'An account with this email already exists' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password must be strings' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    const fits = fitsBcrypt(password);
    const matches = await bcrypt.compare(fits ? password : '', (fits && user?.passwordHash) || dummyHash);
    if (!user || !fits || !matches) return sendUnauthorized(res);

    const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      subject: user.id,
      expiresIn
    });
    res.json({ token, user });
  });
}
