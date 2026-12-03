import type { User } from '../../users/types/user.types';
import type { LoginPayload, RegisterPayload } from '../types/auth.types';
import { api } from '../../../services/api';

interface AuthApiResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
}

interface MeApiResponse {
  success: boolean;
  data: {
    user: User;
  };
}

export type { LoginPayload, RegisterPayload };

export const registerRequest = async (payload: RegisterPayload) => {
  const { data } = await api.post<AuthApiResponse>('/auth/register', payload);
  return data.data;
};

export const loginRequest = async (payload: LoginPayload) => {
  const { data } = await api.post<AuthApiResponse>('/auth/login', payload);
  return data.data;
};

export const logoutRequest = async () => {
  await api.post('/auth/logout');
};

export const getMeRequest = async () => {
  const { data } = await api.get<MeApiResponse>('/auth/me');
  return data.data.user;
};