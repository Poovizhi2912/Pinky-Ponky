import mongoose from 'mongoose';
import { env } from './env';

const sanitizeMongoError = (message: string): string => {
  return message.replace(/:\/\/[^@]+@/g, '://***:***@');
};

/**
 * Establishes a connection to MongoDB using Mongoose.
 */
export const connectDatabase = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : 'Unknown database error';
    console.error(`MongoDB connection failed: ${sanitizeMongoError(rawMessage)}`);
    process.exit(1);
  }
};
