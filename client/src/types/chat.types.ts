export type ThemeMode = 'light' | 'dark';

export type MessageDeliveryStatus = 'sent' | 'delivered' | 'read';

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'gif' | 'sticker';

export interface MessageReplyTo {
  messageId: string;
  senderId: string;
  snippet: string;
  messageType?: MessageType;
}

export interface User {
  _id: string;
  name: string;
  username: string;
  email?: string;
  profilePicture?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen: string;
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

export interface Conversation {
  _id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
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