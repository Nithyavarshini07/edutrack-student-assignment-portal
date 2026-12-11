import dns from 'node:dns';
import { loadEnvironment, validateEnvironment } from './config/env.js';

dns.setServers(['8.8.8.8', '8.8.4.4']);

const { default: mongoose } = await import('mongoose');

loadEnvironment();
const configuration = validateEnvironment();
process.env.MONGODB_DB = configuration.databaseName;
process.env.JWT_EXPIRES_IN = configuration.jwtExpiresIn;
const { default: app } = await import('./app.js');
const { connectDatabase } = await import('./config/db.js');
let server;

async function startServer() {
  await connectDatabase();
  server = app.listen(configuration.port, () => {
    console.log(`EduTrack backend listening on http://localhost:${configuration.port}`);
  });
}

async function shutdown() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer().catch(async (error) => {
  console.error(`EduTrack backend failed to start: ${error.message}`);
  await mongoose.disconnect();
  process.exitCode = 1;
});
