import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

export function sendUnauthorized(res) {
  return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Unauthorized' });
}

export async function requireAuth(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
  if (!match) return sendUnauthorized(res);

  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return sendUnauthorized(res);
    return next(error);
  }

  if (typeof claims?.sub !== 'string' || !mongoose.isObjectIdOrHexString(claims.sub)) {
    return sendUnauthorized(res);
  }

  // Express forwards a rejected database query to the error middleware.
  const user = await User.findById(claims.sub);
  if (!user) return sendUnauthorized(res);
  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    next();
  };
}
