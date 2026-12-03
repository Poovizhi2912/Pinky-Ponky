import type { Conversation } from '../types/chat.types';
import { ConversationItem } from './ConversationItem';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import '../../../styles/components/ConversationList.scss';

interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
  activeConversationId: string | null;
  isLoading?: boolean;
  onSelectConversation: (conversation: Conversation) => void;
}

export const ConversationList = ({
  conversations,
  currentUserId,
  activeConversationId,
  isLoading = false,
  onSelectConversation,
}: ConversationListProps) => {
  if (isLoading) {
    return (
      <div className="conversation-list__state">
        <LoadingSpinner label="Loading conversations..." />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="conversation-list__state">
        <p className="conversation-list__empty-title">No conversations yet</p>
        <p className="conversation-list__empty-sub">
          Search for a user above to start chatting.
        </p>
      </div>
    );
  }

  return (
    <div className="conversation-list">
      {conversations.map((conv) => (
        <ConversationItem
          key={conv._id}
          conversation={conv}
          currentUserId={currentUserId}
          isActive={conv._id === activeConversationId}
          onSelect={onSelectConversation}
        />
      ))}
    </div>
  );
};
