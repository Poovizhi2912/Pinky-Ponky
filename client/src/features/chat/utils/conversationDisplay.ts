import type { ContactGroup, Conversation, User } from '../types/chat.types';

export const isGroupConversation = (conversation: Conversation): boolean =>
  conversation.type === 'group' || Boolean(conversation.groupId);

export const resolveContactGroup = (
  conversation: Conversation,
  contactGroups: ContactGroup[],
): ContactGroup | null => {
  if (!isGroupConversation(conversation)) return null;

  const byConversation = contactGroups.find(
    (g) => g.conversationId != null && String(g.conversationId) === String(conversation._id),
  );
  if (byConversation) return byConversation;

  if (conversation.groupId) {
    const byGroupId = contactGroups.find((g) => String(g._id) === String(conversation.groupId));
    if (byGroupId) return byGroupId;
  }

  return null;
};

export const sameUserId = (a: string, b: string): boolean => String(a) === String(b);

export const getConversationTitle = (
  conversation: Conversation,
  currentUserId: string,
): string => {
  if (isGroupConversation(conversation)) {
    return conversation.name?.trim() || 'Group';
  }
  const peer =
    conversation.participants.find((p) => p._id !== currentUserId) ??
    conversation.participants[0];
  return peer?.name ?? 'Chat';
};

export const getDirectPeer = (
  conversation: Conversation,
  currentUserId: string,
): User | undefined => {
  if (isGroupConversation(conversation)) return undefined;
  return (
    conversation.participants.find((p) => p._id !== currentUserId) ??
    conversation.participants[0]
  );
};

export const getParticipantById = (
  conversation: Conversation,
  userId: string,
): User | undefined =>
  conversation.participants.find((p) => sameUserId(p._id, userId));