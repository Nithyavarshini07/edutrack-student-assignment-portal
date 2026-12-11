import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing. Configure it in backend/.env before starting the API.');
  }

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || 'edutrack',
    serverSelectionTimeoutMS: 8000,
  });

  console.log(`MongoDB connected to database "${mongoose.connection.name}".`);
}

export default mongoose;
