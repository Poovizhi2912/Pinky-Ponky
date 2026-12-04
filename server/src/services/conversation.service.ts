import mongoose, { Types } from 'mongoose';
import {
  buildParticipantKey,
  ConversationModel,
  IConversation,
} from '../models/Conversation.model';
import { MessageModel } from '../models/Message.model';
import { UserModel } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { recordContactLinkVisit } from './contactLink.service';
import { getSocketServer } from '../sockets/io.registry';

const PARTICIPANT_FIELDS = 'name username profilePicture bio isOnline lastSeen';

export interface ConversationWithUnread {
  _id: Types.ObjectId;
  participants: unknown[];
  lastMessage?: unknown;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const populateConversation = async (conversationId: string | Types.ObjectId) => {
  return ConversationModel.findById(conversationId)
    .populate('participants', PARTICIPANT_FIELDS)
    .populate('lastMessage');
};

export const assertConversationMember = async (
  conversationId: string,
  userId: string,
): Promise<IConversation> => {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new AppError('Invalid conversation ID.', 400);
  }

  const conversation = await ConversationModel.findById(conversationId);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  const isMember = conversation.participants.some((id) => id.toString() === userId);
  if (!isMember) {
    throw new AppError('You do not have access to this conversation.', 403);
  }

  return conversation;
};

export const createOrGetConversation = async (
  currentUserId: string,
  participantId: string,
) => {
  if (!mongoose.Types.ObjectId.isValid(participantId)) {
    throw new AppError('Invalid participant ID.', 400);
  }

  if (currentUserId === participantId) {
    throw new AppError('Cannot create a conversation with yourself.', 400);
  }

  const targetUser = await UserModel.exists({ _id: participantId });
  if (!targetUser) {
    throw new AppError('Target user not found.', 404);
  }

  const participantKey = buildParticipantKey(currentUserId, participantId);

  let conversation = await ConversationModel.findOne({ participantKey });
  if (!conversation) {
    try {
      conversation = await ConversationModel.create({
        participants: [currentUserId, participantId],
        participantKey,
      });
    } catch {
      // Handle race condition if two requests arrive simultaneously
      conversation = await ConversationModel.findOne({ participantKey });
    }
  }

  if (!conversation) {
    throw new AppError('Failed to create conversation.', 500);
  }

  const populated = await populateConversation(conversation._id);
  const unreadCount = await MessageModel.countDocuments({
    conversationId: conversation._id,
    senderId: { $ne: currentUserId },
    readBy: { $ne: currentUserId },
  });

  return {
    ...(populated?.toJSON() as unknown as Record<string, unknown>),
    unreadCount,
  };
};

export const createOrGetContactConversation = async (
  visitorUserId: string,
  targetUsername: string,
) => {
  const normalized = targetUsername.trim().toLowerCase();
  const targetUser = await UserModel.findOne({ username: normalized }).select('_id');

  if (!targetUser) {
    throw new AppError('Contact user not found.', 404);
  }

  const linkOwnerId = targetUser._id.toString();
  await recordContactLinkVisit(visitorUserId, linkOwnerId);

  const conversation = await createOrGetConversation(visitorUserId, linkOwnerId);

  getSocketServer()?.to(`user:${linkOwnerId}`).emit('conversations_changed', {
    fromUserId: visitorUserId,
  });

  return conversation;
};

export const getUserConversations = async (
  userId: string,
): Promise<ConversationWithUnread[]> => {
  const conversations = await ConversationModel.find({
    participants: userId,
  })
    .populate('participants', PARTICIPANT_FIELDS)
    .populate('lastMessage')
    .sort({ updatedAt: -1 });

  const convIds = conversations.map((c) => c._id);
  const unreadAgg = await MessageModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    {
      $match: {
        conversationId: { $in: convIds },
        senderId: { $ne: new mongoose.Types.ObjectId(userId) },
        readBy: { $ne: new mongoose.Types.ObjectId(userId) },
      },
    },
    {
      $group: {
        _id: '$conversationId',
        count: { $sum: 1 },
      },
    },
  ]);

  const unreadMap = new Map<string, number>();
  for (const row of unreadAgg) {
    unreadMap.set(row._id.toString(), row.count);
  }

  return conversations.map((conv) => ({
    ...(conv.toJSON() as unknown as ConversationWithUnread),
    unreadCount: unreadMap.get(conv._id.toString()) ?? 0,
  }));
};

export const getConversationById = async (conversationId: string, userId: string) => {
  await assertConversationMember(conversationId, userId);
  const populated = await populateConversation(conversationId);
  if (!populated) {
    throw new AppError('Conversation not found.', 404);
  }

  const unreadCount = await MessageModel.countDocuments({
    conversationId: populated._id,
    senderId: { $ne: userId },
    readBy: { $ne: userId },
  });

  return {
    ...(populated.toJSON() as unknown as Record<string, unknown>),
    unreadCount,
  };
};
