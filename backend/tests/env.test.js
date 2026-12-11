import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEnvironment } from '../config/env.js';

test('reports missing environment variable names without values', () => {
  assert.throws(
    () => validateEnvironment({}),
    /JWT_SECRET, MONGODB_URI/,
  );
});

test('rejects a short JWT secret without including its value in the error', () => {
  assert.throws(
    () => validateEnvironment({ JWT_SECRET: 'too-short', MONGODB_URI: 'mongodb://localhost/test' }),
    (error) => error.message.includes('JWT_SECRET') && !error.message.includes('too-short'),
  );
});

test('validates configuration and supplies documented defaults', () => {
  const configuration = validateEnvironment({
    JWT_SECRET: 'a-private-test-secret-with-at-least-32-characters',
    MONGODB_URI: 'mongodb://localhost/test',
  });

  assert.deepEqual(configuration, {
    databaseName: 'edutrack',
    jwtExpiresIn: '1d',
    port: 5000,
  });
});
