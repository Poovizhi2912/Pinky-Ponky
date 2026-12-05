import { create } from 'zustand';
import type { OutgoingMessage } from '../features/chat/components/MessageInput';
import {
  createOrGetConversationRequest,
  getConversationsRequest,
} from '../features/chat/services/conversation.service';
import {
  deleteMessageRequest,
  getMessagesRequest,
  markConversationReadRequest,
  sendMessageRequest,
} from '../features/chat/services/message.service';
import {
  addGroupMemberRequest,
  createGroupRequest,
  getGroupsRequest,
} from '../features/chat/services/group.service';
import type { ContactGroup, Conversation, Message, User } from '../features/chat/types/chat.types';
import { getUsersRequest } from '../features/users/services/user.service';
import { getApiErrorMessage } from '../services/api';
import { getSocket } from '../services/socketManager';
import { useAuthStore } from './authStore';
import { useToastStore } from './toastStore';

const showToast = (message: string, variant: 'error' | 'info' | 'success' = 'error') => {
  useToastStore.getState().showToast(message, variant);
};

let searchDebounceTimer: number | null = null;

interface ChatState {
  conversations: Conversation[];
  isLoadingConversations: boolean;
  activeConversationId: string | null;
  messagesByConv: Record<string, Message[]>;
  pageByConv: Record<string, number>;
  hasMoreByConv: Record<string, boolean>;
  isLoadingMessages: boolean;
  isLoadingOlder: boolean;
  searchQuery: string;
  searchResults: User[];
  isSearchingUsers: boolean;
  directoryUsers: User[];
  isLoadingDirectory: boolean;
  contactGroups: ContactGroup[];
  isLoadingGroups: boolean;
  typingConvIds: Record<string, boolean>;
  loadConversations: () => Promise<void>;
  loadDirectoryUsers: () => Promise<void>;
  loadContactGroups: () => Promise<void>;
  createContactGroup: (name: string, memberIds?: string[]) => Promise<ContactGroup | null>;
  addMemberToContactGroup: (groupId: string, userId: string) => Promise<void>;
  addMembersToContactGroup: (groupId: string, userIds: string[]) => Promise<void>;
  setActiveConversationId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setTypingForConversation: (conversationId: string, isTyping: boolean) => void;
  applyDeletedMessage: (
    conversationId: string,
    messageId: string,
    scope: 'me' | 'everyone',
    message: Message | null,
  ) => void;
  patchConversationUnread: (conversationId: string) => void;
  handleStartChat: (targetUser: User) => Promise<void>;
  handleLoadOlder: () => Promise<void>;
  handleSendMessage: (payload: OutgoingMessage) => Promise<void>;
  handleDeleteMessage: (message: Message, scope: 'me' | 'everyone') => Promise<void>;
  forwardMessage: (message: Message, targetConversationId: string) => Promise<void>;
  forwardMessageToGroup: (message: Message, groupId: string) => Promise<void>;
  upsertConversationFromEvent: (payload: {
    conversationId: string;
    lastMessage: Message;
    senderId: string;
  }) => void;
  upsertReceivedMessage: (message: Message) => void;
  updateParticipantStatus: (userId: string, isOnline: boolean, lastSeen: string) => void;
  markMessageDelivered: (conversationId: string, messageId: string, userId: string) => void;
  markMessagesReadByPeer: (conversationId: string, readerId: string, messageIds: string[]) => void;
  resetSearch: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  isLoadingConversations: true,
  activeConversationId: null,
  messagesByConv: {},
  pageByConv: {},
  hasMoreByConv: {},
  isLoadingMessages: false,
  isLoadingOlder: false,
  searchQuery: '',
  searchResults: [],
  isSearchingUsers: false,
  directoryUsers: [],
  isLoadingDirectory: false,
  contactGroups: [],
  isLoadingGroups: false,
  typingConvIds: {},

  loadConversations: async () => {
    try {
      const list = await getConversationsRequest();
      set({ conversations: list });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load conversations'), 'error');
    } finally {
      set({ isLoadingConversations: false });
    }
  },

  loadDirectoryUsers: async () => {
    set({ isLoadingDirectory: true });
    try {
      const users = await getUsersRequest();
      set({ directoryUsers: users });
    } catch {
      set({ directoryUsers: [] });
    } finally {
      set({ isLoadingDirectory: false });
    }
  },

