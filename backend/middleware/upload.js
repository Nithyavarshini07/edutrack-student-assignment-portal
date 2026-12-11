import crypto from 'node:crypto';
import multer from 'multer';
import path from 'node:path';
import HttpError from './HttpError.js';

const allowedTypes = new Map([
  ['.pdf', 'application/pdf'],
  ['.doc', 'application/msword'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.get(extension) !== file.mimetype) {
      callback(new HttpError(400, 'Only PDF, DOC, or DOCX files are accepted.'));
      return;
    }
    callback(null, true);
  },
});

export function createStorageName(originalName) {
  return `${crypto.randomUUID()}${path.extname(originalName).toLowerCase()}`;
}

export function validateFileContent(request, _response, next) {
  const file = request.file;
  if (!file) return next();

  if (!file.size) {
    next(new HttpError(400, 'The uploaded file is empty.'));
    return;
  }
  if (file.originalname.length > 255) {
    next(new HttpError(400, 'The file name must be 255 characters or fewer.'));
    return;
  }

  const extension = path.extname(file.originalname).toLowerCase();
  const signature = file.buffer.subarray(0, 8).toString('hex');
  const valid = extension === '.pdf'
    ? file.buffer.subarray(0, 5).toString() === '%PDF-'
    : extension === '.doc'
      ? signature.startsWith('d0cf11e0a1b11ae1')
      : extension === '.docx' && signature.startsWith('504b0304');

  if (!valid) {
    next(new HttpError(400, 'The file contents do not match its PDF, DOC, or DOCX extension.'));
    return;
  }
  next();
}

export default upload;
