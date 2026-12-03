import type { MessageType } from '../types/chat.types';
import { api } from '../../../services/api';

export interface UploadAttachmentResult {
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
  messageType: Extract<MessageType, 'image' | 'video' | 'file'>;
}

interface UploadResponse {
  success: boolean;
  data: UploadAttachmentResult;
}

export interface UploadAvatarResult {
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export const uploadProfileAvatarRequest = async (file: File): Promise<UploadAvatarResult> => {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await api.post<{ success: boolean; data: UploadAvatarResult }>(
    '/uploads/avatar',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );

  return data.data;
};

export const uploadAttachmentRequest = async (file: File): Promise<UploadAttachmentResult> => {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await api.post<UploadResponse>('/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data.data;
};