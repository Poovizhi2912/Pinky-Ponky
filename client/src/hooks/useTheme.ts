import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '../features/chat/types/chat.types';
import {
  getTheme,
  setTheme as applySetTheme,
  THEME_CHANGE_EVENT,
  toggleTheme as applyToggleTheme,
} from '../utils/theme';

export const useTheme = () => {
  const [theme, setThemeState] = useState<ThemeMode>(() => getTheme());

  useEffect(() => {
    const onThemeChange = (event: Event) => {
      const { detail } = event as CustomEvent<ThemeMode>;
      setThemeState(detail);
    };

    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
  }, []);

  const toggleTheme = useCallback(() => applyToggleTheme(), []);
  const setTheme = useCallback((mode: ThemeMode) => applySetTheme(mode), []);

  return { theme, toggleTheme, setTheme };
};