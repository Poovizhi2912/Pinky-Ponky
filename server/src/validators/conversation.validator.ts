import { z } from 'zod';

export const createConversationSchema = z.object({
  body: z.object({
    participantId: z.string().trim().min(1, 'participantId is required'),
  }),
});
