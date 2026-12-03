import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';
import { useToast } from '../../../context/ToastContext';
import { ProfileCard } from '../../users/components/ProfileCard';
import { getUsersRequest } from '../../users/services/user.service';
import { ChatWindow } from '../components/ChatWindow';
import type { OutgoingMessage } from '../components/MessageInput';
import { Sidebar } from '../components/Sidebar';
import {
  createOrGetConversationRequest,
  getConversationsRequest,
} from '../services/conversation.service';
import {
  deleteMessageRequest,
  getMessagesRequest,
  markConversationReadRequest,
  sendMessageRequest,
} from '../services/message.service';
import type { Conversation, Message, User } from '../types/chat.types';
import { getApiErrorMessage } from '../../../services/api';
import { notifyNewMessage } from '../../../utils/desktopNotifications';
import '../../../styles/pages/ChatDashboardPage.scss';

const PEER_TYPING_HIDE_MS = 3500;

export const ChatDashboardPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [messagesByConv, setMessagesByConv] = useState<Record<string, Message[]>>({});
  const [pageByConv, setPageByConv] = useState<Record<string, number>>({});
  const [hasMoreByConv, setHasMoreByConv] = useState<Record<string, boolean>>({});
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);

  const [typingConvIds, setTypingConvIds] = useState<Record<string, boolean>>({});
  const [showDetails, setShowDetails] = useState(false);
  const typingTimeoutRef = useRef<number | null>(null);
  const peerTypingHideTimeoutsRef = useRef<Record<string, number>>({});
  const activeConversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const loadConversations = useCallback(async () => {
    try {
      const list = await getConversationsRequest();
      setConversations(list);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load conversations'), 'error');
    } finally {
      setIsLoadingConversations(false);
    }
  }, [showToast]);

  const applyDeletedMessage = useCallback(
    (
      conversationId: string,
      messageId: string,
      scope: 'me' | 'everyone',
      message: Message | null,
    ) => {
      const id = String(messageId);

      setMessagesByConv((prev) => {
        const list = prev[conversationId] ?? [];
        if (scope === 'me') {
          return { ...prev, [conversationId]: list.filter((m) => String(m._id) !== id) };
        }
        if (message) {
          const normalized: Message = {
            ...message,
            _id: String(message._id),
            conversationId: String(message.conversationId),
            senderId: String(message.senderId),
            deletedForEveryone: true,
          };
          return {
            ...prev,
            [conversationId]: list.map((m) => (String(m._id) === id ? normalized : m)),
          };
        }
        return {
          ...prev,
          [conversationId]: list.map((m) =>
            String(m._id) === id
              ? {
                  ...m,
                  deletedForEveryone: true,
                  content: '',
                  messageType: 'text' as const,
                  replyTo: undefined,
                }
              : m,
          ),
        };
      });

      setConversations((prev) =>
        prev.map((c) => {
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
        }),
      );
    },
    [],
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  // Handle ?conversation=<id> deep-link from /contact/:username
  useEffect(() => {
    const targetConvId = searchParams.get('conversation');
    if (targetConvId && conversations.some((c) => c._id === targetConvId)) {
      setActiveConversationId(targetConvId);
      setSearchParams({}, { replace: true });
    }
  }, [conversations, searchParams, setSearchParams]);

  // Debounced user search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearchingUsers(false);
      return;
    }

    setIsSearchingUsers(true);
    const timer = window.setTimeout(async () => {
      try {
        const users = await getUsersRequest(trimmed);
        setSearchResults(users);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearchingUsers(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Load messages and join socket room when activeConversationId changes
  useEffect(() => {
    if (!activeConversationId) return;

    let cancelled = false;
    const initConversation = async () => {
      setIsLoadingMessages(true);
      try {
        const res = await getMessagesRequest(activeConversationId, 1, 30);
        if (!cancelled) {
          setMessagesByConv((prev) => ({ ...prev, [activeConversationId]: res.messages }));
          setPageByConv((prev) => ({ ...prev, [activeConversationId]: res.page }));
          setHasMoreByConv((prev) => ({ ...prev, [activeConversationId]: res.hasMore }));
        }
        if (socket) {
          socket.emit('message_read', { conversationId: activeConversationId });
        } else {
          await markConversationReadRequest(activeConversationId);
        }
        if (!cancelled) {
          setConversations((prev) =>
            prev.map((c) => (c._id === activeConversationId ? { ...c, unreadCount: 0 } : c)),
          );
        }
      } catch (err) {
        if (!cancelled) {
          showToast(getApiErrorMessage(err, 'Failed to load messages'), 'error');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingMessages(false);
        }
      }
    };

    void initConversation();
    socket?.emit('join_conversation', activeConversationId);

    return () => {
      cancelled = true;
      socket?.emit('leave_conversation', activeConversationId);
    };
  }, [activeConversationId, showToast, socket]);

  // Socket.IO real-time event listeners
  useEffect(() => {
    if (!socket || !user) return;

    const clearPeerTypingHideTimeout = (conversationId: string) => {
      const timeoutId = peerTypingHideTimeoutsRef.current[conversationId];
      if (timeoutId == null) return;
      window.clearTimeout(timeoutId);
      delete peerTypingHideTimeoutsRef.current[conversationId];
    };

    const schedulePeerTypingHide = (conversationId: string) => {
      clearPeerTypingHideTimeout(conversationId);
      peerTypingHideTimeoutsRef.current[conversationId] = window.setTimeout(() => {
        delete peerTypingHideTimeoutsRef.current[conversationId];
        setTypingConvIds((prev) => ({ ...prev, [conversationId]: false }));
      }, PEER_TYPING_HIDE_MS);
    };

    const clearPeerTyping = (conversationId: string) => {
      clearPeerTypingHideTimeout(conversationId);
      setTypingConvIds((prev) => ({ ...prev, [conversationId]: false }));
    };

    const handleReceiveMessage = ({ message }: { message: Message }) => {
      setMessagesByConv((prev) => {
        const existing = prev[message.conversationId] ?? [];
        if (existing.some((m) => m._id === message._id)) return prev;
        return { ...prev, [message.conversationId]: [...existing, message] };
      });

      if (message.senderId !== user._id) {
        clearPeerTyping(message.conversationId);
        socket.emit('message_delivered', {
          conversationId: message.conversationId,
          messageId: message._id,
        });
        const inActiveChat = message.conversationId === activeConversationIdRef.current;
        if (inActiveChat) {
          socket.emit('message_read', { conversationId: message.conversationId });
        }
        const shouldNotify = !inActiveChat || document.hidden;
        if (shouldNotify) {
          const conv = conversations.find((c) => c._id === message.conversationId);
          const sender = conv?.participants.find((p) => p._id === message.senderId);
          notifyNewMessage(
            sender?.name ?? 'New message',
            message.content,
            message.messageType,
            message.conversationId,
            (id) => setActiveConversationId(id),
          );
        }
      }
    };

    const handleConversationUpdated = ({
      conversationId,
      lastMessage,
      senderId,
    }: {
      conversationId: string;
      lastMessage: Message;
      senderId: string;
    }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conversationId);
        if (!exists) {
          void loadConversations();
          return prev;
        }
        const updated = prev.map((c) => {
          if (c._id !== conversationId) return c;
          const shouldIncrement = senderId !== user._id && conversationId !== activeConversationId;
          return {
            ...c,
            lastMessage,
            updatedAt: lastMessage.createdAt,
            unreadCount: shouldIncrement ? c.unreadCount + 1 : 0,
          };
        });
        return updated.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
      });
    };

    const handleTypingStart = ({
      conversationId,
      userId,
    }: {
      conversationId: string;
      userId: string;
    }) => {
      if (userId !== user._id) {
        setTypingConvIds((prev) => ({ ...prev, [conversationId]: true }));
        schedulePeerTypingHide(conversationId);
      }
    };

    const handleTypingStop = ({
      conversationId,
      userId,
    }: {
      conversationId: string;
      userId: string;
    }) => {
      if (userId !== user._id) {
        clearPeerTyping(conversationId);
      }
    };

    const handleUserStatusChanged = ({
      userId,
      isOnline,
      lastSeen,
    }: {
      userId: string;
      isOnline: boolean;
      lastSeen: string;
    }) => {
      setConversations((prev) =>
        prev.map((conv) => ({
          ...conv,
          participants: conv.participants.map((p) =>
            p._id === userId ? { ...p, isOnline, lastSeen } : p,
          ),
        })),
      );
    };

    const handleMessageDelivered = ({
      conversationId,
      messageId,
      userId,
    }: {
      conversationId: string;
      messageId: string;
      userId: string;
    }) => {
      setMessagesByConv((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] ?? []).map((m) =>
          m._id === messageId && !m.deliveredTo.includes(userId)
            ? { ...m, deliveredTo: [...m.deliveredTo, userId] }
            : m,
        ),
      }));
    };

    const handleMessagesRead = ({
      conversationId,
      readerId,
      messageIds,
    }: {
      conversationId: string;
      readerId: string;
      messageIds: string[];
    }) => {
      const idSet = new Set(messageIds);
      setMessagesByConv((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] ?? []).map((m) =>
          idSet.has(m._id) && !m.readBy.includes(readerId)
            ? { ...m, readBy: [...m.readBy, readerId] }
            : m,
        ),
      }));
    };

    const handleMessageDeleted = ({
      conversationId,
      messageId,
      scope,
      message,
      userId: actorId,
    }: {
      conversationId: string;
      messageId: string;
      scope: 'me' | 'everyone';
      message: Message | null;
      userId: string;
    }) => {
      if (scope === 'me' && String(actorId) !== String(user._id)) return;
      applyDeletedMessage(conversationId, messageId, scope, message);
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('conversation_updated', handleConversationUpdated);
    socket.on('typing_start', handleTypingStart);
    socket.on('typing_stop', handleTypingStop);
    socket.on('user_status_changed', handleUserStatusChanged);
    socket.on('message_delivered', handleMessageDelivered);
    socket.on('messages_read', handleMessagesRead);
    socket.on('message_deleted', handleMessageDeleted);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('conversation_updated', handleConversationUpdated);
      socket.off('typing_start', handleTypingStart);
      socket.off('typing_stop', handleTypingStop);
      socket.off('user_status_changed', handleUserStatusChanged);
      socket.off('message_delivered', handleMessageDelivered);
      socket.off('messages_read', handleMessagesRead);
      socket.off('message_deleted', handleMessageDeleted);
      Object.values(peerTypingHideTimeoutsRef.current).forEach((id) => window.clearTimeout(id));
      peerTypingHideTimeoutsRef.current = {};
    };
  }, [applyDeletedMessage, conversations, loadConversations, socket, user]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c._id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conv) =>
      conv.participants.some(
        (p) =>
          p._id !== user?._id &&
          (p.name.toLowerCase().includes(query) || p.username.toLowerCase().includes(query)),
      ),
    );
  }, [conversations, searchQuery, user?._id]);

  if (!user) return null;

  const activeMessages = activeConversationId ? (messagesByConv[activeConversationId] ?? []) : [];
  const activePeer = activeConversation
    ? (activeConversation.participants.find((p) => p._id !== user._id) ??
      activeConversation.participants[0])
    : null;

  const handleStartChat = async (targetUser: User) => {
    try {
      const conv = await createOrGetConversationRequest(targetUser._id);
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conv._id);
        return exists ? prev : [conv, ...prev];
      });
      setActiveConversationId(conv._id);
      setSearchQuery('');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to start conversation'), 'error');
    }
  };

  const handleLoadOlder = async () => {
    if (!activeConversationId || isLoadingOlder) return;
    const nextPage = (pageByConv[activeConversationId] ?? 1) + 1;
    setIsLoadingOlder(true);
    try {
      const res = await getMessagesRequest(activeConversationId, nextPage, 30);
      setMessagesByConv((prev) => {
        const current = prev[activeConversationId] ?? [];
        const existingIds = new Set(current.map((m) => m._id));
        const olderUnique = res.messages.filter((m) => !existingIds.has(m._id));
        return { ...prev, [activeConversationId]: [...olderUnique, ...current] };
      });
      setPageByConv((prev) => ({ ...prev, [activeConversationId]: res.page }));
      setHasMoreByConv((prev) => ({ ...prev, [activeConversationId]: res.hasMore }));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load older messages'), 'error');
    } finally {
      setIsLoadingOlder(false);
    }
  };

  const handleSendMessage = async (payload: OutgoingMessage) => {
    if (!activeConversationId) return;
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
      socket.emit(
        'send_message',
        body,
        (ack: { success: boolean; message?: string }) => {
          if (!ack?.success) {
            showToast(ack?.message || 'Failed to send message', 'error');
          }
        },
      );
      return;
    }

    try {
      const msg = await sendMessageRequest(body);
      setMessagesByConv((prev) => {
        const existing = prev[activeConversationId] ?? [];
        if (existing.some((m) => m._id === msg._id)) return prev;
        return { ...prev, [activeConversationId]: [...existing, msg] };
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to send message'), 'error');
    }
  };

  const handleDeleteMessage = async (message: Message, scope: 'me' | 'everyone') => {
    const messageId = String(message._id);
    const conversationId = String(message.conversationId);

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
  };

  const handleTyping = (isTyping: boolean) => {
    if (!socket || !activeConversationId) return;
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (isTyping) {
      socket.emit('typing_start', { conversationId: activeConversationId });
      typingTimeoutRef.current = window.setTimeout(() => {
        socket.emit('typing_stop', { conversationId: activeConversationId });
      }, 2500);
    } else {
      socket.emit('typing_stop', { conversationId: activeConversationId });
    }
  };
  return (
    <div
      className={`chat-dashboard ${
        activeConversation ? 'chat-dashboard--chat-open' : 'chat-dashboard--list-open'
      }`}
    >
      <div className="chat-dashboard__sidebar">
        <Sidebar
          currentUser={user}
          conversations={filteredConversations}
          activeConversationId={activeConversationId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectConversation={(conv) => setActiveConversationId(conv._id)}
          searchResults={searchResults}
          isSearchingUsers={isSearchingUsers}
          onStartChat={(person) => void handleStartChat(person)}
          isLoading={isLoadingConversations}
        />
      </div>

      <div className="chat-dashboard__main">
        <ChatWindow
          conversation={activeConversation}
          messages={activeMessages}
          currentUserId={user._id}
          isLoadingMessages={isLoadingMessages}
          hasMoreMessages={
            activeConversationId ? Boolean(hasMoreByConv[activeConversationId]) : false
          }
          isLoadingOlder={isLoadingOlder}
          onLoadOlder={() => void handleLoadOlder()}
          isPeerTyping={
            activeConversationId ? Boolean(typingConvIds[activeConversationId]) : false
          }
          onSendMessage={(payload) => void handleSendMessage(payload)}
          onTyping={handleTyping}
          onDeleteMessage={(message, scope) => void handleDeleteMessage(message, scope)}
          onComposerError={(msg) => showToast(msg, 'error')}
          onBackMobile={() => setActiveConversationId(null)}
          onToggleDetails={() => setShowDetails((prev) => !prev)}
        />
      </div>

      {showDetails && activePeer && (
        <aside className="chat-dashboard__details">
          <div className="chat-dashboard__details-header">
            <h3>Contact Info</h3>
            <button
              type="button"
              onClick={() => setShowDetails(false)}
              aria-label="Close contact info"
            >
              ×
            </button>
          </div>
          <ProfileCard user={activePeer} compact />
        </aside>
      )}
    </div>
  );
};
