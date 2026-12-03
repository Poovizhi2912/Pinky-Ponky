import { useEffect, useState, type RefObject } from 'react';
import { EMOJI_LIST } from '../data/emojis';
import { SAMPLE_GIFS, searchGifs, type GifItem } from '../data/sampleGifs';
import { STICKER_PACK } from '../data/stickers';
import '../../../styles/components/ComposerPickers.scss';

export type ComposerPickerTab = 'emoji' | 'gif' | 'sticker';

interface ComposerPickersProps {
  activeTab: ComposerPickerTab | null;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  onPickEmoji: (emoji: string) => void;
  onPickGif: (gif: GifItem) => void;
  onPickSticker: (emoji: string) => void;
}

export const ComposerPickers = ({
  activeTab,
  onClose,
  anchorRef,
  onPickEmoji,
  onPickGif,
  onPickSticker,
}: ComposerPickersProps) => {
  const [gifQuery, setGifQuery] = useState('');
  const [gifs, setGifs] = useState<GifItem[]>(SAMPLE_GIFS);
  const [isLoadingGifs, setIsLoadingGifs] = useState(false);

  useEffect(() => {
    if (activeTab !== 'gif') return;
    setIsLoadingGifs(true);
    const timer = window.setTimeout(() => {
      void searchGifs(gifQuery)
        .then(setGifs)
        .finally(() => setIsLoadingGifs(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [activeTab, gifQuery]);

  useEffect(() => {
    if (!activeTab) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (anchorRef.current?.contains(target)) return;
      const panel = document.getElementById('composer-picker-panel');
      if (panel?.contains(target)) return;
      onClose();
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [activeTab, anchorRef, onClose]);

  if (!activeTab) return null;

  return (
    <div id="composer-picker-panel" className="composer-picker" role="dialog" aria-label="Message attachments">
      {activeTab === 'emoji' && (
        <div className="composer-picker__emoji-grid">
          {EMOJI_LIST.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="composer-picker__emoji-btn"
              onClick={() => onPickEmoji(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'gif' && (
        <div className="composer-picker__gif">
          <input
            className="composer-picker__search"
            placeholder="Search GIFs..."
            value={gifQuery}
            onChange={(e) => setGifQuery(e.target.value)}
          />
          {isLoadingGifs ? (
            <p className="composer-picker__hint">Loading GIFs...</p>
          ) : (
            <div className="composer-picker__gif-grid">
              {gifs.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  className="composer-picker__gif-btn"
                  onClick={() => onPickGif(gif)}
                  title={gif.title}
                >
                  <img src={gif.preview} alt={gif.title} loading="lazy" />
                </button>
              ))}
            </div>
          )}
          {!import.meta.env.VITE_GIPHY_API_KEY && (
            <p className="composer-picker__hint">Add VITE_GIPHY_API_KEY for full GIF search.</p>
          )}
        </div>
      )}

      {activeTab === 'sticker' && (
        <div className="composer-picker__sticker-grid">
          {STICKER_PACK.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              className="composer-picker__sticker-btn"
              title={sticker.label}
              onClick={() => onPickSticker(sticker.emoji)}
            >
              <span className="composer-picker__sticker-emoji" aria-hidden>
                {sticker.emoji}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};