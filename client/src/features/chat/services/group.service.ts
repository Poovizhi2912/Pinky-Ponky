import type { ContactGroup } from '../types/chat.types';
import { api } from '../../../services/api';

interface GroupsResponse {
  success: boolean;
  data: {
    groups: ContactGroup[];
  };
}

interface GroupResponse {
  success: boolean;
  data: {
    group: ContactGroup;
  };
}

export const getGroupsRequest = async (): Promise<ContactGroup[]> => {
  const { data } = await api.get<GroupsResponse>('/groups');
  return data.data.groups;
};

export const createGroupRequest = async (
  name: string,
  memberIds: string[] = [],
): Promise<ContactGroup> => {
  const unique = [...new Set(memberIds.filter(Boolean))];
  const body: { name: string; memberId?: string; memberIds?: string[] } = { name };
  if (unique.length === 1) body.memberId = unique[0];
  else if (unique.length > 1) body.memberIds = unique;
  const { data } = await api.post<GroupResponse>('/groups', body);
  return data.data.group;
};

export const addGroupMemberRequest = async (
  groupId: string,
  userId: string,
): Promise<ContactGroup> => {
  const { data } = await api.post<GroupResponse>(`/groups/${encodeURIComponent(groupId)}/members`, {
    userId,
  });
  return data.data.group;
};

export const updateGroupRequest = async (
  groupId: string,
  payload: { name?: string; profilePicture?: string },
): Promise<ContactGroup> => {
  const { data } = await api.patch<GroupResponse>(
    `/groups/${encodeURIComponent(groupId)}`,
    payload,
  );
  return data.data.group;
};

export const exitGroupRequest = async (groupId: string): Promise<void> => {
  await api.post(`/groups/${encodeURIComponent(groupId)}/exit`);
};
