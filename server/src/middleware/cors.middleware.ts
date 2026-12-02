import cors, { CorsOptions } from 'cors';
import { isOriginAllowed, normalizeOrigin } from '../config/env';

/** Browser auth uses Authorization Bearer tokens (localStorage), not cookies. */
const CORS_CREDENTIALS = false;

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      // Reflect the exact allowed origin in production (never use "*").
      callback(null, origin ? normalizeOrigin(origin) : true);
      return;
    }
    callback(new Error(`CORS blocked for origin: ${origin ?? '(none)'}`));
  },
  credentials: CORS_CREDENTIALS,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  optionsSuccessStatus: 204,
};

export const corsMiddleware = cors(corsOptions);
export const corsCredentialsEnabled = CORS_CREDENTIALS;