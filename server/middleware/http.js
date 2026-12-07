import mongoose from 'mongoose';

export function logRequest(req, res, next) {
  const start = Date.now();
  const path = req.path;
  res.on('finish', () => {
    console.log('%s %s %d %dms', req.method, path, res.statusCode, Date.now() - start);
  });
  next();
}

export function validateId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ error: 'Invalid ID' });
  }
  next();
}

export function requireObjectBody(req, res, next) {
  if (!req.body || Array.isArray(req.body) || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Expected a JSON object' });
  }
  next();
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }
  if (error.status === 413) return res.status(413).json({ error: 'Request body is too large' });
  if (error.status === 415) return res.status(415).json({ error: 'Unsupported request body encoding' });
  if (error.status === 400) return res.status(400).json({ error: 'Invalid request' });
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((field) => field.message);
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A record with these values already exists' });
  }
  if (error.name === 'DocumentNotFoundError') {
    return res.status(404).json({ error: 'Book not found' });
  }
  if (error.name === 'VersionError') {
    return res.status(409).json({ error: 'The book changed during this request. Reload and try again.' });
  }

  console.error('Request failed (%s)', error.name);
  res.status(500).json({ error: 'Something went wrong' });
}
