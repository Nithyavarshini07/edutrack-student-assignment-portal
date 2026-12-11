import mongoose from 'mongoose';
import HttpError from './HttpError.js';

export function readText(body, key, { required = true, min = 1, max = 500 } = {}) {
  const raw = body?.[key];
  if (raw === undefined || raw === null) {
    if (!required) return '';
    throw new HttpError(400, `${key} is required.`);
  }
  if (typeof raw !== 'string') throw new HttpError(400, `${key} must be a string.`);
  const value = raw.trim();
  if (required && value.length < min) throw new HttpError(400, `${key} must be at least ${min} characters.`);
  if (value.length > max) throw new HttpError(400, `${key} must be no more than ${max} characters.`);
  return value;
}

export function readNumber(body, key, { min, max } = {}) {
  const value = body?.[key];
  if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && !value.trim())) {
    throw new HttpError(400, `${key} is required.`);
  }
  const number = Number(value);
  if (!Number.isFinite(number) || (min !== undefined && number < min) || (max !== undefined && number > max)) {
    throw new HttpError(400, `${key} is outside the allowed range.`);
  }
  return number;
}

export function readDate(body, key) {
  const value = body?.[key];
  const date = typeof value === 'string' || value instanceof Date ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) throw new HttpError(400, `${key} must be a valid date.`);
  return date;
}

export function readObjectId(value, label = 'id') {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, `${label} is invalid.`);
  return value;
}
