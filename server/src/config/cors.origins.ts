import { env, normalizeOrigin } from './env';

/** Deployed Vercel frontends — always permitted in production (also set CLIENT_URL on Render). */
export const PRODUCTION_FRONTEND_ORIGINS = [
  'https://pynkx.vercel.app',
  'https://pynkx-delta.vercel.app',
] as const;

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5000',
  'http://localhost:9912',
] as const;

/** Explicit allowlist from CLIENT_URL; no wildcards. */
export const getAllowedOrigins = (): string[] => {
  const origins = env.clientUrl
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (env.nodeEnv === 'production') {
    for (const origin of PRODUCTION_FRONTEND_ORIGINS) {
      if (!origins.includes(origin)) {
        origins.push(origin);
      }
    }
  }

  if (env.nodeEnv === 'development') {
    for (const devOrigin of LOCAL_DEV_ORIGINS) {
      if (!origins.includes(devOrigin)) {
        origins.push(devOrigin);
      }
    }
  }

  return origins;
};

export const isOriginAllowed = (origin: string | undefined): boolean => {
  if (!origin) {
    return true;
  }
  return getAllowedOrigins().includes(normalizeOrigin(origin));
};