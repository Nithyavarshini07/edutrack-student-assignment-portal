import assert from 'node:assert/strict';
import test from 'node:test';
import Assignment from '../models/Assignment.js';
import Announcement from '../models/Announcement.js';
import Evaluation from '../models/Evaluation.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { hashPassword, verifyPassword } from '../security/passwords.js';
import { readNumber, readObjectId, readText } from '../middleware/validation.js';
import HttpError from '../middleware/HttpError.js';
import { validateFileContent } from '../middleware/upload.js';

test('user schema validates required identity and role data', async () => {
  const user = new User({
    name: 'Taylor Student',
    email: 'taylor@example.edu',
    passwordHash: 'already-set-by-the-hash-hook',
    role: 'Student',
    identifier: 'stu-100',
    department: 'Computer Science',
    year: '2nd Year',
  });
  await assert.doesNotReject(user.validate());
  assert.equal(User.schema.path('passwordHash').options.select, false);
  assert.equal(User.schema.path('passwordHash').options.required, true);
});

test('assignment, submission, and evaluation schemas use ObjectId references', () => {
  assert.equal(Announcement.schema.path('author').options.ref, 'User');
  assert.equal(Assignment.schema.path('faculty').options.ref, 'User');
  assert.equal(Submission.schema.path('student').options.ref, 'User');
  assert.equal(Submission.schema.path('assignment').options.ref, 'Assignment');
  assert.equal(Evaluation.schema.path('submission').options.ref, 'Submission');
  assert.equal(Evaluation.schema.path('faculty').options.ref, 'User');
});

test('submission uniqueness prevents a student from submitting twice to one assignment', () => {
  const index = Submission.schema.indexes().find(([keys, options]) => keys.assignment === 1 && keys.student === 1 && options.unique);
  assert.ok(index);
});

test('password helper hashes secrets and verifies only the matching password', async () => {
  const hash = await hashPassword('a-secure-demo-password');
  assert.notEqual(hash, 'a-secure-demo-password');
  assert.equal(await verifyPassword('a-secure-demo-password', hash), true);
  assert.equal(await verifyPassword('incorrect-password', hash), false);
});

test('request validators reject invalid values with client errors', () => {
  assert.throws(() => readText({ title: 12 }, 'title'), (error) => error instanceof HttpError && error.status === 400);
  assert.throws(() => readNumber({ marks: false }, 'marks', { min: 0 }), (error) => error instanceof HttpError && error.status === 400);
  assert.throws(() => readObjectId('not-an-object-id'), (error) => error instanceof HttpError && error.status === 400);
});

test('upload signature validation rejects files that only spoof an extension', async () => {
  const error = await new Promise((resolve) => {
    validateFileContent({ file: { originalname: 'notes.pdf', buffer: Buffer.from('not a PDF') } }, {}, resolve);
  });
  assert.ok(error instanceof HttpError);
  assert.equal(error.status, 400);
});
