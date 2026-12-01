import mongoose from 'mongoose';
import { env } from './env';

/**
 * Establishes a connection to MongoDB using Mongoose.
 */
export const connectDatabase = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown database error';
    console.error(`MongoDB connection failed: ${message}`);
    process.exit(1);
  }
};
