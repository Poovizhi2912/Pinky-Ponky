import { ConversationModel } from '../models/Conversation.model';
import { MessageHideModel } from '../models/MessageHide.model';
import { IMessage, MessageModel, MessageType } from '../models/Message.model';
import { assertConversationMember } from './conversation.service';
import { AppError } from '../utils/AppError';

const DELETE_FOR_EVERYONE_MAX_MS = 24 * 60 * 60 * 1000;

export interface PaginatedMessagesResult {
  messages: IMessage[];
  page: number;
  limit: number;
  hasMore: boolean;
}

export const getConversationMessages = async (
  conversationId: string,
  userId: string,
  page = 1,
  limit = 30,
): Promise<PaginatedMessagesResult> => {
  await assertConversationMember(conversationId, userId);

  const hiddenIds = await MessageHideModel.find({ userId }).distinct('messageId');

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const docs = await MessageModel.find({
    conversationId,
    ...(hiddenIds.length > 0 ? { _id: { $nin: hiddenIds } } : {}),
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit + 1);

  const hasMore = docs.length > safeLimit;
  const sliced = hasMore ? docs.slice(0, safeLimit) : docs;

  return {
    messages: sliced.reverse(),
    page: safePage,
    limit: safeLimit,
    hasMore,
  };
};

export interface MessageReplyInput {
  messageId: string;
  senderId: string;
  snippet: string;
  messageType?: MessageType;
}

export interface CreateMessageInput {
  conversationId: string;
  senderId: string;
  content: string;
  messageType?: MessageType;
  fileName?: string;
  mimeType?: string;
  clientTempId?: string;
  replyTo?: MessageReplyInput;
}

export const createMessage = async (input: CreateMessageInput): Promise<IMessage> => {
  await assertConversationMember(input.conversationId, input.senderId);

  if (input.clientTempId) {
    const existing = await MessageModel.findOne({
      conversationId: input.conversationId,
      senderId: input.senderId,
      clientTempId: input.clientTempId,
    });
    if (existing) {
      return existing;
    }
  }

  let replyToPayload: IMessage['replyTo'] | undefined;
  if (input.replyTo?.messageId && input.replyTo.snippet?.trim()) {
    const parent = await MessageModel.findById(input.replyTo.messageId);
    if (!parent || parent.conversationId.toString() !== input.conversationId) {
      throw new AppError('Reply target message not found in this conversation.', 400);
    }
    replyToPayload = {
      messageId: parent._id,
      senderId: parent.senderId,
      snippet: input.replyTo.snippet.trim().slice(0, 500),
      messageType: input.replyTo.messageType ?? parent.messageType,
    };
  }

  const message = await MessageModel.create({
    conversationId: input.conversationId,
    senderId: input.senderId,
    content: input.content.trim(),
    messageType: input.messageType ?? 'text',
    fileName: input.fileName,
    mimeType: input.mimeType,
    clientTempId: input.clientTempId,
    replyTo: replyToPayload,
    deletedForEveryone: false,
    deliveredTo: [input.senderId],
    readBy: [input.senderId],
  });

  await ConversationModel.findByIdAndUpdate(input.conversationId, {
    lastMessage: message._id,
    updatedAt: new Date(),
  });

  return message;
};

export const markConversationAsRead = async (
  conversationId: string,
  userId: string,
): Promise<string[]> => {
  await assertConversationMember(conversationId, userId);

  const unread = await MessageModel.find({
    conversationId,
    senderId: { $ne: userId },
    readBy: { $ne: userId },
  }).select('_id');

  if (unread.length === 0) {
    return [];
  }

  const ids = unread.map((m) => m._id);
  await MessageModel.updateMany(
    { _id: { $in: ids } },
    {
      $addToSet: {
        readBy: userId,
        deliveredTo: userId,
      },
    },
  );

  return ids.map((id) => id.toString());
};

export const markMessageAsDelivered = async (
  messageId: string,
  userId: string,
): Promise<IMessage | null> => {
  return MessageModel.findByIdAndUpdate(
    messageId,
    { $addToSet: { deliveredTo: userId } },
    { new: true },
  );
};

export type DeleteMessageScope = 'me' | 'everyone';

export const deleteMessage = async (
  messageId: string,
  userId: string,
  scope: DeleteMessageScope,
): Promise<{ message: IMessage | null; hiddenOnly: boolean; conversationId: string }> => {
  const message = await MessageModel.findById(messageId);
  if (!message) {
    throw new AppError('Message not found.', 404);
  }

  await assertConversationMember(message.conversationId.toString(), userId);

  if (scope === 'me') {
    await MessageHideModel.findOneAndUpdate(
      { userId, messageId },
      { userId, messageId },
      { upsert: true, new: true },
    );
    return {
      message: null,
      hiddenOnly: true,
      conversationId: message.conversationId.toString(),
    };
  }

  if (message.senderId.toString() !== userId) {
    throw new AppError('Only the sender can delete this message for everyone.', 403);
  }

  const ageMs = Date.now() - message.createdAt.getTime();
  if (ageMs > DELETE_FOR_EVERYONE_MAX_MS) {
    throw new AppError('This message can no longer be deleted for everyone.', 400);
  }

  const updated = await MessageModel.findByIdAndUpdate(
    messageId,
    {
      deletedForEveryone: true,
      content: '',
      messageType: 'text',
      $unset: { replyTo: 1 },
    },
    { new: true, runValidators: false },
  );

  if (!updated) {
    throw new AppError('Message not found.', 404);
  }

  return {
    message: updated,
    hiddenOnly: false,
    conversationId: updated.conversationId.toString(),
  };
};