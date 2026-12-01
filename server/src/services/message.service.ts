import { ConversationModel } from '../models/Conversation.model';
import { IMessage, MessageModel, MessageType } from '../models/Message.model';
import { assertConversationMember } from './conversation.service';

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

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const skip = (safePage - 1) * safeLimit;

  const docs = await MessageModel.find({ conversationId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit + 1);

  const hasMore = docs.length > safeLimit;
  const sliced = hasMore ? docs.slice(0, safeLimit) : docs;

  // Return chronological order for display
  return {
    messages: sliced.reverse(),
    page: safePage,
    limit: safeLimit,
    hasMore,
  };
};

export interface CreateMessageInput {
  conversationId: string;
  senderId: string;
  content: string;
  messageType?: MessageType;
  clientTempId?: string;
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

  const message = await MessageModel.create({
    conversationId: input.conversationId,
    senderId: input.senderId,
    content: input.content.trim(),
    messageType: input.messageType ?? 'text',
    clientTempId: input.clientTempId,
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
