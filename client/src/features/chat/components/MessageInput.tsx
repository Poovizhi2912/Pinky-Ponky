import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { GifItem } from '../data/sampleGifs';
import { uploadAttachmentRequest } from '../services/upload.service';
import type { MessageType, ReplyDraft } from '../types/chat.types';
import { ComposerPickers, type ComposerPickerTab } from './ComposerPickers';
import '../../../styles/components/MessageInput.scss';

export interface OutgoingMessage {
  content: string;
  messageType?: MessageType;
  fileName?: string;
  mimeType?: string;
  replyTo?: ReplyDraft;
}

interface MessageInputProps {
  onSend: (payload: OutgoingMessage) => void;
  onTyping?: (isTyping: boolean) => void;
  disabled?: boolean;
  replyTo?: ReplyDraft | null;
  onCancelReply?: () => void;
  onError?: (message: string) => void;
}

export const MessageInput = ({
  onSend,
  onTyping,
  disabled = false,
  replyTo,
  onCancelReply,
  onError,
}: MessageInputProps) => {
  const [text, setText] = useState('');
  const [activePicker, setActivePicker] = useState<ComposerPickerTab | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const composerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submitMessage = (override?: Partial<OutgoingMessage>) => {
    const content = override?.content ?? text.trim();
    const messageType = override?.messageType ?? 'text';
    if (!content || disabled) return;

    onSend({
      content,
      messageType,
      replyTo: replyTo ?? undefined,
    });
    setText('');
    onTyping?.(false);
    onCancelReply?.();
    setActivePicker(null);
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

  const togglePicker = (tab: ComposerPickerTab) => {
    setActivePicker((prev) => (prev === tab ? null : tab));
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file || disabled || isUploading) return;
    setIsUploading(true);
    try {
      const uploaded = await uploadAttachmentRequest(file);
      onSend({
        content: uploaded.url,
        messageType: uploaded.messageType,
        fileName: uploaded.fileName,
        mimeType: uploaded.mimeType,
        replyTo: replyTo ?? undefined,
      });
      onCancelReply?.();
      setActivePicker(null);
    } catch {
      onError?.('Failed to upload file. Check size (max 25 MB) and file type.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const inputDisabled = disabled || isUploading;

  return (
    <div className="message-input-wrap" ref={composerRef}>
      {replyTo && (
        <div className="message-input__reply-preview">
          <div className="message-input__reply-text">
            <span className="message-input__reply-label">Replying to</span>
            <p>{replyTo.snippet}</p>
          </div>
          {onCancelReply && (
            <button
              type="button"
              className="message-input__reply-clear"
              onClick={onCancelReply}
              aria-label="Cancel reply"
            >
              ×
            </button>
          )}
        </div>
      )}

      <ComposerPickers
        activeTab={activePicker}
        onClose={() => setActivePicker(null)}
        anchorRef={composerRef}
        onPickEmoji={(emoji) => setText((prev) => prev + emoji)}
        onPickGif={(gif: GifItem) => submitMessage({ content: gif.url, messageType: 'gif' })}
        onPickSticker={(emoji) => submitMessage({ content: emoji, messageType: 'sticker' })}
      />

      <form className="message-input" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          className="message-input__file-input"
          accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.xls,.xlsx"
          onChange={(e) => void handleFilePick(e.target.files?.[0])}
        />
        <div className="message-input__tools">
          <button
            type="button"
            className="message-input__tool message-input__tool--image"
            onClick={() => fileInputRef.current?.click()}
            disabled={inputDisabled}
            aria-label="Attach image, video, or file"
            title="Attach image, video, or file"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" ry="3" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
          </button>
          <button
            type="button"
            className={`message-input__tool ${activePicker === 'emoji' ? 'message-input__tool--active' : ''}`}
            onClick={() => togglePicker('emoji')}
            aria-label="Emoji"
          >
            😊
          </button>
          <button
            type="button"
            className={`message-input__tool ${activePicker === 'gif' ? 'message-input__tool--active' : ''}`}
            onClick={() => togglePicker('gif')}
            aria-label="GIF"
          >
            GIF
          </button>
          <button
            type="button"
            className={`message-input__tool ${activePicker === 'sticker' ? 'message-input__tool--active' : ''}`}
            onClick={() => togglePicker('sticker')}
            aria-label="Stickers"
          >
            🩷
          </button>
        </div>
        <textarea
          className="message-input__field"
          rows={1}
          placeholder="Type a message..."
          value={text}
          disabled={inputDisabled}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="message-input__send"
          disabled={inputDisabled || text.trim().length === 0}
          aria-label="Send message"
        >
          {isUploading ? (
            '...'
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          )}
        </button>
      </form>
    </div>
  );
};