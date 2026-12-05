import express, { Application, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { corsMiddleware } from './middleware/cors.middleware';
import authRoutes from './routes/auth.routes';
import conversationRoutes from './routes/conversation.routes';
import messageRoutes from './routes/message.routes';
import userRoutes from './routes/user.routes';
import uploadRoutes from './routes/upload.routes';
import groupRoutes from './routes/group.routes';
import { UPLOAD_DIR, ensureUploadDir } from './config/upload';

export const createApp = (): Application => {
  const app = express();

  app.use(corsMiddleware);
  app.options(/.*/, corsMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 200,
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => req.method === 'OPTIONS',
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  ensureUploadDir();

  app.get('/api/health', (_req: Request, res: Response) => {
    const isConnected = mongoose.connection.readyState === 1;
    res.status(isConnected ? 200 : 503).json({
      success: isConnected,
      status: isConnected ? 'ok' : 'degraded',
      service: 'pinky-ponky-server',
      environment: env.nodeEnv,
      database: isConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};