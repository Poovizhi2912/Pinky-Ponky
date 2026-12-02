import { Server as SocketIOServer, Socket } from 'socket.io';
import { UserModel } from '../models/User.model';
import { assertConversationMember } from '../services/conversation.service';
import {
  createMessage,
  deleteMessage,
  markConversationAsRead,
  markMessageAsDelivered,
} from '../services/message.service';
import { verifyToken } from '../utils/jwt';

interface SocketAck {
  success: boolean;
  message?: string;
  data?: unknown;
}

const userSockets = new Map<string, Set<string>>();

const addUserSocket = (userId: string, socketId: string): boolean => {
  const existing = userSockets.get(userId);
  if (existing) {
    existing.add(socketId);
    return false;
  }
  userSockets.set(userId, new Set([socketId]));
  return true;
};

const removeUserSocket = (userId: string, socketId: string): boolean => {
  const existing = userSockets.get(userId);
  if (!existing) return false;
  existing.delete(socketId);
  if (existing.size === 0) {
    userSockets.delete(userId);
    return true;
  }
  return false;
};

export const initSocketServer = (io: SocketIOServer): void => {
  io.use(async (socket, next) => {
    try {
      const authToken =
        typeof socket.handshake.auth?.token === 'string'
          ? socket.handshake.auth.token
          : undefined;
      const headerAuth = socket.handshake.headers.authorization;
      const bearerToken =
        typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
          ? headerAuth.slice(7).trim()
          : undefined;

      const token = authToken || bearerToken;
      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      const decoded = verifyToken(token);
      const exists = await UserModel.exists({ _id: decoded.userId });
      if (!exists) {
        next(new Error('User not found'));
        return;
      }

      socket.data.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);

    const becameOnline = addUserSocket(userId, socket.id);
    if (becameOnline) {
      const now = new Date();
      await UserModel.findByIdAndUpdate(userId, { isOnline: true, lastSeen: now });
      io.emit('user_status_changed', {
        userId,
        isOnline: true,
        lastSeen: now.toISOString(),
      });
    }

    socket.on(
      'join_conversation',
      async (conversationId: string, ack?: (res: SocketAck) => void) => {
        try {
          await assertConversationMember(conversationId, userId);
          await socket.join(`conversation:${conversationId}`);
          ack?.({ success: true });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to join conversation';
          ack?.({ success: false, message: msg });
        }
      },
    );

    socket.on('leave_conversation', async (conversationId: string) => {
      if (conversationId) {
        await socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on(
      'send_message',
      async (
        payload: {
          conversationId: string;
          content: string;
          messageType?: 'text' | 'image' | 'video' | 'file' | 'gif' | 'sticker';
          fileName?: string;
          mimeType?: string;
          clientTempId?: string;
          replyTo?: {
            messageId: string;
            senderId: string;
            snippet: string;
            messageType?: 'text' | 'image' | 'video' | 'file' | 'gif' | 'sticker';
          };
        },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          if (!payload?.conversationId || !payload?.content?.trim()) {
            ack?.({ success: false, message: 'Conversation and message content are required' });
            return;
          }

          const conversation = await assertConversationMember(payload.conversationId, userId);
          const message = await createMessage({
            conversationId: payload.conversationId,
            senderId: userId,
            content: payload.content,
            messageType: payload.messageType,
            fileName: payload.fileName,
            mimeType: payload.mimeType,
            clientTempId: payload.clientTempId,
            replyTo: payload.replyTo,
          });

          const serialized = message.toJSON();
          io.to(`conversation:${payload.conversationId}`).emit('receive_message', {
            message: serialized,
          });

          for (const participantId of conversation.participants) {
            io.to(`user:${participantId.toString()}`).emit('conversation_updated', {
              conversationId: payload.conversationId,
              lastMessage: serialized,
              senderId: userId,
            });
          }

          ack?.({ success: true, data: { message: serialized } });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to send message';
          ack?.({ success: false, message: msg });
        }
      },
    );

    socket.on('typing_start', async (payload: { conversationId: string }) => {
      try {
        if (!payload?.conversationId) return;
        await assertConversationMember(payload.conversationId, userId);
        socket.to(`conversation:${payload.conversationId}`).emit('typing_start', {
          conversationId: payload.conversationId,
          userId,
        });
      } catch {
        // Ignore unauthorized typing events
      }
    });

    socket.on('typing_stop', async (payload: { conversationId: string }) => {
      try {
        if (!payload?.conversationId) return;
        await assertConversationMember(payload.conversationId, userId);
        socket.to(`conversation:${payload.conversationId}`).emit('typing_stop', {
          conversationId: payload.conversationId,
          userId,
        });
      } catch {
        // Ignore unauthorized typing events
      }
    });

    socket.on(
      'message_delivered',
      async (payload: { conversationId: string; messageId: string }) => {
        try {
          if (!payload?.conversationId || !payload?.messageId) return;
          await assertConversationMember(payload.conversationId, userId);
          const updated = await markMessageAsDelivered(payload.messageId, userId);
          if (updated) {
            io.to(`conversation:${payload.conversationId}`).emit('message_delivered', {
              conversationId: payload.conversationId,
              messageId: payload.messageId,
              userId,
            });
          }
        } catch {
          // Ignore invalid delivery updates
        }
      },
    );

    socket.on(
      'delete_message',
      async (
        payload: { messageId: string; scope: 'me' | 'everyone' },
        ack?: (res: SocketAck) => void,
      ) => {
        try {
          if (!payload?.messageId || !payload?.scope) {
            ack?.({ success: false, message: 'messageId and scope are required' });
            return;
          }

          const result = await deleteMessage(payload.messageId, userId, payload.scope);

          if (result.hiddenOnly) {
            io.to(`user:${userId}`).emit('message_deleted', {
              conversationId: result.conversationId,
              messageId: payload.messageId,
              scope: 'me',
              message: null,
              userId,
            });
          } else if (result.message) {
            const serialized = result.message.toJSON();
            io.to(`conversation:${result.conversationId}`).emit('message_deleted', {
              conversationId: result.conversationId,
              messageId: payload.messageId,
              scope: 'everyone',
              message: serialized,
              userId,
            });
          }

          ack?.({
            success: true,
            data: {
              messageId: payload.messageId,
              scope: payload.scope,
              message: result.message ? result.message.toJSON() : null,
              conversationId: result.conversationId,
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to delete message';
          ack?.({ success: false, message: msg });
        }
      },
    );

    socket.on('message_read', async (payload: { conversationId: string }) => {
      try {
        if (!payload?.conversationId) return;
        const messageIds = await markConversationAsRead(payload.conversationId, userId);
        if (messageIds.length > 0) {
          io.to(`conversation:${payload.conversationId}`).emit('messages_read', {
            conversationId: payload.conversationId,
            readerId: userId,
            messageIds,
          });
        }
      } catch {
        // Ignore invalid read receipts
      }
    });

    socket.on('disconnect', async () => {
      const wentOffline = removeUserSocket(userId, socket.id);
      if (wentOffline) {
        const now = new Date();
        await UserModel.findByIdAndUpdate(userId, { isOnline: false, lastSeen: now });
        io.emit('user_status_changed', {
          userId,
          isOnline: false,
          lastSeen: now.toISOString(),
        });
      }
    });
  });
};