  loadContactGroups: async () => {
    set({ isLoadingGroups: true });
    try {
      const groups = await getGroupsRequest();
      set({ contactGroups: groups });
    } catch {
      set({ contactGroups: [] });
    } finally {
      set({ isLoadingGroups: false });
    }
  },

  createContactGroup: async (name, memberIds = []) => {
    try {
      const group = await createGroupRequest(name, memberIds);
      set((state) => {
        const exists = state.contactGroups.some((g) => g._id === group._id);
        return {
          contactGroups: exists
            ? state.contactGroups.map((g) => (g._id === group._id ? group : g))
            : [group, ...state.contactGroups],
        };
      });
      void get().loadConversations();
      return group;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create group'), 'error');
      return null;
    }
  },

  addMemberToContactGroup: async (groupId, userId) => {
    await get().addMembersToContactGroup(groupId, [userId]);
  },

  addMembersToContactGroup: async (groupId, userIds) => {
    const unique = [...new Set(userIds.filter(Boolean))];
    if (unique.length === 0) return;

    let resolvedGroupId = groupId;
    const inStore = get().contactGroups.find((g) => String(g._id) === String(groupId));
    if (!inStore) {
      await get().loadContactGroups();
      const afterLoad = get().contactGroups.find((g) => String(g._id) === String(groupId));
      if (!afterLoad) {
        const byConversation = get().contactGroups.find(
          (g) => g.conversationId != null && String(g.conversationId) === String(groupId),
        );
        if (byConversation) resolvedGroupId = byConversation._id;
      }
    }

    let lastGroup = get().contactGroups.find((g) => String(g._id) === String(resolvedGroupId));
    let added = 0;

    try {
      for (const userId of unique) {
        lastGroup = await addGroupMemberRequest(resolvedGroupId, userId);
        added += 1;
      }
      if (lastGroup) {
        set((state) => ({
          contactGroups: state.contactGroups.map((g) =>
            String(g._id) === String(lastGroup!._id) ? lastGroup! : g,
          ),
        }));
      }
      await get().loadContactGroups();
      await get().loadConversations();
      showToast(
        `Added ${added} member${added === 1 ? '' : 's'} to the group`,
        'success',
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add members'), 'error');
      void get().loadContactGroups();
      void get().loadConversations();
    }
  },

  setActiveConversationId: (id) => set({ activeConversationId: id }),

  setSearchQuery: (query) => {
    set({ searchQuery: query });
    const trimmed = query.trim();
    if (searchDebounceTimer != null) {
      window.clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
    }
    if (!trimmed) {
      set({ searchResults: [], isSearchingUsers: false });
      return;
    }
    set({ isSearchingUsers: true });
    searchDebounceTimer = window.setTimeout(async () => {
      try {
        const users = await getUsersRequest(trimmed);
        set({ searchResults: users });
      } catch {
        set({ searchResults: [] });
      } finally {
        set({ isSearchingUsers: false });
      }
    }, 250);
  },

  setTypingForConversation: (conversationId, isTyping) => {
    set((state) => ({
      typingConvIds: { ...state.typingConvIds, [conversationId]: isTyping },
    }));
  },

  applyDeletedMessage: (conversationId, messageId, scope, message) => {
    const id = String(messageId);

    set((state) => {
      const list = state.messagesByConv[conversationId] ?? [];
      let nextMessages: Message[];

      if (scope === 'me') {
        nextMessages = list.filter((m) => String(m._id) !== id);
      } else if (message) {
        const normalized: Message = {
          ...message,
          _id: String(message._id),
          conversationId: String(message.conversationId),
          senderId: String(message.senderId),
          deletedForEveryone: true,
        };
        nextMessages = list.map((m) => (String(m._id) === id ? normalized : m));
      } else {
        nextMessages = list.map((m) =>
          String(m._id) === id
            ? {
                ...m,
                deletedForEveryone: true,
                content: '',
                messageType: 'text' as const,
                replyTo: undefined,
              }
            : m,
        );
      }

      const conversations = state.conversations.map((c) => {
        if (c._id !== conversationId || String(c.lastMessage?._id) !== id) return c;
        if (scope === 'everyone' && message) {
          return {
            ...c,
            lastMessage: {
              ...message,
              _id: String(message._id),
              deletedForEveryone: true,
            },
          };
        }
        if (scope === 'me') {
          return { ...c, lastMessage: undefined };
        }
        return c;
      });

      return {
        messagesByConv: { ...state.messagesByConv, [conversationId]: nextMessages },
        conversations,
      };
    });
  },

  patchConversationUnread: (conversationId) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conversationId ? { ...c, unreadCount: 0 } : c,
      ),
    }));
  },

  upsertReceivedMessage: (message) => {
    set((state) => {
      const existing = state.messagesByConv[message.conversationId] ?? [];
      if (existing.some((m) => m._id === message._id)) return state;
      return {
        messagesByConv: {
          ...state.messagesByConv,
          [message.conversationId]: [...existing, message],
        },
      };
    });
  },

  upsertConversationFromEvent: ({ conversationId, lastMessage, senderId }) => {
    const { activeConversationId, loadConversations } = get();
    const currentUserId = useAuthStore.getState().user?._id;
    set((state) => {
      const exists = state.conversations.some((c) => c._id === conversationId);
      if (!exists) {
        void loadConversations();
        void get().loadDirectoryUsers();
        return state;
      }
      const updated = state.conversations.map((c) => {
        if (c._id !== conversationId) return c;
        const shouldIncrement =
          senderId !== currentUserId && conversationId !== activeConversationId;
        return {
          ...c,
          lastMessage,
          updatedAt: lastMessage.createdAt,
          unreadCount: shouldIncrement ? c.unreadCount + 1 : 0,
        };
      });
      return {
        conversations: [...updated].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
      };
    });
  },

  updateParticipantStatus: (userId, isOnline, lastSeen) => {
    set((state) => ({
      conversations: state.conversations.map((conv) => ({
        ...conv,
        participants: conv.participants.map((p) =>
          p._id === userId ? { ...p, isOnline, lastSeen } : p,
        ),
      })),
    }));
  },

  markMessageDelivered: (conversationId, messageId, userId) => {
    set((state) => ({
      messagesByConv: {
        ...state.messagesByConv,
        [conversationId]: (state.messagesByConv[conversationId] ?? []).map((m) =>
          m._id === messageId && !m.deliveredTo.includes(userId)
            ? { ...m, deliveredTo: [...m.deliveredTo, userId] }
            : m,
        ),
      },
    }));
  },

  markMessagesReadByPeer: (conversationId, readerId, messageIds) => {
    const idSet = new Set(messageIds);
    set((state) => ({
      messagesByConv: {
        ...state.messagesByConv,
        [conversationId]: (state.messagesByConv[conversationId] ?? []).map((m) =>
          idSet.has(m._id) && !m.readBy.includes(readerId)
            ? { ...m, readBy: [...m.readBy, readerId] }
            : m,
        ),
      },
    }));
  },

  handleStartChat: async (targetUser) => {
    try {
      const conv = await createOrGetConversationRequest(targetUser._id);
      set((state) => {
        const exists = state.conversations.some((c) => c._id === conv._id);
        return {
          conversations: exists ? state.conversations : [conv, ...state.conversations],
          activeConversationId: conv._id,
          searchQuery: '',
          searchResults: [],
        };
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to start conversation'), 'error');
    }
  },

  handleLoadOlder: async () => {
    const { activeConversationId, isLoadingOlder, pageByConv } = get();
    if (!activeConversationId || isLoadingOlder) return;

    const nextPage = (pageByConv[activeConversationId] ?? 1) + 1;
    set({ isLoadingOlder: true });
    try {
      const res = await getMessagesRequest(activeConversationId, nextPage, 30);
      set((state) => {
        const current = state.messagesByConv[activeConversationId] ?? [];
        const existingIds = new Set(current.map((m) => m._id));
        const olderUnique = res.messages.filter((m) => !existingIds.has(m._id));
        return {
          messagesByConv: {
            ...state.messagesByConv,
            [activeConversationId]: [...olderUnique, ...current],
          },
          pageByConv: { ...state.pageByConv, [activeConversationId]: res.page },
          hasMoreByConv: { ...state.hasMoreByConv, [activeConversationId]: res.hasMore },
        };
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load older messages'), 'error');
    } finally {
      set({ isLoadingOlder: false });
    }
  },

  handleSendMessage: async (payload) => {
    const activeConversationId = get().activeConversationId;
    if (!activeConversationId) return;

    const socket = getSocket();
    const clientTempId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const body = {
      conversationId: activeConversationId,
      content: payload.content,
      messageType: payload.messageType,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      clientTempId,
      replyTo: payload.replyTo
        ? {
            messageId: payload.replyTo.messageId,
            senderId: payload.replyTo.senderId,
            snippet: payload.replyTo.snippet,
            messageType: payload.replyTo.messageType,
          }
        : undefined,
    };

    if (socket?.connected) {
      socket.emit('send_message', body, (ack: { success: boolean; message?: string }) => {
        if (!ack?.success) {
          showToast(ack?.message || 'Failed to send message', 'error');
        }
      });
      return;
    }

    try {
      const msg = await sendMessageRequest(body);
      set((state) => {
        const existing = state.messagesByConv[activeConversationId] ?? [];
        if (existing.some((m) => m._id === msg._id)) return state;
        return {
          messagesByConv: {
            ...state.messagesByConv,
            [activeConversationId]: [...existing, msg],
          },
        };
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to send message'), 'error');
    }
  },

  forwardMessage: async (message, targetConversationId) => {
    if (message.deletedForEveryone) {
      showToast('Cannot forward a deleted message', 'error');
      return;
    }

    const clientTempId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const body = {
      conversationId: targetConversationId,
      content: message.content,
      messageType: message.messageType,
      fileName: message.fileName,
      mimeType: message.mimeType,
      clientTempId,
    };

    try {
      const sent = await sendMessageRequest(body);

      set((state) => {
        const exists = state.conversations.some((c) => c._id === targetConversationId);
        const conversations = state.conversations.map((c) => {
          if (c._id !== targetConversationId) return c;
          return {
            ...c,
            lastMessage: sent,
            updatedAt: sent.createdAt,
          };
        });
        const sorted = [...conversations].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
        const existing = state.messagesByConv[targetConversationId] ?? [];
        const nextMessages =
          existing.some((m) => m._id === sent._id) ? existing : [...existing, sent];
        return {
          conversations: exists ? sorted : state.conversations,
          messagesByConv: exists
            ? { ...state.messagesByConv, [targetConversationId]: nextMessages }
            : state.messagesByConv,
        };
      });

      if (!get().conversations.some((c) => c._id === targetConversationId)) {
        await get().loadConversations();
      }

      showToast('Message forwarded', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to forward message'), 'error');
    }
  },

  forwardMessageToGroup: async (message, groupId) => {
    const group = get().contactGroups.find((g) => g._id === groupId);
    if (!group?.conversationId) {
      showToast('Group chat is not ready yet — try again', 'error');
      return;
    }
    await get().forwardMessage(message, group.conversationId);
  },

  handleDeleteMessage: async (message, scope) => {
    const messageId = String(message._id);
    const conversationId = String(message.conversationId);
    const { applyDeletedMessage } = get();
    const socket = getSocket();

    if (socket?.connected) {
      socket.emit(
        'delete_message',
        { messageId, scope },
        (ack: {
          success: boolean;
          message?: string;
          data?: { message?: Message | null; conversationId?: string };
        }) => {
          if (!ack?.success) {
            showToast(ack?.message || 'Failed to delete message', 'error');
            return;
          }
          const updated = ack.data?.message ?? null;
          applyDeletedMessage(conversationId, messageId, scope, updated);
        },
      );
      return;
    }

    try {
      await deleteMessageRequest(messageId, scope);
      const tombstone: Message | null =
        scope === 'everyone'
          ? {
              ...message,
              deletedForEveryone: true,
              content: '',
              messageType: 'text',
              replyTo: undefined,
            }
          : null;
      applyDeletedMessage(conversationId, messageId, scope, tombstone);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete message'), 'error');
    }
  },

  resetSearch: () => set({ searchQuery: '', searchResults: [], isSearchingUsers: false }),
}));

export const loadActiveConversationMessages = async (conversationId: string) => {
  const socket = getSocket();
  useChatStore.setState({ isLoadingMessages: true });
  try {
    const res = await getMessagesRequest(conversationId, 1, 30);
    useChatStore.setState((state) => ({
      messagesByConv: { ...state.messagesByConv, [conversationId]: res.messages },
      pageByConv: { ...state.pageByConv, [conversationId]: res.page },
      hasMoreByConv: { ...state.hasMoreByConv, [conversationId]: res.hasMore },
    }));
    if (socket) {
      socket.emit('message_read', { conversationId });
    } else {
      await markConversationReadRequest(conversationId);
    }
    useChatStore.getState().patchConversationUnread(conversationId);
  } catch (err) {
    showToast(getApiErrorMessage(err, 'Failed to load messages'), 'error');
  } finally {
    useChatStore.setState({ isLoadingMessages: false });
  }
};