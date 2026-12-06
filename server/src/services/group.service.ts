import mongoose, { Types } from 'mongoose';
import { ContactGroupModel, IContactGroup } from '../models/ContactGroup.model';
import { ConversationModel } from '../models/Conversation.model';
import { UserModel } from '../models/User.model';
import { getSocketServer } from '../sockets/io.registry';
import { AppError } from '../utils/AppError';

const MEMBER_FIELDS = 'name username profilePicture bio isOnline lastSeen';

const notifyMembers = (memberIds: string[], event: 'groups_changed' | 'conversations_changed') => {
  const io = getSocketServer();
  if (!io) return;
  for (const id of memberIds) {
    io.to(`user:${id}`).emit(event);
  }
};

const populateGroup = (groupId: string | Types.ObjectId) =>
  ContactGroupModel.findById(groupId).populate('members', MEMBER_FIELDS);

const uniqueMemberIds = (ids: Types.ObjectId[]): string[] =>
  [...new Set(ids.map((id) => id.toString()))];

const ensureGroupConversation = async (group: IContactGroup): Promise<void> => {
  if (group.conversationId) return;

  const existing = await ConversationModel.findOne({
    $or: [{ groupId: group._id }, { participantKey: `group:${group._id.toString()}` }],
  });
  if (existing) {
    group.conversationId = existing._id;
    await group.save();
    await ConversationModel.findByIdAndUpdate(existing._id, {
      $set: { type: 'group', name: group.name, groupId: group._id },
      $addToSet: {
        participants: {
          $each: uniqueMemberIds(group.members).map((id) => new mongoose.Types.ObjectId(id)),
        },
      },
    });
    return;
  }

  const memberIds = uniqueMemberIds(group.members);
  const conversation = await ConversationModel.create({
    type: 'group',
    name: group.name,
    participants: memberIds,
    participantKey: `group:${group._id.toString()}`,
    groupId: group._id,
  });

  group.conversationId = conversation._id;
  await group.save();
};

export const listGroupsForUser = async (userId: string) => {
  const groups = await ContactGroupModel.find({ members: userId })
    .populate('members', MEMBER_FIELDS)
    .sort({ updatedAt: -1 });

  for (const group of groups) {
    await ensureGroupConversation(group);
  }

  return ContactGroupModel.find({ members: userId })
    .populate('members', MEMBER_FIELDS)
    .sort({ updatedAt: -1 });
};

export const createGroup = async (
  currentUserId: string,
  name: string,
  memberId?: string,
  memberIds?: string[],
) => {
  const members = new Set<string>([currentUserId]);
  const requested = [...(memberIds ?? []), ...(memberId ? [memberId] : [])];

  for (const id of requested) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid member ID.', 400);
    }
    if (id === currentUserId) continue;
    const exists = await UserModel.exists({ _id: id });
    if (!exists) throw new AppError('User not found.', 404);
    members.add(id);
  }

  const group = await ContactGroupModel.create({
    name: name.trim(),
    createdBy: currentUserId,
    members: [...members],
  });

  const conversation = await ConversationModel.create({
    type: 'group',
    name: group.name,
    participants: [...members],
    participantKey: `group:${group._id.toString()}`,
    groupId: group._id,
  });
  group.conversationId = conversation._id;
  await group.save();

  const memberList = [...members];
  notifyMembers(memberList, 'groups_changed');
  notifyMembers(memberList, 'conversations_changed');
  return populateGroup(group._id);
};

export const addMemberToGroup = async (groupId: string, currentUserId: string, userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    throw new AppError('Invalid group ID.', 400);
  }
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError('Invalid user ID.', 400);
  }
  if (userId === currentUserId) {
    throw new AppError('You are already in this group.', 400);
  }

  const group = await ContactGroupModel.findById(groupId);
  if (!group) throw new AppError('Group not found.', 404);

  const isMember = group.members.some((id) => id.toString() === currentUserId);
  if (!isMember) throw new AppError('You do not have access to this group.', 403);

  await ensureGroupConversation(group);
  const refreshed = await ContactGroupModel.findById(groupId);
  if (!refreshed) throw new AppError('Group not found.', 404);

  const alreadyAdded = refreshed.members.some((id) => id.toString() === userId);
  if (alreadyAdded) {
    return populateGroup(refreshed._id);
  }

  const exists = await UserModel.exists({ _id: userId });
  if (!exists) throw new AppError('User not found.', 404);

  refreshed.members.push(new mongoose.Types.ObjectId(userId));
  await refreshed.save();

  let conversationId = refreshed.conversationId;
  if (!conversationId) {
    await ensureGroupConversation(refreshed);
    const linked = await ContactGroupModel.findById(groupId);
    conversationId = linked?.conversationId;
  }
  if (conversationId) {
    await ConversationModel.findByIdAndUpdate(conversationId, {
      $addToSet: { participants: new mongoose.Types.ObjectId(userId) },
    });
  }

  const finalGroup = await ContactGroupModel.findById(groupId);
  const memberList = uniqueMemberIds(finalGroup?.members ?? refreshed.members);
  notifyMembers(memberList, 'groups_changed');
  notifyMembers(memberList, 'conversations_changed');
  return populateGroup((finalGroup ?? refreshed)._id);
};

export const updateGroup = async (
  groupId: string,
  currentUserId: string,
  updates: { name?: string; profilePicture?: string },
) => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    throw new AppError('Invalid group ID.', 400);
  }
  const group = await ContactGroupModel.findById(groupId);
  if (!group) throw new AppError('Group not found.', 404);

  const isMember = group.members.some((m) => m.toString() === currentUserId);
  if (!isMember) throw new AppError('You are not a member of this group.', 403);

  if (updates.name !== undefined) {
    group.set('name', updates.name.trim());
    if (group.conversationId) {
      await ConversationModel.findByIdAndUpdate(group.conversationId, { name: updates.name.trim() });
    }
  }
  if (updates.profilePicture !== undefined) {
    group.set('profilePicture', updates.profilePicture.trim());
  }
  await group.save();

  const memberList = uniqueMemberIds(group.members);
  notifyMembers(memberList, 'groups_changed');
  notifyMembers(memberList, 'conversations_changed');
  return populateGroup(group._id);
};

export const exitGroup = async (groupId: string, currentUserId: string): Promise<void> => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    throw new AppError('Invalid group ID.', 400);
  }
  const group = await ContactGroupModel.findById(groupId);
  if (!group) throw new AppError('Group not found.', 404);

  const isMember = group.members.some((m) => m.toString() === currentUserId);
  if (!isMember) throw new AppError('You are not a member of this group.', 403);

  const previousMembers = uniqueMemberIds(group.members);
  group.members = group.members.filter((m) => m.toString() !== currentUserId);

  if (group.members.length === 0) {
    if (group.conversationId) {
      await ConversationModel.findByIdAndDelete(group.conversationId);
    }
    await ContactGroupModel.findByIdAndDelete(group._id);
  } else {
    if (group.createdBy.toString() === currentUserId) {
      group.createdBy = group.members[0];
    }
    await group.save();
    if (group.conversationId) {
      await ConversationModel.findByIdAndUpdate(group.conversationId, {
        $pull: { participants: currentUserId },
      });
    }
  }

  notifyMembers(previousMembers, 'groups_changed');
  notifyMembers(previousMembers, 'conversations_changed');
};