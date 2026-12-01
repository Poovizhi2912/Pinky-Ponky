import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { initSocketServer } from './sockets';

const startServer = async (): Promise<void> => {
  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);

  const allowedOrigins = env.clientUrl.split(',').map((origin) => origin.trim());
  if (env.nodeEnv === 'development' && !allowedOrigins.includes('http://localhost:9912')) {
    allowedOrigins.push('http://localhost:9912');
  }   

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  initSocketServer(io);

  httpServer.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

void startServer();
