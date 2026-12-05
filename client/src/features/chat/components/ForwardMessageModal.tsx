import type { ContactGroup, Conversation, Message } from '../types/chat.types';
import { Avatar } from '../../../components/Avatar';
import '../../../styles/components/ForwardMessageModal.scss';

interface ForwardMessageModalProps {
  message: Message;
  conversations: Conversation[];
  contactGroups: ContactGroup[];
  currentConversationId: string;
  currentUserId: string;
  isSubmitting: boolean;
  onSelect: (conversation: Conversation) => void;
  onSelectGroup?: (group: ContactGroup) => void;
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
  contactGroups,
  currentConversationId,
  currentUserId,
  isSubmitting,
  onSelect,
  onSelectGroup,
  onClose,
}: ForwardMessageModalProps) => {
  const targets = conversations.filter((c) => c._id !== currentConversationId);
  const shareableGroups = contactGroups.filter((group) =>
    group.members.some((m) => m._id !== currentUserId),
  );
  const empty = targets.length === 0 && shareableGroups.length === 0;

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
        {empty ? (
          <p className="forward-modal__empty">
            No chats or groups yet. Start a chat or create a group first.
          </p>
        ) : (
          <div className="forward-modal__sections">
            {shareableGroups.length > 0 && onSelectGroup && (
              <section className="forward-modal__section">
                <h3 className="forward-modal__section-title">Groups</h3>
                <p className="forward-modal__section-hint">Post once in the group chat</p>
                <ul className="forward-modal__list">
                  {shareableGroups.map((group) => {
                    const memberCount = group.members.filter((m) => m._id !== currentUserId).length;
                    return (
                      <li key={group._id}>
                        <button
                          type="button"
                          className="forward-modal__item forward-modal__item--group"
                          disabled={isSubmitting}
                          onClick={() => onSelectGroup(group)}
                        >
                          <span className="forward-modal__group-icon" aria-hidden>
                            #
                          </span>
                          <span className="forward-modal__item-meta">
                            <span className="forward-modal__item-name">{group.name}</span>
                            <span className="forward-modal__item-user">
                              {memberCount} {memberCount === 1 ? 'person' : 'people'}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {targets.length > 0 && (
              <section className="forward-modal__section">
                <h3 className="forward-modal__section-title">Chats</h3>
                <ul className="forward-modal__list">
                  {targets.map((conv) => {
                    const peer =
                      conv.participants.find((p) => p._id !== currentUserId) ??
                      conv.participants[0];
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
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};