/**
 * Safely parses YouTube / Vimeo / direct MP4 URLs into embeddable preview URLs.
 * Rejects non-HTTP(S) schemes and arbitrary iframe origins to prevent XSS.
 */
export function getSafeVideoEmbed(rawUrl: string | null | undefined): {
  type: 'youtube' | 'vimeo' | 'video';
  embedUrl: string;
} | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

  // YouTube (watch, youtu.be, shorts, embed)
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
        };
      }
    }
    const shortsMatch = parsed.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/);
    if (shortsMatch?.[1]) {
      return {
        type: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}?autoplay=1&rel=0`,
      };
    }
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return {
        type: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(?:video\/)?(\d{6,12})/);
    if (match?.[1]) {
      return {
        type: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}?autoplay=1`,
      };
    }
  }

  // Direct video file over HTTPS
  if (parsed.protocol === 'https:' && /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      type: 'video',
      embedUrl: parsed.toString(),
    };
  }

  return null;
}

export function extractYouTubeThumbnail(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const embed = getSafeVideoEmbed(rawUrl);
  if (!embed || embed.type !== 'youtube') return null;
  const match = embed.embedUrl.match(/\/embed\/([A-Za-z0-9_-]{11})/);
  return match?.[1] ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
}
