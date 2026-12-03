import { useEffect, useRef, useState } from 'react';
import type { Message, MessageDeliveryStatus } from '../types/chat.types';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { formatMessageTime } from '../../../utils/formatTime';
import '../../../styles/components/MessageBubble.scss';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  peerId?: string;
  onReply?: (message: Message, selectedSnippet?: string) => void;
  onDelete?: (message: Message, scope: 'me' | 'everyone') => void;
  onScrollToQuoted?: (messageId: string) => void;
}

const getDeliveryStatus = (message: Message, peerId?: string): MessageDeliveryStatus => {
  if (peerId && message.readBy.includes(peerId)) return 'read';
  if (peerId && message.deliveredTo.includes(peerId)) return 'delivered';
  return 'sent';
};

const DELETE_FOR_EVERYONE_MAX_MS = 24 * 60 * 60 * 1000;

export const MessageBubble = ({
  message,
  isOwn,
  peerId,
  onReply,
  onDelete,
  onScrollToQuoted,
}: MessageBubbleProps) => {
  const status = isOwn ? getDeliveryStatus(message, peerId) : null;
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canDeleteForEveryone =
    isOwn &&
    !message.deletedForEveryone &&
    Date.now() - new Date(message.createdAt).getTime() < DELETE_FOR_EVERYONE_MAX_MS;

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  const getSelectedSnippet = (): string | undefined => {
    const selection = window.getSelection()?.toString().trim();
    if (!selection) return undefined;
    if (!bubbleRef.current?.contains(window.getSelection()?.anchorNode ?? null)) return undefined;
    return selection;
  };

  const handleReply = () => {
    const snippet = getSelectedSnippet() || message.content || 'Message';
    onReply?.(message, snippet);
    setMenuOpen(false);
  };

  const renderBody = () => {
    if (message.deletedForEveryone) {
      return (
        <p className="message-bubble__content message-bubble__content--deleted">
          This message was deleted
        </p>
      );
    }

    if (message.messageType === 'gif' || message.messageType === 'image') {
      const src = resolveMediaUrl(message.content);
      return (
        <a href={src} target="_blank" rel="noopener noreferrer" className="message-bubble__media-link">
          <img
            className="message-bubble__media"
            src={src}
            alt={message.messageType === 'gif' ? 'GIF' : 'Image'}
            loading="lazy"
          />
        </a>
      );
    }

    if (message.messageType === 'video') {
      const src = resolveMediaUrl(message.content);
      return (
        <video className="message-bubble__video" src={src} controls playsInline preload="metadata">
          <track kind="captions" />
        </video>
      );
    }

    if (message.messageType === 'file') {
      const href = resolveMediaUrl(message.content);
      const label = message.fileName || 'Download file';
      return (
        <a className="message-bubble__file" href={href} target="_blank" rel="noopener noreferrer" download>
          <span className="message-bubble__file-icon" aria-hidden>
            📄
          </span>
          <span className="message-bubble__file-name">{label}</span>
        </a>
      );
    }

    if (message.messageType === 'sticker') {
      if (message.content.startsWith('http://') || message.content.startsWith('https://')) {
        return (
          <img
            className="message-bubble__sticker"
            src={message.content}
            alt="Sticker"
            loading="lazy"
          />
        );
      }
      return (
        <span className="message-bubble__sticker-emoji" role="img" aria-label="Sticker">
          {message.content}
        </span>
      );
    }

    return <p className="message-bubble__content">{message.content}</p>;
  };

  return (
    <div
      className={`message-row ${isOwn ? 'message-row--own' : 'message-row--peer'}`}
      id={`message-${message._id}`}
    >
      <div
        ref={bubbleRef}
        className={`message-bubble ${isOwn ? 'message-bubble--own' : 'message-bubble--peer'}`}
        onContextMenu={(e) => {
          if (!onReply && !onDelete) return;
          e.preventDefault();
          setMenuOpen(true);
        }}
      >
        {message.replyTo && !message.deletedForEveryone && (
          <button
            type="button"
            className="message-bubble__quote"
            onClick={() => onScrollToQuoted?.(message.replyTo!.messageId)}
          >
            <span className="message-bubble__quote-snippet">{message.replyTo.snippet}</span>
          </button>
        )}

        {renderBody()}

        <div className="message-bubble__meta">
          <span className="message-bubble__time">{formatMessageTime(message.createdAt)}</span>
          {status && (
            <span
              className={`message-bubble__status message-bubble__status--${status}`}
              aria-label={`Message ${status}`}
            >
              {status === 'sent' ? '✓' : '✓✓'}
            </span>
          )}
        </div>

        {(onReply || onDelete) && (
          <button
            type="button"
            className="message-bubble__menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Message options"
          >
            ⋮
          </button>
        )}

        {menuOpen && (
          <div ref={menuRef} className="message-bubble__menu" role="menu">
            {onReply && (
              <button type="button" role="menuitem" onClick={handleReply}>
                Reply
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDelete(message, 'me');
                  setMenuOpen(false);
                }}
              >
                Delete for me
              </button>
            )}
            {onDelete && canDeleteForEveryone && (
              <button
                type="button"
                role="menuitem"
                className="message-bubble__menu-danger"
                onClick={() => {
                  onDelete(message, 'everyone');
                  setMenuOpen(false);
                }}
              >
                Delete for everyone
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};