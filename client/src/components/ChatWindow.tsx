import { useEffect, useRef } from 'react';
import type { Conversation, Message, User } from '../types/chat.types';
import { formatLastSeen } from '../utils/formatTime';
import { Avatar } from './Avatar';
import { LoadingSpinner } from './LoadingSpinner';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import './ChatWindow.scss';

interface ChatWindowProps {
  conversation: Conversation | null;
  messages: Message[];
  currentUserId: string;
  isLoadingMessages?: boolean;
  hasMoreMessages?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
  isPeerTyping?: boolean;
  onSendMessage: (content: string) => void;
  onTyping?: (isTyping: boolean) => void;
  onBackMobile?: () => void;
  onToggleDetails?: () => void;
}

export const ChatWindow = ({
  conversation,
  messages,
  currentUserId,
  isLoadingMessages = false,
  hasMoreMessages = false,
  isLoadingOlder = false,
  onLoadOlder,
  isPeerTyping = false,
  onSendMessage,
  onTyping,
  onBackMobile,
  onToggleDetails,
}: ChatWindowProps) => {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPeerTyping]);

  if (!conversation) {
    return (
      <section className="chat-window chat-window--empty">
        <div className="chat-window__placeholder">
          <div className="chat-window__logo">💬</div>
          <h2>Welcome to Pinky-Ponky</h2>
          <p>Select a conversation from the sidebar or search for someone to start messaging.</p>
        </div>
      </section>
    );
  }

  const peer: User | undefined =
    conversation.participants.find((p) => p._id !== currentUserId) ??
    conversation.participants[0];

  return (
    <section className="chat-window">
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
          {peer && (
            <>
              <Avatar
                name={peer.name}
                src={peer.profilePicture}
                size="sm"
                isOnline={peer.isOnline}
                showStatus
              />
              <div className="chat-window__peer-info">
                <h2 className="chat-window__peer-name">{peer.name}</h2>
                <span className="chat-window__peer-status">
                  {peer.isOnline ? 'Online' : `Last seen ${formatLastSeen(peer.lastSeen)}`}
                </span>
              </div>
            </>
          )}
        </div>

        {onToggleDetails && (
          <button
            type="button"
            className="chat-window__details-btn"
            onClick={onToggleDetails}
            aria-label="Toggle conversation details"
          >
            Info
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
                peerId={peer?._id}
              />
            ))}
          </>
        )}

        {isPeerTyping && <TypingIndicator userName={peer?.name} />}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSend={onSendMessage} onTyping={onTyping} />
    </section>
  );
};
