import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { getAllowedOrigins } from './config/cors.origins';
import { corsCredentialsEnabled, socketIoCorsOrigin } from './middleware/cors.middleware';
import { env } from './config/env';
import { initSocketServer } from './sockets';
import { setSocketServer } from './sockets/io.registry';

const startServer = async (): Promise<void> => {
  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: socketIoCorsOrigin,
      credentials: corsCredentialsEnabled,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    },
  });

  setSocketServer(io);
  initSocketServer(io);

  const allowedOrigins = getAllowedOrigins();

  httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    console.log(`CORS allowed origins: ${allowedOrigins.join(', ')}`);
    if (env.nodeEnv === 'production' && /localhost/i.test(env.clientUrl)) {
      console.warn(
        'CLIENT_URL still includes localhost — set it to your Vercel URL (e.g. https://pinky-ponky-delta.vercel.app).',
      );
    }
  });
};

void startServer();
