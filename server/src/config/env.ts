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
  nodeEnv: getEnvVar('NODE_ENV', 'development'),
  port: Number(getEnvVar('PORT', '5000')),
  mongoUri: getEnvVar('MONGODB_URI'),
  jwtSecret: getEnvVar('JWT_SECRET'),
  jwtExpiresIn: getEnvVar('JWT_EXPIRES_IN', '7d'),
  clientUrl: getEnvVar('CLIENT_URL', 'http://localhost:5173'),
};

export const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '');

export const getAllowedOrigins = (): string[] => {
  const origins = env.clientUrl
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (env.nodeEnv === 'development') {
    for (const devOrigin of ['http://localhost:5173', 'http://localhost:5000', 'http://localhost:9912']) {
      if (!origins.includes(devOrigin)) {
        origins.push(devOrigin);
      }
    }
  }

  return origins;
};

/** Origins from CLIENT_URL plus localhost hosts in development (no wildcards). */
export const isOriginAllowed = (origin: string | undefined): boolean => {
  if (!origin) {
    // Same-origin or non-browser clients (health checks, curl).
    return true;
  }
  return getAllowedOrigins().includes(normalizeOrigin(origin));
};
