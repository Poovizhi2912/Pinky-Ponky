import cors, { CorsOptions } from 'cors';
import { isOriginAllowed } from '../config/cors.origins';
import { normalizeOrigin } from '../config/env';

/** Bearer tokens in Authorization header — not cookie auth. */
const CORS_CREDENTIALS = false;

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || isOriginAllowed(origin)) {
      callback(null, origin ? normalizeOrigin(origin) : true);
      return;
    }
    callback(null, false);
  },
  credentials: CORS_CREDENTIALS,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  optionsSuccessStatus: 204,
  preflightContinue: false,
};

export const corsMiddleware = cors(corsOptions);
export const corsCredentialsEnabled = CORS_CREDENTIALS;

/** Socket.IO uses the same origin rules as Express. */
export const socketIoCorsOrigin = (
  origin: string | undefined,
  callback: (err: Error | null, allow: boolean) => void,
): void => {
  if (!origin || isOriginAllowed(origin)) {
    callback(null, true);
    return;
  }
  callback(null, false);
};