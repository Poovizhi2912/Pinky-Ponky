import { Response } from 'express';
import * as groupService from '../services/group.service';
import { AuthenticatedRequest } from '../types/auth.types';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const getGroups = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const groups = await groupService.listGroupsForUser(req.user.id);
  res.status(200).json({ success: true, data: { groups } });
});

export const createGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const group = await groupService.createGroup(
    req.user.id,
    req.body.name,
    req.body.memberId,
    req.body.memberIds,
  );
  res.status(201).json({ success: true, data: { group } });
});

export const addGroupMember = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const group = await groupService.addMemberToGroup(
    String(req.params.id || ''),
    req.user.id,
    req.body.userId,
  );
  res.status(200).json({ success: true, data: { group } });
});

export const updateGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const group = await groupService.updateGroup(
    String(req.params.id || ''),
    req.user.id,
    req.body,
  );
  res.status(200).json({ success: true, data: { group } });
});

export const exitGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  await groupService.exitGroup(String(req.params.id || ''), req.user.id);
  res.status(200).json({ success: true, message: 'Exited group successfully.' });
});
