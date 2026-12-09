import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../../components/Avatar';
import { LoadingSpinner } from '../../../components/LoadingSpinner';
import { formatLastSeen } from '../../../utils/formatTime';
import { MessageBubble } from './MessageBubble';
import { ForwardMessageModal } from './ForwardMessageModal';
import { MessageInput, type OutgoingMessage } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import type { ContactGroup, Conversation, Message, ReplyDraft } from '../types/chat.types';
import {
  getConversationTitle,
  getDirectPeer,
  getParticipantById,
  isGroupConversation,
} from '../utils/conversationDisplay';
import '../../../styles/components/ChatWindow.scss';

interface ChatWindowProps {
  conversation: Conversation | null;
  conversations?: Conversation[];
  contactGroups?: ContactGroup[];
  messages: Message[];
  currentUserId: string;
  isLoadingMessages?: boolean;
  hasMoreMessages?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
  isPeerTyping?: boolean;
  onSendMessage: (payload: OutgoingMessage) => void;
  onTyping?: (isTyping: boolean) => void;
  onDeleteMessage?: (message: Message, scope: 'me' | 'everyone') => void;
  onForwardMessage?: (message: Message, targetConversationId: string) => Promise<void>;
  onForwardMessageToGroup?: (message: Message, groupId: string) => Promise<void>;
  onComposerError?: (message: string) => void;
  onBackMobile?: () => void;
  onToggleDetails?: () => void;
}

