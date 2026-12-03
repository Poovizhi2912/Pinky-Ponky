import type { ThemeMode } from '../features/chat/types/chat.types';

const STORAGE_KEY = 'pinky-ponky-theme';

export const THEME_CHANGE_EVENT = 'pinky-ponky-theme-change';

const readStoredTheme = (): ThemeMode | null => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return null;
};

export const resolveInitialTheme = (): ThemeMode => {
  const stored = readStoredTheme();
  if (stored) {
    return stored;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

let currentTheme: ThemeMode = resolveInitialTheme();

export const getTheme = (): ThemeMode => currentTheme;

export const applyTheme = (mode: ThemeMode): void => {
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem(STORAGE_KEY, mode);
};

export const setTheme = (mode: ThemeMode): void => {
  if (mode === currentTheme) {
    return;
  }
  currentTheme = mode;
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: mode }));
};

export const toggleTheme = (): void => {
  setTheme(currentTheme === 'light' ? 'dark' : 'light');
};

/** Call once before React mounts so the first paint matches the saved theme. */
export const initTheme = (): void => {
  currentTheme = resolveInitialTheme();
  applyTheme(currentTheme);
};