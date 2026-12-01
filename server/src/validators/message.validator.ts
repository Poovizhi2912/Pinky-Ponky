import { z } from 'zod';

export const sendMessageSchema = z.object({
  body: z.object({
    conversationId: z.string().trim().min(1, 'conversationId is required'),
    content: z.string().trim().min(1, 'Message content cannot be empty').max(4000),
    messageType: z.enum(['text', 'image', 'file']).optional(),
    clientTempId: z.string().trim().optional(),
  }),
});