export const ChatWindow = ({
  conversation,
  conversations = [],
  contactGroups = [],
  messages,
  currentUserId,
  isLoadingMessages = false,
  hasMoreMessages = false,
  isLoadingOlder = false,
  onLoadOlder,
  isPeerTyping = false,
  onSendMessage,
  onTyping,
  onDeleteMessage,
  onForwardMessage,
  onForwardMessageToGroup,
  onComposerError,
  onBackMobile,
  onToggleDetails,
}: ChatWindowProps) => {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [replyDraft, setReplyDraft] = useState<ReplyDraft | null>(null);
  const [forwardMessage, setForwardMessage] = useState<Message | null>(null);
  const [isForwarding, setIsForwarding] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPeerTyping]);

  useEffect(() => {
    setReplyDraft(null);
    setForwardMessage(null);
  }, [conversation?._id]);

  const scrollToMessage = (messageId: string) => {
    const row = document.getElementById(`message-${messageId}`);
    row?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    if (row) {
      row.classList.add('message-row--highlight');
      window.setTimeout(() => row.classList.remove('message-row--highlight'), 900);
    }
  };

  const handleReply = (message: Message, selectedSnippet?: string) => {
    let snippet = selectedSnippet;
    if (!snippet) {
      if (message.deletedForEveryone) snippet = 'Message';
      else if (message.messageType === 'gif') snippet = 'GIF';
      else if (message.messageType === 'sticker') snippet = 'Sticker';
      else if (message.messageType === 'image') snippet = 'Photo';
      else if (message.messageType === 'video') snippet = 'Video';
      else if (message.messageType === 'file') snippet = message.fileName || 'File';
      else snippet = message.content;
    }

    setReplyDraft({
      messageId: message._id,
      senderId: message.senderId,
      snippet,
      messageType: message.messageType,
    });
  };

  if (!conversation) {
    return (
      <section className="chat-window chat-window--empty">
        <div className="chat-window__placeholder">
          <div className="chat-window__logo">💬</div>
          <h2>Welcome to Pynkx</h2>
          <p>Select a conversation from the sidebar or search for someone to start messaging.</p>
        </div>
      </section>
    );
  }

  const isGroup = isGroupConversation(conversation);
  const peer = getDirectPeer(conversation, currentUserId);
  const title = getConversationTitle(conversation, currentUserId);
  const onlineCount = conversation.participants.filter((p) => p.isOnline).length;

  const isPrivateLogin = sessionStorage.getItem('is_private_login') === '1';

  return (
    <section className={`chat-window${isGroup ? ' chat-window--group' : ''}`}>
      <header className="chat-window__header">
        <div className="chat-window__header-left">
          {onBackMobile && (
            <button
              type="button"
              className="chat-window__back-btn"
              onClick={onBackMobile}
              aria-label="Back to conversations"
            >
              ←
            </button>
          )}
          {isGroup ? (
            <>
              <span className="chat-window__group-avatar" aria-hidden>
                {title.charAt(0).toUpperCase()}
              </span>
              <div className="chat-window__peer-info">
                <div className="chat-window__peer-title-row">
                  <h2 className="chat-window__peer-name">{title}</h2>
                  {isPrivateLogin && (
                    <span className="chat-window__private-badge" title="Private encrypted chat">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span>Private</span>
                    </span>
                  )}
                </div>
                <span className="chat-window__peer-status">
                  {conversation.participants.length} members · End-to-end encrypted
                  {onlineCount > 0 ? ` · ${onlineCount} online` : ''}
                </span>
              </div>
            </>
          ) : (
            peer && (
              <>
                <Avatar
                  name={peer.name}
                  src={peer.profilePicture}
                  size="sm"
                  isOnline={peer.isOnline}
                  showStatus
                />
                <div className="chat-window__peer-info">
                  <div className="chat-window__peer-title-row">
                    <h2 className="chat-window__peer-name">{peer.name}</h2>
                    {isPrivateLogin && (
                      <span className="chat-window__private-badge" title="Private encrypted chat">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Private</span>
                      </span>
                    )}
                  </div>
                  <span className="chat-window__peer-status">
                    {peer.isOnline ? 'Online' : `Last seen ${formatLastSeen(peer.lastSeen)}`}
                  </span>
                </div>
              </>
            )
          )}
        </div>

        {onToggleDetails && (
          <button
            type="button"
            className="chat-window__details-btn"
            onClick={onToggleDetails}
            aria-label={isGroup ? 'Group info and invite' : 'Contact info'}
          >
            {isGroup ? 'Invite' : 'Info'}
          </button>
        )}
      </header>

      <div className="chat-window__messages">
        {isLoadingMessages ? (
          <div className="chat-window__loading">
            <LoadingSpinner label="Loading messages..." />
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-window__no-messages">
            <p>No messages yet. Say hello!</p>
          </div>
        ) : (
          <>
            {hasMoreMessages && onLoadOlder && (
              <div className="chat-window__load-more">
                <button
                  type="button"
                  className="chat-window__load-more-btn"
                  onClick={onLoadOlder}
                  disabled={isLoadingOlder}
                >
                  {isLoadingOlder ? 'Loading...' : 'Load older messages'}
                </button>
              </div>
            )}
            {messages.map((msg) => (
              <MessageBubble
                key={msg._id}
                message={msg}
                isOwn={msg.senderId === currentUserId}
                peerId={isGroup ? undefined : peer?._id}
                senderLabel={
                  isGroup && msg.senderId !== currentUserId
                    ? getParticipantById(conversation, msg.senderId)?.name
                    : undefined
                }
                onReply={handleReply}
                onForward={onForwardMessage ? (msg) => setForwardMessage(msg) : undefined}
                onDelete={onDeleteMessage}
                onScrollToQuoted={scrollToMessage}
              />
            ))}
          </>
        )}

        {isPeerTyping && !isGroup && peer && <TypingIndicator peer={peer} />}
        {isPeerTyping && isGroup && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        onSend={onSendMessage}
        onTyping={onTyping}
        replyTo={replyDraft}
        onCancelReply={() => setReplyDraft(null)}
        onError={onComposerError}
      />

      {forwardMessage && onForwardMessage && conversation && (
        <ForwardMessageModal
          message={forwardMessage}
          conversations={conversations}
          contactGroups={contactGroups}
          currentConversationId={conversation._id}
          currentUserId={currentUserId}
          isSubmitting={isForwarding}
          onClose={() => setForwardMessage(null)}
          onSelect={(target) => {
            void (async () => {
              setIsForwarding(true);
              try {
                await onForwardMessage(forwardMessage, target._id);
                setForwardMessage(null);
              } finally {
                setIsForwarding(false);
              }
            })();
          }}
          onSelectGroup={
            onForwardMessageToGroup
              ? (group) => {
                  void (async () => {
                    setIsForwarding(true);
                    try {
                      await onForwardMessageToGroup(forwardMessage, group._id);
                      setForwardMessage(null);
                    } finally {
                      setIsForwarding(false);
                    }
                  })();
                }
              : undefined
          }
        />
      )}
    </section>
  );
};