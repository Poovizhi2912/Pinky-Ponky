import type { Message, MessageDeliveryStatus } from '../types/chat.types';
import { formatMessageTime } from '../utils/formatTime';
import './MessageBubble.scss';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  peerId?: string;
}

const getDeliveryStatus = (message: Message, peerId?: string): MessageDeliveryStatus => {
  if (peerId && message.readBy.includes(peerId)) return 'read';
  if (peerId && message.deliveredTo.includes(peerId)) return 'delivered';
  return 'sent';
};

export const MessageBubble = ({ message, isOwn, peerId }: MessageBubbleProps) => {
  const status = isOwn ? getDeliveryStatus(message, peerId) : null;

  return (
    <div className={`message-row ${isOwn ? 'message-row--own' : 'message-row--peer'}`}>
      <div className={`message-bubble ${isOwn ? 'message-bubble--own' : 'message-bubble--peer'}`}>
        <p className="message-bubble__content">{message.content}</p>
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
      </div>
    </div>
  );
};
