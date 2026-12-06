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

export const createGroupConversation = async (
  creatorId: string,
  groupName: string,
  participantIds: string[],
  groupAvatar?: string,
) => {
  const uniqueIds = Array.from(new Set([creatorId, ...participantIds]));
  const validIds = uniqueIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length < 2) {
    throw new AppError('A group requires at least 2 valid members.', 400);
  }

  const conversation = await ConversationModel.create({
    participants: validIds,
    isGroup: true,
    groupName: groupName.trim(),
    groupAvatar: groupAvatar?.trim() || '',
    groupAdmin: creatorId,
  });

  const populated = await populateConversation(conversation._id);
  return {
    ...(populated?.toJSON() as unknown as Record<string, unknown>),
    unreadCount: 0,
  };
};

export const updateGroupInfo = async (
  conversationId: string,
  userId: string,
  updates: { groupName?: string; groupAvatar?: string },
) => {
  const conversation = await assertConversationMember(conversationId, userId);
  if (!conversation.isGroup) {
    throw new AppError('Only group conversations can be updated.', 400);
  }

  if (updates.groupName !== undefined) {
    conversation.groupName = updates.groupName.trim();
  }
  if (updates.groupAvatar !== undefined) {
    conversation.groupAvatar = updates.groupAvatar.trim();
  }
  await conversation.save();

  const populated = await populateConversation(conversation._id);
  return {
    ...(populated?.toJSON() as unknown as Record<string, unknown>),
    unreadCount: 0,
  };
};

export const addGroupMembers = async (
  conversationId: string,
  userId: string,
  participantIds: string[],
) => {
  const conversation = await assertConversationMember(conversationId, userId);
  if (!conversation.isGroup) {
    throw new AppError('Cannot add members to a 1-to-1 conversation.', 400);
  }

  const existingSet = new Set(conversation.participants.map((id) => id.toString()));
  for (const id of participantIds) {
    if (mongoose.Types.ObjectId.isValid(id) && !existingSet.has(id)) {
      const exists = await UserModel.exists({ _id: id });
      if (exists) {
        conversation.participants.push(new mongoose.Types.ObjectId(id));
        existingSet.add(id);
      }
    }
  }
  await conversation.save();

  const populated = await populateConversation(conversation._id);
  return {
    ...(populated?.toJSON() as unknown as Record<string, unknown>),
    unreadCount: 0,
  };
};

export const exitGroup = async (conversationId: string, userId: string): Promise<void> => {
  const conversation = await assertConversationMember(conversationId, userId);
  if (!conversation.isGroup) {
    throw new AppError('Cannot exit a 1-to-1 conversation.', 400);
  }

  conversation.participants = conversation.participants.filter(
    (id) => id.toString() !== userId,
  );

  if (conversation.participants.length === 0) {
    await ConversationModel.findByIdAndDelete(conversation._id);
    return;
  }

  if (conversation.groupAdmin?.toString() === userId) {
    conversation.groupAdmin = conversation.participants[0];
  }
  await conversation.save();
};
