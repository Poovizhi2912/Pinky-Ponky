import type { Conversation, User } from '../types/chat.types';
import { formatConversationTime } from '../utils/formatTime';
import { Avatar } from './Avatar';
import './ConversationItem.scss';

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId: string;
  isActive: boolean;
  onSelect: (conversation: Conversation) => void;
}

export const ConversationItem = ({
  conversation,
  currentUserId,
  isActive,
  onSelect,
}: ConversationItemProps) => {
  const peer: User | undefined =
    conversation.participants.find((p) => p._id !== currentUserId) ??
    conversation.participants[0];

  if (!peer) return null;

  const lastMessageText = conversation.lastMessage?.content ?? 'No messages yet';
  const lastTime = conversation.lastMessage?.createdAt ?? conversation.updatedAt;

  return (
    <button
      type="button"
      className={`conversation-item ${isActive ? 'conversation-item--active' : ''}`}
      onClick={() => onSelect(conversation)}
    >
      <Avatar
        name={peer.name}
        src={peer.profilePicture}
        isOnline={peer.isOnline}
        showStatus
      />

      <div className="conversation-item__body">
        <div className="conversation-item__top">
          <span className="conversation-item__name">{peer.name}</span>
          <span className="conversation-item__time">{formatConversationTime(lastTime)}</span>
        </div>

        <div className="conversation-item__bottom">
          <span className="conversation-item__preview">{lastMessageText}</span>
          {conversation.unreadCount > 0 && (
            <span className="conversation-item__badge">{conversation.unreadCount}</span>
          )}
        </div>
      </div>
    </button>
  );
};
