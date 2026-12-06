import type { User } from '../../users/types/user.types';

export type { User };

export type ThemeMode = 'light' | 'dark';

export type MessageDeliveryStatus = 'sent' | 'delivered' | 'read';

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'gif' | 'sticker';

export interface MessageReplyTo {
  messageId: string;
  senderId: string;
  snippet: string;
  messageType?: MessageType;
}

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType: MessageType;
  fileName?: string;
  mimeType?: string;
  replyTo?: MessageReplyTo;
  deletedForEveryone?: boolean;
  deliveredTo: string[];
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export type ConversationType = 'direct' | 'group';

export interface Conversation {
  _id: string;
  type?: ConversationType;
  name?: string;
  groupId?: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
}

export interface ContactGroup {
  _id: string;
  name: string;
  profilePicture?: string;
  createdBy: string;
  conversationId?: string;
  members: User[];
  updatedAt: string;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface SendMessagePayload {
  conversationId: string;
  content: string;
  messageType?: MessageType;
  fileName?: string;
  mimeType?: string;
  clientTempId?: string;
  replyTo?: MessageReplyTo;
}

export interface ReplyDraft {
  messageId: string;
  senderId: string;
  snippet: string;
  messageType?: MessageType;
}