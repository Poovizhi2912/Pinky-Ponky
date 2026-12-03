import type { Conversation, Message } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import '../../../styles/components/ForwardMessageModal.scss';

interface ForwardMessageModalProps {
  message: Message;
  conversations: Conversation[];
  currentConversationId: string;
  currentUserId: string;
  isSubmitting: boolean;
  onSelect: (conversation: Conversation) => void;
  onClose: () => void;
}

const previewLabel = (message: Message): string => {
  if (message.deletedForEveryone) return 'Message';
  switch (message.messageType) {
    case 'gif':
      return 'GIF';
    case 'sticker':
      return 'Sticker';
    case 'image':
      return 'Photo';
    case 'video':
      return 'Video';
    case 'file':
      return message.fileName || 'File';
    default:
      return message.content.length > 80 ? `${message.content.slice(0, 80)}…` : message.content;
  }
};

export const ForwardMessageModal = ({
  message,
  conversations,
  currentConversationId,
  currentUserId,
  isSubmitting,
  onSelect,
  onClose,
}: ForwardMessageModalProps) => {
  const targets = conversations.filter((c) => c._id !== currentConversationId);

  return (
    <div className="forward-modal" role="dialog" aria-modal="true" aria-labelledby="forward-modal-title">
      <button type="button" className="forward-modal__backdrop" aria-label="Close" onClick={onClose} />
      <div className="forward-modal__panel">
        <header className="forward-modal__header">
          <h2 id="forward-modal-title">Forward message</h2>
          <button type="button" className="forward-modal__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <p className="forward-modal__preview">{previewLabel(message)}</p>
        {targets.length === 0 ? (
          <p className="forward-modal__empty">No other conversations yet. Start a chat first.</p>
        ) : (
          <ul className="forward-modal__list">
            {targets.map((conv) => {
              const peer =
                conv.participants.find((p) => p._id !== currentUserId) ?? conv.participants[0];
              return (
                <li key={conv._id}>
                  <button
                    type="button"
                    className="forward-modal__item"
                    disabled={isSubmitting}
                    onClick={() => onSelect(conv)}
                  >
                    <Avatar
                      name={peer.name}
                      src={peer.profilePicture}
                      size="sm"
                      isOnline={peer.isOnline}
                      showStatus
                    />
                    <span className="forward-modal__item-meta">
                      <span className="forward-modal__item-name">{peer.name}</span>
                      <span className="forward-modal__item-user">@{peer.username}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};