import cors from 'cors';
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import submissionRoutes from './routes/submissionRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import mongoose from './config/db.js';

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin ${origin} is not allowed by CORS.`));
  },
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api', (_request, response) => {
  response.status(200).json({ service: 'EduTrack API', status: 'ok' });
});

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

app.get('/api/health/database', (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'error',
    database: connected ? 'connected' : 'disconnected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/users', userRoutes);

app.use((_request, response) => {
  response.status(404).json({ error: 'Route not found.' });
});
app.use(errorHandler);

export default app;
