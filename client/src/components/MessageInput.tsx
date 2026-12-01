import { useState, type FormEvent, type KeyboardEvent } from 'react';
import './MessageInput.scss';

interface MessageInputProps {
  onSend: (content: string) => void;
  onTyping?: (isTyping: boolean) => void;
  disabled?: boolean;
}

export const MessageInput = ({ onSend, onTyping, disabled = false }: MessageInputProps) => {
  const [text, setText] = useState('');

  const submitMessage = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
    onTyping?.(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const handleChange = (value: string) => {
    setText(value);
    onTyping?.(value.trim().length > 0);
  };

  return (
    <form className="message-input" onSubmit={handleSubmit}>
      <textarea
        className="message-input__field"
        rows={1}
        placeholder="Type a message..."
        value={text}
        disabled={disabled}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button
        type="submit"
        className="message-input__send"
        disabled={disabled || text.trim().length === 0}
        aria-label="Send message"
      >
        Send
      </button>
    </form>
  );
};
