import { areDesktopNotificationsEnabled } from './notificationPreferences';

export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  return Notification.requestPermission();
};

const previewForBody = (content: string, messageType: string): string => {
  if (messageType === 'gif') return 'GIF';
  if (messageType === 'sticker') return 'Sticker';
  if (messageType === 'image') return 'Photo';
  if (messageType === 'video') return 'Video';
  if (messageType === 'file') return 'File';
  const trimmed = content.trim();
  return trimmed.length > 120 ? `${trimmed.slice(0, 117)}...` : trimmed;
};

export const showDesktopNotification = (
  title: string,
  options?: { body?: string; tag?: string; onClick?: () => void },
): void => {
  if (!areDesktopNotificationsEnabled()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  if (!document.hidden) return;

  const notification = new Notification(title, {
    body: options?.body,
    tag: options?.tag,
    icon: '/icons.svg',
  });

  notification.onclick = () => {
    window.focus();
    options?.onClick?.();
    notification.close();
  };
};

export const notifyNewMessage = (
  senderName: string,
  content: string,
  messageType: string,
  conversationId: string,
  onOpenConversation: (conversationId: string) => void,
): void => {
  showDesktopNotification(senderName, {
    body: previewForBody(content, messageType),
    tag: `conv-${conversationId}`,
    onClick: () => onOpenConversation(conversationId),
  });
};