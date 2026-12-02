import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err.name === 'MulterError') {
    const multerErr = err as { code?: string };
    if (multerErr.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ success: false, message: 'File is too large (max 25 MB).' });
      return;
    }
    res.status(400).json({ success: false, message: err.message || 'Upload failed.' });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const clientFacingMessages = new Set([
    'File type is not allowed.',
    'Profile photo must be an image.',
  ]);
  const clientMessage = clientFacingMessages.has(err.message) ? err.message : undefined;

  const statusCode =
    err instanceof AppError ? err.statusCode : clientMessage ? 400 : 500;
  const message =
    err instanceof AppError || env.nodeEnv === 'development' || clientMessage
      ? err.message
      : 'Internal server error';

  if (statusCode >= 500) {
    console.error('Server error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};
