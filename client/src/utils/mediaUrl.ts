import { SOCKET_URL } from '../config/env';

/** Turn stored attachment paths into absolute URLs for `<img>` / `<video>` / downloads. */
export const resolveMediaUrl = (content: string): string => {
  const value = content.trim();
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }
  if (value.startsWith('/')) {
    return `${SOCKET_URL}${value}`;
  }
  return value;
};