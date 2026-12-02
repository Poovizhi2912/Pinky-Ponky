/** Local fallback when Vite env vars are unset (development only — see `.env.example`). */
const DEV_API_URL = 'http://localhost:5000/api';
const DEV_SOCKET_URL = 'http://localhost:5000';

const resolveUrl = (value: string | undefined, devFallback: string, envName: string): string => {
  const trimmed = value?.trim();
  if (trimmed) {
    return trimmed;
  }
  if (import.meta.env.DEV) {
    return devFallback;
  }
  throw new Error(
    `${envName} is not set. In Vercel: Project → Settings → Environment Variables, set ${envName} for Production, then redeploy.`,
  );
};

export const API_URL = resolveUrl(import.meta.env.VITE_API_URL, DEV_API_URL, 'VITE_API_URL');
export const SOCKET_URL = resolveUrl(
  import.meta.env.VITE_SOCKET_URL,
  DEV_SOCKET_URL,
  'VITE_SOCKET_URL',
);