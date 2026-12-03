import type { Conversation, User } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import { formatConversationTime } from '../../../utils/formatTime';
import '../../../styles/components/ConversationItem.scss';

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

  const lastMsg = conversation.lastMessage;
  const lastMessageText = (() => {
    if (!lastMsg) return 'No messages yet';
    if (lastMsg.deletedForEveryone) return 'This message was deleted';
    if (lastMsg.messageType === 'gif') return 'GIF';
    if (lastMsg.messageType === 'sticker') return 'Sticker';
    if (lastMsg.messageType === 'image') return 'Photo';
    if (lastMsg.messageType === 'video') return 'Video';
    if (lastMsg.messageType === 'file') return lastMsg.fileName || 'File';
    return lastMsg.content;
  })();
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
