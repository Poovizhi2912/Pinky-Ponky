import { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const getUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const users = await userService.listUsers(req.user.id, search);
  res.status(200).json({
    success: true,
    data: { users },
  });
});

export const getUserByUsername = asyncHandler(async (req: Request, res: Response) => {
  const username = String(req.params.username || '');
  const user = await userService.getPublicUserByUsername(username);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }
  const user = await userService.updateProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    data: { user },
  });
});
