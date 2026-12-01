import { NextFunction, Response } from 'express';
import { UserModel } from '../models/User.model';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';

export const protect = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication required. Please provide a valid token.', 401));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError('Authentication token is missing.', 401));
    return;
  }

  try {
    const decoded = verifyToken(token);
    const userExists = await UserModel.exists({ _id: decoded.userId });

    if (!userExists) {
      next(new AppError('User belonging to this token no longer exists.', 401));
      return;
    }

    req.user = { id: decoded.userId };
    next();
  } catch {
    next(new AppError('Invalid or expired authentication token.', 401));
  }
};
