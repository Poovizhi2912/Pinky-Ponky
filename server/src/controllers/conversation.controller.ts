import { Response } from 'express';
import * as conversationService from '../services/conversation.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const createOrGetConversation = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const conversation = await conversationService.createOrGetConversation(
      req.user.id,
      req.body.participantId,
    );
    res.status(200).json({
      success: true,
      data: { conversation },
    });
  },
);

export const contactByUsername = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const username = String(req.params.username || '');
    const conversation = await conversationService.createOrGetContactConversation(
      req.user.id,
      username,
    );
    res.status(200).json({
      success: true,
      data: { conversation },
    });
  },
);

export const getConversations = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const conversations = await conversationService.getUserConversations(req.user.id);
    res.status(200).json({
      success: true,
      data: { conversations },
    });
  },
);

export const getConversation = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) throw new AppError('Authentication required.', 401);
    const id = String(req.params.id || '');
    const conversation = await conversationService.getConversationById(id, req.user.id);
    res.status(200).json({
      success: true,
      data: { conversation },
    });
  },
);
