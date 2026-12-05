import type { Conversation, User } from '../types/chat.types';
import {
  getConversationTitle,
  getDirectPeer,
  getParticipantById,
  isGroupConversation,
} from '../utils/conversationDisplay';
import { Avatar } from '../../../components/Avatar';
import { formatConversationTime } from '../../../utils/formatTime';
import '../../../styles/components/ConversationItem.scss';

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId: string;
  isActive: boolean;
  onSelect: (conversation: Conversation) => void;
  onPeerContextMenu?: (event: React.MouseEvent, peer: User) => void;
}

export const ConversationItem = ({
  conversation,
  currentUserId,
  isActive,
  onSelect,
  onPeerContextMenu,
}: ConversationItemProps) => {
  const isGroup = isGroupConversation(conversation);
  const peer = getDirectPeer(conversation, currentUserId);
  const title = getConversationTitle(conversation, currentUserId);

  if (!isGroup && !peer) return null;

  const lastMsg = conversation.lastMessage;
  const lastMessageText = (() => {
    if (!lastMsg) return 'No messages yet';
    if (lastMsg.deletedForEveryone) return 'This message was deleted';
    let label: string;
    if (lastMsg.messageType === 'gif') label = 'GIF';
    else if (lastMsg.messageType === 'sticker') label = 'Sticker';
    else if (lastMsg.messageType === 'image') label = 'Photo';
    else if (lastMsg.messageType === 'video') label = 'Video';
    else if (lastMsg.messageType === 'file') label = lastMsg.fileName || 'File';
    else label = lastMsg.content;

    if (isGroup && lastMsg.senderId !== currentUserId) {
      const sender = getParticipantById(conversation, lastMsg.senderId);
      return `${sender?.name?.split(' ')[0] ?? 'Someone'}: ${label}`;
    }
    if (isGroup && lastMsg.senderId === currentUserId) {
      return `You: ${label}`;
    }
    return label;
  })();
  const lastTime = conversation.lastMessage?.createdAt ?? conversation.updatedAt;

  return (
    <button
      type="button"
      className={`conversation-item ${isActive ? 'conversation-item--active' : ''}${
        isGroup ? ' conversation-item--group' : ''
      }`}
      onClick={() => onSelect(conversation)}
      onContextMenu={
        !isGroup && peer && onPeerContextMenu
          ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              onPeerContextMenu(e, peer);
            }
          : undefined
      }
    >
      {isGroup ? (
        <span className="conversation-item__group-avatar" aria-hidden>
          {title.charAt(0).toUpperCase()}
        </span>
      ) : (
        peer && (
          <Avatar
            name={peer.name}
            src={peer.profilePicture}
            isOnline={peer.isOnline}
            showStatus
          />
        )
      )}

      <div className="conversation-item__body">
        <div className="conversation-item__top">
          <span className="conversation-item__name">{title}</span>
          <span className="conversation-item__time">{formatConversationTime(lastTime)}</span>
        </div>

        <div className="conversation-item__bottom">
          <span className="conversation-item__preview">{lastMessageText}</span>
          {conversation.unreadCount > 0 && (
            <span className="conversation-item__badge">{conversation.unreadCount}</span>
          )}
        </div>
        {isGroup && (
          <span className="conversation-item__group-meta">
            {conversation.participants.length} members
          </span>
        )}
      </div>
    </button>
  );
};