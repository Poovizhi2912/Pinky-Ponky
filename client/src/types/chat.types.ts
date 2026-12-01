export type ThemeMode = 'light' | 'dark';

export type MessageDeliveryStatus = 'sent' | 'delivered' | 'read';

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
  messageType: 'text' | 'image' | 'file';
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
