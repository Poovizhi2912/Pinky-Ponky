import { Response } from 'express';
import * as authService from '../services/auth.service';
import * as userService from '../services/user.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const register = asyncHandler(async (req, res: Response) => {
  const result = await authService.registerUser(req.body);
  const user = await userService.toClientUser(result.user);
  res.status(201).json({
    success: true,
    data: { user, token: result.token },
  });
});

export const login = asyncHandler(async (req, res: Response) => {
  const result = await authService.loginUser(req.body);
  const user = await userService.toClientUser(result.user);
  res.status(200).json({
    success: true,
    data: { user, token: result.token },
  });
});

export const logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }
  await authService.logoutUser(req.user.id);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }
  const user = await authService.getCurrentUser(req.user.id);
  const clientUser = await userService.toClientUser(user);
  res.status(200).json({
    success: true,
    data: { user: clientUser },
  });
});
