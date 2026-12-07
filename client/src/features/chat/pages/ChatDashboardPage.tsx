import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../../../stores/toastStore';
import { ProfileCard } from '../../users/components/ProfileCard';
import { ChatWindow } from '../components/ChatWindow';
import { GroupInfoPanel } from '../components/GroupInfoPanel';
import { isGroupConversation, resolveContactGroup } from '../utils/conversationDisplay';
import type { User } from '../types/chat.types';
import { Sidebar } from '../components/Sidebar';
import { PostLoginWelcomeModal } from '../components/PostLoginWelcomeModal';
import type { Conversation } from '../types/chat.types';
import {
  bindChatSocket,
  handleComposerTyping,
  joinActiveConversationRoom,
  leaveConversationRoom,
} from '../chatSocketBindings';
import { useAuth } from '../../../stores/authStore';
import { useChatStore } from '../../../stores/chatStore';
import { useSocket } from '../../../stores/socketStore';
import { exitGroupRequest, updateGroupRequest } from '../services/group.service';
import '../../../styles/pages/ChatDashboardPage.scss';

export const ChatDashboardPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showDetails, setShowDetails] = useState(false);
  const [isAddingGroupMembers, setIsAddingGroupMembers] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(() => {
    if (sessionStorage.getItem('post_login_welcome') === '1') {
      sessionStorage.removeItem('post_login_welcome');
      return true;
    }
    return false;
  });

  const conversations = useChatStore((s) => s.conversations);
  const isLoadingConversations = useChatStore((s) => s.isLoadingConversations);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const messagesByConv = useChatStore((s) => s.messagesByConv);
  const hasMoreByConv = useChatStore((s) => s.hasMoreByConv);
  const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
  const isLoadingOlder = useChatStore((s) => s.isLoadingOlder);
  const searchQuery = useChatStore((s) => s.searchQuery);
  const searchResults = useChatStore((s) => s.searchResults);
  const isSearchingUsers = useChatStore((s) => s.isSearchingUsers);
  const typingConvIds = useChatStore((s) => s.typingConvIds);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const loadDirectoryUsers = useChatStore((s) => s.loadDirectoryUsers);
  const loadContactGroups = useChatStore((s) => s.loadContactGroups);
  const directoryUsers = useChatStore((s) => s.directoryUsers);
  const isLoadingDirectory = useChatStore((s) => s.isLoadingDirectory);
  const setActiveConversationId = useChatStore((s) => s.setActiveConversationId);
  const setSearchQuery = useChatStore((s) => s.setSearchQuery);
  const handleStartChat = useChatStore((s) => s.handleStartChat);
  const handleLoadOlder = useChatStore((s) => s.handleLoadOlder);
  const handleSendMessage = useChatStore((s) => s.handleSendMessage);
  const handleDeleteMessage = useChatStore((s) => s.handleDeleteMessage);
  const forwardMessage = useChatStore((s) => s.forwardMessage);
  const forwardMessageToGroup = useChatStore((s) => s.forwardMessageToGroup);
  const contactGroups = useChatStore((s) => s.contactGroups);
  const addMembersToContactGroup = useChatStore((s) => s.addMembersToContactGroup);

  useEffect(() => {
    void loadConversations().then(() => {
      void loadDirectoryUsers();
      void loadContactGroups();
    });
  }, [loadConversations, loadDirectoryUsers, loadContactGroups]);

  useEffect(() => {
    const targetConvId = searchParams.get('conversation');
    if (targetConvId && conversations.some((c) => c._id === targetConvId)) {
      setActiveConversationId(targetConvId);
      setSearchParams({}, { replace: true });
    }
  }, [conversations, searchParams, setSearchParams, setActiveConversationId]);

  useEffect(() => {
    if (!activeConversationId) return;

    let cancelled = false;
    const init = async () => {
      if (cancelled) return;
      await joinActiveConversationRoom(activeConversationId, socket);
    };

    void init();

    return () => {
      cancelled = true;
      leaveConversationRoom(activeConversationId, socket);
    };
  }, [activeConversationId, socket]);

  useEffect(() => {
    setShowDetails(false);
  }, [activeConversationId]);

  useEffect(() => {
    if (!socket || !user) return undefined;
    return bindChatSocket(socket);
  }, [socket, user]);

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
  const activeGroup = useMemo(() => {
    if (!activeConversation || !isGroupConversation(activeConversation)) return null;
    return resolveContactGroup(activeConversation, contactGroups);
  }, [activeConversation, contactGroups]);

  const peopleForGroupAdd = useMemo(() => {
    const map = new Map<string, User>();
    for (const person of directoryUsers) map.set(String(person._id), person);
    for (const conv of conversations) {
      for (const person of conv.participants) {
        if (person._id !== user._id) map.set(String(person._id), person);
      }
    }
    for (const person of searchResults) {
      if (person._id !== user._id) map.set(String(person._id), person);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [conversations, directoryUsers, searchResults, user._id]);

  useEffect(() => {
    if (!showDetails || !activeConversation || !isGroupConversation(activeConversation)) return;
    void loadContactGroups();
  }, [showDetails, activeConversation, loadContactGroups]);

  const activePeer =
    activeConversation && !isGroupConversation(activeConversation)
      ? (activeConversation.participants.find((p) => p._id !== user._id) ??
        activeConversation.participants[0])
      : null;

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
          onSelectConversation={(conv: Conversation) => setActiveConversationId(conv._id)}
          searchResults={searchResults}
          isSearchingUsers={isSearchingUsers}
          directoryUsers={directoryUsers}
          isLoadingDirectory={isLoadingDirectory}
          onRefreshDirectory={() => void loadDirectoryUsers()}
          onStartChat={(person) => void handleStartChat(person)}
          isLoading={isLoadingConversations}
        />
      </div>

      <div className="chat-dashboard__main">
        <ChatWindow
          conversation={activeConversation}
          conversations={conversations}
          contactGroups={contactGroups}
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
          onTyping={handleComposerTyping}
          onDeleteMessage={(message, scope) => void handleDeleteMessage(message, scope)}
          onForwardMessage={forwardMessage}
          onForwardMessageToGroup={forwardMessageToGroup}
          onComposerError={(msg) => showToast(msg, 'error')}
          onBackMobile={() => setActiveConversationId(null)}
          onToggleDetails={() => setShowDetails((prev) => !prev)}
        />
      </div>

      {showDetails && activeConversation && isGroupConversation(activeConversation) && (() => {
        const resolvedGroup = activeGroup ?? {
          _id: activeConversation.groupId || activeConversation._id,
          name: activeConversation.name || 'Group',
          createdBy: '',
          conversationId: activeConversation._id,
          members: activeConversation.participants,
          updatedAt: activeConversation.updatedAt,
        };
        return (
          <aside className="chat-dashboard__details">
            <div className="chat-dashboard__details-header">
              <h3>Group info</h3>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label="Close group info"
              >
                ×
              </button>
            </div>
            <GroupInfoPanel
              group={resolvedGroup}
              currentUserId={user._id}
              directoryUsers={peopleForGroupAdd}
              isAddingMembers={isAddingGroupMembers}
              onAddMembers={(userIds) => {
                void (async () => {
                  setIsAddingGroupMembers(true);
                  try {
                    await addMembersToContactGroup(resolvedGroup._id, userIds);
                  } finally {
                    setIsAddingGroupMembers(false);
                  }
                })();
              }}
              onUpdateGroup={(payload) => {
                void (async () => {
                  try {
                    await updateGroupRequest(resolvedGroup._id, payload);
                    await loadConversations();
                    showToast('Group info updated', 'success');
                  } catch {
                    showToast('Failed to update group info', 'error');
                  }
                })();
              }}
              onExitGroup={() => {
                void (async () => {
                  try {
                    await exitGroupRequest(resolvedGroup._id);
                    setShowDetails(false);
                    setActiveConversationId(null);
                    await loadConversations();
                    showToast('You exited the group', 'info');
                  } catch {
                    showToast('Failed to exit group', 'error');
                  }
                })();
              }}
            />
          </aside>
        );
      })()}

      {showDetails && activePeer && !activeGroup && (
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
      {showWelcomeModal && (
        <PostLoginWelcomeModal
          userName={user.name || user.username}
          onClose={() => setShowWelcomeModal(false)}
        />
      )}
    </div>
  );
};