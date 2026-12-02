import { Response } from 'express';
import { messageTypeFromMime } from '../config/upload';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const uploadAttachment = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const file = req.file;
  if (!file) {
    throw new AppError('No file uploaded.', 400);
  }

  const messageType = messageTypeFromMime(file.mimetype);
  const url = `/api/uploads/${file.filename}`;

  res.status(201).json({
    success: true,
    data: {
      url,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      messageType,
    },
  });
});

export const uploadProfileAvatar = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const file = req.file;
  if (!file) {
    throw new AppError('No image uploaded.', 400);
  }

  if (!file.mimetype.startsWith('image/')) {
    throw new AppError('Profile photo must be an image.', 400);
  }

  const url = `/api/uploads/${file.filename}`;

  res.status(201).json({
    success: true,
    data: {
      url,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    },
  });
});