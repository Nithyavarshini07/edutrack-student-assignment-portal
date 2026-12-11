import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const environmentFile = resolve(backendDirectory, '.env');

export function loadEnvironment() {
  const result = dotenv.config({ path: environmentFile });
  if (result.error && result.error.code !== 'ENOENT') {
    throw new Error('Unable to load backend/.env. Check that the file is readable.');
  }
}

export function validateEnvironment(environment = process.env) {
  const missing = ['JWT_SECRET', 'MONGODB_URI']
    .filter((name) => !environment[name]?.trim());
  if (missing.length) {
    throw new Error(
      `Missing environment variable(s): ${missing.join(', ')}. Configure them in backend/.env; .env.example is only a template.`,
    );
  }

  if (environment.JWT_SECRET.length < 32 || environment.JWT_SECRET.startsWith('replace_with_')) {
    throw new Error('JWT_SECRET must be a private value of at least 32 characters in backend/.env.');
  }

  if (!/^mongodb(\+srv)?:\/\//.test(environment.MONGODB_URI)) {
    throw new Error('MONGODB_URI must be a MongoDB connection string in backend/.env.');
  }

  const databaseName = environment.MONGODB_DB === undefined
    ? 'edutrack'
    : environment.MONGODB_DB.trim();
  if (!databaseName) {
    throw new Error('MONGODB_DB must contain a database name in backend/.env.');
  }

  const port = environment.PORT === undefined || !environment.PORT.trim()
    ? 5000
    : Number(environment.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a whole number between 1 and 65535 in backend/.env.');
  }

  const jwtExpiresIn = environment.JWT_EXPIRES_IN === undefined || !environment.JWT_EXPIRES_IN.trim()
    ? '1d'
    : environment.JWT_EXPIRES_IN.trim();

  return { databaseName, jwtExpiresIn, port };
}
