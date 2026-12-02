import { Response } from 'express';
import * as messageService from '../services/message.service';
import { getSocketServer } from '../sockets/io.registry';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const getMessages = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const conversationId = String(req.params.conversationId || '');
  const page = Number(req.query.page ?? 1) || 1;
  const limit = Number(req.query.limit ?? 30) || 30;

  const result = await messageService.getConversationMessages(
    conversationId,
    req.user.id,
    page,
    limit,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const sendMessage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const message = await messageService.createMessage({
    conversationId: req.body.conversationId,
    senderId: req.user.id,
    content: req.body.content,
    messageType: req.body.messageType,
    fileName: req.body.fileName,
    mimeType: req.body.mimeType,
    clientTempId: req.body.clientTempId,
    replyTo: req.body.replyTo,
  });

  res.status(201).json({
    success: true,
    data: { message },
  });
});

export const markRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const conversationId = String(req.params.conversationId || '');
  const updatedMessageIds = await messageService.markConversationAsRead(
    conversationId,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    data: { updatedMessageIds },
  });
});

export const deleteMessage = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);

  const messageId = String(req.params.messageId || '');
  const scope = req.body.scope as messageService.DeleteMessageScope;

  const result = await messageService.deleteMessage(messageId, req.user.id, scope);

  const io = getSocketServer();
  if (io) {
    io.to(`user:${req.user.id}`).emit('message_deleted', {
      conversationId: result.conversationId,
      messageId,
      scope,
      message: result.message?.toJSON() ?? null,
      userId: req.user.id,
    });
    if (scope === 'everyone' && result.message) {
      io.to(`conversation:${result.conversationId}`).emit('message_deleted', {
        conversationId: result.conversationId,
        messageId,
        scope: 'everyone',
        message: result.message.toJSON(),
        userId: req.user.id,
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      messageId,
      scope,
      message: result.message,
      hiddenOnly: result.hiddenOnly,
      conversationId: result.conversationId,
    },
  });
});