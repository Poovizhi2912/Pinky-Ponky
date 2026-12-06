import { z } from 'zod';

export const createConversationSchema = z.object({
  body: z.object({
    participantId: z.string().trim().min(1, 'participantId is required'),
  }),
});

export const createGroupSchema = z.object({
  body: z.object({
    groupName: z.string().trim().min(2, 'Group name must be at least 2 characters').max(80),
    participantIds: z.array(z.string().trim().min(1)).min(1, 'Select at least 1 member'),
    groupAvatar: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  }),
});

export const updateGroupSchema = z.object({
  body: z.object({
    groupName: z.string().trim().min(2, 'Group name must be at least 2 characters').max(80).optional(),
    groupAvatar: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  }),
});

export const addGroupMembersSchema = z.object({
  body: z.object({
    participantIds: z.array(z.string().trim().min(1)).min(1, 'Select at least 1 member to add'),
  }),
});
