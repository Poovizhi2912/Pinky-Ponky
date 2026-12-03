import type { Conversation } from '../types/chat.types';
import { api } from '../../../services/api';

interface ConversationsResponse {
  success: boolean;
  data: {
    conversations: Conversation[];
  };
}

interface ConversationResponse {
  success: boolean;
  data: {
    conversation: Conversation;
  };
}

export const getConversationsRequest = async (): Promise<Conversation[]> => {
  const { data } = await api.get<ConversationsResponse>('/conversations');
  return data.data.conversations;
};

export const createOrGetConversationRequest = async (
  participantId: string,
): Promise<Conversation> => {
  const { data } = await api.post<ConversationResponse>('/conversations', { participantId });
  return data.data.conversation;
};

export const contactByUsernameRequest = async (
  username: string,
): Promise<Conversation> => {
  const { data } = await api.post<ConversationResponse>(
    `/conversations/contact/${encodeURIComponent(username)}`,
  );
  return data.data.conversation;
};

export const getConversationByIdRequest = async (id: string): Promise<Conversation> => {
  const { data } = await api.get<ConversationResponse>(`/conversations/${encodeURIComponent(id)}`);
  return data.data.conversation;
};
