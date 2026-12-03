export interface GifItem {
  id: string;
  url: string;
  preview: string;
  title: string;
}

const giphy = (id: string, title: string): GifItem => {
  const url = `https://media.giphy.com/media/${id}/giphy.gif`;
  const preview = `https://media.giphy.com/media/${id}/200w.gif`;
  return { id, title, url, preview };
};

export const SAMPLE_GIFS: GifItem[] = [
  giphy('3ohs7GYO3C6Cvu88Ew', 'Wave'),
  giphy('111ebonMs90YLu', 'Thumbs up'),
  giphy('l0MYC0LajaoPoHCWg', 'Celebrate'),
  giphy('13GIgrEncDNwRi', 'LOL'),
  giphy('l3q2K5jinAlChoCLS', 'OK'),
  giphy('7rj7ZdtrMAF24', 'Clap'),
];

export const searchGifs = async (query: string): Promise<GifItem[]> => {
  const trimmed = query.trim().toLowerCase();
  const key = import.meta.env.VITE_GIPHY_API_KEY?.trim();

  if (!key) {
    if (!trimmed) return SAMPLE_GIFS;
    return SAMPLE_GIFS.filter((g) => g.title.toLowerCase().includes(trimmed));
  }

  const q = trimmed || 'hello';
  const res = await fetch(
    `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&limit=24&rating=g`,
  );
  if (!res.ok) {
    return SAMPLE_GIFS;
  }

  const json = (await res.json()) as {
    data?: Array<{
      id: string;
      title: string;
      images: { original: { url: string }; fixed_width_small: { url: string } };
    }>;
  };

  const items = json.data ?? [];
  return items.map((item) => ({
    id: item.id,
    title: item.title || 'GIF',
    url: item.images.original.url,
    preview: item.images.fixed_width_small?.url || item.images.original.url,
  }));
};