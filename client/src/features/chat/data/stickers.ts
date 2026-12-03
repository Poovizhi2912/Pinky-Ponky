export interface StickerItem {
  id: string;
  label: string;
  emoji: string;
}

/** Unicode emoji stickers (no third-party CDN — avoids browser tracking prevention). */
export const STICKER_PACK: StickerItem[] = [
  { id: 'grin', label: 'Grin', emoji: '😀' },
  { id: 'heart-eyes', label: 'Heart eyes', emoji: '😍' },
  { id: 'rofl', label: 'ROFL', emoji: '🤣' },
  { id: 'cry', label: 'Cry', emoji: '😭' },
  { id: 'angry', label: 'Angry', emoji: '😠' },
  { id: 'thumbs-up', label: 'Thumbs up', emoji: '👍' },
  { id: 'thumbs-down', label: 'Thumbs down', emoji: '👎' },
  { id: 'party', label: 'Party', emoji: '🎉' },
  { id: 'heart', label: 'Heart', emoji: '❤️' },
  { id: 'fire', label: 'Fire', emoji: '🔥' },
  { id: 'thanks', label: 'Thanks', emoji: '🙏' },
  { id: 'handshake', label: 'Handshake', emoji: '🤝' },
  { id: 'cool', label: 'Cool', emoji: '😎' },
  { id: 'think', label: 'Think', emoji: '🤔' },
  { id: 'yum', label: 'Yum', emoji: '😋' },
  { id: 'love', label: 'Love', emoji: '🥰' },
];