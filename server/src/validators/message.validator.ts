import { z } from 'zod';

const messageTypeSchema = z.enum(['text', 'image', 'video', 'file', 'gif', 'sticker']);

const replyToSchema = z
  .object({
    messageId: z.string().trim().min(1),
    senderId: z.string().trim().min(1),
    snippet: z.string().trim().min(1).max(500),
    messageType: messageTypeSchema.optional(),
  })
  .optional();

export const sendMessageSchema = z.object({
  body: z.object({
    conversationId: z.string().trim().min(1, 'conversationId is required'),
    content: z.string().trim().min(1, 'Message content cannot be empty').max(4000),
    messageType: messageTypeSchema.optional(),
    clientTempId: z.string().trim().optional(),
    fileName: z.string().trim().max(255).optional(),
    mimeType: z.string().trim().max(120).optional(),
    replyTo: replyToSchema,
  }),
});

export const deleteMessageSchema = z.object({
  body: z.object({
    scope: z.enum(['me', 'everyone']),
  }),
});
