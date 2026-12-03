import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config/env';
import { useAuthStore } from '../stores/authStore';
import { useSocketStore } from '../stores/socketStore';

let socketInstance: Socket | null = null;
let authUnsubscribe: (() => void) | null = null;

const setConnectionState = (socket: Socket | null, isConnected: boolean) => {
  const { setSocket, setConnected } = useSocketStore.getState();
  setSocket(socket);
  setConnected(isConnected);
};

const disconnect = () => {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
  setConnectionState(null, false);
};

const connect = (token: string) => {
  disconnect();

  const socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    setConnectionState(socket, true);
  });

  socket.on('disconnect', () => {
    useSocketStore.getState().setConnected(false);
  });

  socketInstance = socket;
  setConnectionState(socket, socket.connected);
};

const syncSocketWithAuth = () => {
  const { user, token } = useAuthStore.getState();
  const isAuthenticated = Boolean(user && token);

  if (isAuthenticated && token) {
    if (!socketInstance) {
      connect(token);
      return;
    }
    const currentToken = (socketInstance.auth as { token?: string } | undefined)?.token;
    if (currentToken !== token) {
      connect(token);
    }
    return;
  }

  disconnect();
};

export const getSocket = (): Socket | null => socketInstance;

export const initSocketManager = () => {
  if (authUnsubscribe) {
    return;
  }

  authUnsubscribe = useAuthStore.subscribe(() => {
    syncSocketWithAuth();
  });

  syncSocketWithAuth();
};

export const disposeSocketManager = () => {
  authUnsubscribe?.();
  authUnsubscribe = null;
  disconnect();
};