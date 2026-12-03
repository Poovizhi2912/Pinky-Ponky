import { create } from 'zustand';
import {
  getMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
} from '../features/auth/services/auth.service';
import type { LoginPayload, RegisterPayload } from '../features/auth/types/auth.types';
import type { User } from '../features/users/types/user.types';
import { TOKEN_STORAGE_KEY } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  bootstrap: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem(TOKEN_STORAGE_KEY),
  isLoading: Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),

  bootstrap: async () => {
    const token = get().token;
    if (!token) {
      set({ isLoading: false });
      return;
    }

    try {
      const currentUser = await getMeRequest();
      set({ user: currentUser, isLoading: false });
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      set({ token: null, user: null, isLoading: false });
    }
  },

  login: async (payload) => {
    const result = await loginRequest(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    set({ token: result.token, user: result.user });
  },

  register: async (payload) => {
    const result = await registerRequest(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
    set({ token: result.token, user: result.user });
  },

  logout: async () => {
    const { token } = get();
    try {
      if (token) {
        await logoutRequest();
      }
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      set({ token: null, user: null });
    }
  },

  setUser: (user) => set({ user }),
}));

export const useAuth = () => {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isLoading = useAuthStore((s) => s.isLoading);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const logout = useAuthStore((s) => s.logout);
  const setUser = useAuthStore((s) => s.setUser);

  return {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    login,
    register,
    logout,
    setUser,
  };
};