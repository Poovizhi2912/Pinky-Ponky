import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  nodeEnv: string;
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  clientUrl: string;
}

const getEnvVar = (key: string, fallback?: string): string => {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env: EnvConfig = {
  nodeEnv: getEnvVar('NODE_ENV', 'development').trim().toLowerCase(),
  port: Number(getEnvVar('PORT', '5000')),
  mongoUri: getEnvVar('MONGODB_URI'),
  jwtSecret: getEnvVar('JWT_SECRET'),
  jwtExpiresIn: getEnvVar('JWT_EXPIRES_IN', '7d'),
  clientUrl: getEnvVar('CLIENT_URL', 'http://localhost:5173'),
};

export const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '');
