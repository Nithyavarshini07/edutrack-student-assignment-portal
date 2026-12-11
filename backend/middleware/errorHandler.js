import multer from 'multer';
import mongoose from 'mongoose';

export function errorHandler(error, _request, response, _next) {
  if (error instanceof multer.MulterError) {
    response.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: error.message });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    response.status(400).json({ error: error.message });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    response.status(400).json({ error: 'Invalid identifier.' });
    return;
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    response.status(409).json({ error: field ? `A record with this ${field} already exists.` : 'A duplicate record already exists.' });
    return;
  }

  if (error.status && error.status < 500) {
    response.status(error.status).json({ error: error.message });
    return;
  }

  console.error('Backend request failed:', error.message);
  response.status(500).json({ error: 'Internal server error.' });
}
