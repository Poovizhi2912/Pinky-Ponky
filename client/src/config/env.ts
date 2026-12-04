/** Local fallback when Vite env vars are unset (development only — see `.env.example`). */
const DEV_API_URL = 'http://localhost:9001/api';
const DEV_SOCKET_URL = 'http://localhost:9001';

const trimTrailingSlash = (url: string): string => url.replace(/\/+$/, '');

/** Ensures API base URL always ends with `/api` (axios paths are like `/auth/login`). */
export const normalizeApiBaseUrl = (url: string): string => {
  const base = trimTrailingSlash(url.trim());
  if (base.endsWith('/api')) {
    return base;
  }
  return `${base}/api`;
};

/** Socket.IO server origin must not include `/api`. */
export const normalizeSocketBaseUrl = (url: string): string => {
  return trimTrailingSlash(url.trim().replace(/\/api\/?$/i, ''));
};

const resolveUrl = (
  value: string | undefined,
  devFallback: string,
  envName: string,
  normalize: (url: string) => string,
): string => {
  const trimmed = value?.trim();
  if (trimmed) {
    return normalize(trimmed);
  }
  if (import.meta.env.DEV) {
    return normalize(devFallback);
  }
  throw new Error(
    `${envName} is not set. In Vercel: Project → Settings → Environment Variables, set ${envName} for Production, then redeploy.`,
  );
};

export const API_URL = resolveUrl(
  import.meta.env.VITE_API_URL,
  DEV_API_URL,
  'VITE_API_URL',
  normalizeApiBaseUrl,
);
export const SOCKET_URL = resolveUrl(
  import.meta.env.VITE_SOCKET_URL,
  DEV_SOCKET_URL,
  'VITE_SOCKET_URL',
  normalizeSocketBaseUrl,
);