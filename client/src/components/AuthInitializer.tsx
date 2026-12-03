import { useEffect } from 'react';
import { initSocketManager } from '../services/socketManager';
import { useAuthStore } from '../stores/authStore';

export const AuthInitializer = () => {
  useEffect(() => {
    void useAuthStore.getState().bootstrap();
    initSocketManager();
  }, []);

  return null;
};