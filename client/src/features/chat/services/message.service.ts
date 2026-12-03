import type { Message, SendMessagePayload } from '../types/chat.types';
import { api } from '../../../services/api';

interface MessagesPageResponse {
  success: boolean;
  data: {
    messages: Message[];
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

interface SendMessageResponse {
  success: boolean;
  data: {
    message: Message;
  };
}

export const getMessagesRequest = async (
  conversationId: string,
  page = 1,
  limit = 30,
) => {
  const { data } = await api.get<MessagesPageResponse>(
    `/messages/${encodeURIComponent(conversationId)}`,
    { params: { page, limit } },
  );
  return data.data;
};

export const sendMessageRequest = async (payload: SendMessagePayload): Promise<Message> => {
  const { data } = await api.post<SendMessageResponse>('/messages', payload);
  return data.data.message;
};

export const markConversationReadRequest = async (conversationId: string): Promise<string[]> => {
  const { data } = await api.patch<{ success: boolean; data: { updatedMessageIds: string[] } }>(
    `/messages/${encodeURIComponent(conversationId)}/read`,
  );
  return data.data.updatedMessageIds;
};

export const deleteMessageRequest = async (
  messageId: string,
  scope: 'me' | 'everyone',
): Promise<void> => {
  await api.delete(`/messages/${encodeURIComponent(messageId)}`, { data: { scope } });
};