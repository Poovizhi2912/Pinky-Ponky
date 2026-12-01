import { useMemo, useState } from 'react';
import { ChatWindow } from '../components/ChatWindow';
import { ProfileCard } from '../components/ProfileCard';
import { Sidebar } from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Conversation, Message } from '../types/chat.types';
import './ChatDashboardPage.scss';

export const ChatDashboardPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [conversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, Message[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conv) =>
      conv.participants.some((p) => p.name.toLowerCase().includes(query)),
    );
  }, [conversations, searchQuery]);

  if (!user) return null;

  const activeMessages = activeConversation
    ? (messagesByConv[activeConversation._id] ?? [])
    : [];

  const activePeer = activeConversation
    ? (activeConversation.participants.find((p) => p._id !== user._id) ??
      activeConversation.participants[0])
    : null;

  const handleSendMessage = (content: string) => {
    if (!activeConversation) return;
    const newMsg: Message = {
      _id: `msg-${Date.now()}`,
      conversationId: activeConversation._id,
      senderId: user._id,
      content,
      messageType: 'text',
      deliveredTo: [],
      readBy: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setMessagesByConv((prev) => ({
      ...prev,
      [activeConversation._id]: [...(prev[activeConversation._id] ?? []), newMsg],
    }));
    showToast('Message queued (connect backend in Phase 6)', 'info');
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
          activeConversationId={activeConversation?._id ?? null}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectConversation={(conv) => setActiveConversation(conv)}
        />
      </div>

      <div className="chat-dashboard__main">
        <ChatWindow
          conversation={activeConversation}
          messages={activeMessages}
          currentUserId={user._id}
          onSendMessage={handleSendMessage}
          onBackMobile={() => setActiveConversation(null)}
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
