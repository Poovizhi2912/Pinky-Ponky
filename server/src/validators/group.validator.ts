import { z } from 'zod';

export const createGroupSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Group name is required').max(64),
    memberId: z.string().trim().min(1).optional(),
    memberIds: z.array(z.string().trim().min(1)).optional(),
  }),
});

export const addGroupMemberSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    userId: z.string().trim().min(1, 'userId is required'),
  }),
});

export const updateGroupSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1, 'Group name is required').max(64).optional(),
    profilePicture: z.string().trim().max(500).optional(),
  }),
});
