const YOUTUBE_BASE = 'https://www.googleapis.com/youtube/v3';
const CACHE_PREFIX = 'yt3-';
const CACHE_TTL = 24 * 60 * 60 * 1000;
const ERROR_CACHE_TTL = 2 * 60 * 60 * 1000;

export interface YoutubeReviewResult {
  videoId: string;
  title: string;
  thumbnail: string;
  channelName: string;
  publishedAt: string;
  viewCount?: number;
}

let youtubeApiKey: string | null = import.meta.env.VITE_YOUTUBE_API_KEY || null;

export function hasYoutubeKey(): boolean { return !!youtubeApiKey; }

interface YtCacheEntry {
  timestamp: number;
  ttl?: number;
  data: string | null;
}

function setCache(key: string, videoId: string | null, ttl?: number) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify({
      timestamp: Date.now(),
      ttl: ttl || CACHE_TTL,
      data: videoId,
    }));
  } catch { /* silent */ }
}

function getCache(key: string): string | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const entry: YtCacheEntry = JSON.parse(raw);
    const ttl = entry.ttl || CACHE_TTL;
    if (Date.now() - entry.timestamp > ttl) return null;
    return entry.data;
  } catch { return null; }
}

function normalizeString(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildQuery(title: string, year?: number, contentType?: string): string {
  let q = `"${title}"`;
  if (year) q += ` ${year}`;
  q += ' official trailer teaser';
  return q;
}

function matchesMovie(videoTitle: string, movieTitle: string): boolean {
  const vt = videoTitle.toLowerCase();
  const mt = movieTitle.toLowerCase();

  if (vt.includes(mt)) return true;

  const nvt = normalizeString(vt);
  const nmt = normalizeString(mt);
  if (nvt.includes(nmt)) return true;

  const words = mt.split(/\s+/).filter(w => w.length > 3);
  if (words.length === 0) return false;

  let matchCount = 0;
  for (const word of words) {
    const nw = normalizeString(word);
    if (!nw) continue;
    if (vt.includes(word) || nvt.includes(nw)) {
      matchCount++;
      if (matchCount >= 2) return true;
    }
  }

  return false;
}

export async function searchYoutubeTrailer(
  tmdbId: number,
  title: string,
  year?: number,
  contentType?: 'movie' | 'series'
): Promise<string | null> {
  if (!youtubeApiKey) return null;

  const cacheKey = `${tmdbId}-${contentType || 'movie'}`;
  const cached = getCache(cacheKey);
  if (cached !== null) return cached;

  try {
    const query = buildQuery(title, year, contentType);
    const url = `${YOUTUBE_BASE}/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=3&key=${youtubeApiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.items?.length) {
      setCache(cacheKey, null);
      return null;
    }

    const keywords = ['trailer', 'teaser'];
    const channelKeywords = ['official', 'movie', 'studios', 'pictures', 'entertainment', 'production', 'productions', 'films', 'network', 'media'];

    for (const item of data.items) {
      const snippet = item.snippet;
      const videoTitle: string = snippet?.title || '';
      const channelTitle: string = snippet?.channelTitle || '';
      const videoId: string = item.id?.videoId;
      if (!videoId) continue;

      const vt = videoTitle.toLowerCase();
      const hasKeyword = keywords.some(k => vt.includes(k));
      const matches = matchesMovie(videoTitle, title);
      const isOfficial = channelKeywords.some(k => channelTitle.toLowerCase().includes(k));

      if (hasKeyword && matches && isOfficial) {
        setCache(cacheKey, videoId);
        return videoId;
      }
    }

    for (const item of data.items) {
      const videoTitle: string = item.snippet?.title || '';
      const videoId: string = item.id?.videoId;
      if (!videoId) continue;

      const vt = videoTitle.toLowerCase();
      const hasKeyword = keywords.some(k => vt.includes(k));
      const matches = matchesMovie(videoTitle, title);

      if (hasKeyword && matches) {
        setCache(cacheKey, videoId);
        return videoId;
      }
    }

    setCache(cacheKey, null);
    return null;
  } catch {
    return null;
  }
}

function matchesReviewTitle(videoTitle: string, movieTitle: string): boolean {
  const vt = videoTitle.toLowerCase();
  const mt = movieTitle.toLowerCase();

  if (vt.includes(mt)) return true;

  const nvt = normalizeString(vt);
  const nmt = normalizeString(mt);
  if (nvt.includes(nmt)) return true;

  const words = mt.split(/\s+/).filter(w => w.length > 2);
  if (words.length === 0) return false;

  let matchCount = 0;
  for (const word of words) {
    const nw = normalizeString(word);
    if (!nw) continue;
    if (vt.includes(word) || nvt.includes(nw)) {
      matchCount++;
      if (matchCount >= 2) return true;
    }
  }

  return false;
}

async function fetchStats(videoId: string): Promise<number | undefined> {
  if (!youtubeApiKey) return;
  try {
    const url = `${YOUTUBE_BASE}/videos?part=statistics&id=${videoId}&key=${youtubeApiKey}`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    const stats = data?.items?.[0]?.statistics;
    return stats ? parseInt(stats.viewCount || '0') : undefined;
  } catch {
    return undefined;
  }
}

export async function searchYoutubeReview(
  tmdbId: number,
  title: string,
  year?: number,
  contentType?: 'movie' | 'series'
): Promise<YoutubeReviewResult | null> {
  if (!youtubeApiKey) {
    console.warn('[YouTube Review] No API key configured');
    return null;
  }

  const cacheKey = `review-${tmdbId}-${contentType || 'movie'}`;
  const cached = getCache(cacheKey);
  if (cached !== null) {
    if (cached === '__EMPTY__') return null;
    try { return JSON.parse(cached); } catch { return null; }
  }

  try {
    let q = `"${title}" ${contentType === 'series' ? 'series' : 'movie'} review`;
    if (year) q += ` ${year}`;
    const url = `${YOUTUBE_BASE}/search?part=snippet&q=${encodeURIComponent(q)}&type=video&order=viewCount&maxResults=5&key=${youtubeApiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[YouTube Review] API error ${res.status} for "${title}": ${body.slice(0, 200)}`);
      setCache(cacheKey, '__EMPTY__', ERROR_CACHE_TTL);
      return null;
    }
    const data = await res.json();
    if (!data?.items?.length) {
      console.warn(`[YouTube Review] No search results for "${title}"`);
      setCache(cacheKey, '__EMPTY__');
      return null;
    }

    const reviewKeywords = [
      'review', 'reaction', 'analysis', 'breakdown', 'spoiler',
      'ending explained', 'reviewed', 'impressions', 'first look',
      'spoiler free', 'thoughts', 'review:', 'movie review',
      'series review', 'no spoilers', 'review in',
    ];

    const trailerKeywords = [
      'trailer', 'teaser', 'official trailer', 'movie clip',
      'scene', 'featurette', 'behind the scenes', 'opening',
      'first 10 minutes', 'preview', 'sneak peek', 'interview',
      'cast interview', 'director interview', 'making of',
    ];

    const promoChannelKeywords = [
      'studios', 'pictures', 'productions', 'motion pictures',
      'marvel entertainment', 'dc ', 'sony pictures',
      'universal pictures', 'warner bros', 'paramount pictures',
      'walt disney', '20th century', 'lionsgate',
      'dreamworks', 'illumination', 'pixar',
      'official trailer', 'movie trailer', 'trailer channel',
      'movieclips', 'movie clips', 'filmisnow', 'film trailers',
      'broadcasting', 'streaming service', 'ott',
      'netflix', 'prime video', 'hbo max', 'hulu', 'apple tv+',
      'disney+', 'paramount+', 'peacock',
    ];

    // Strict pass — review keyword + movie title match, no trailer/promo channel
    for (const item of data.items) {
      const snippet = item.snippet;
      const videoTitle: string = snippet?.title || '';
      const channelName: string = snippet?.channelTitle || '';
      const videoId: string = item.id?.videoId;
      if (!videoId) continue;

      const vt = videoTitle.toLowerCase();
      const channelLow = channelName.toLowerCase();

      const hasTrailerKw = trailerKeywords.some(k => vt.includes(k));
      if (hasTrailerKw) {
        console.log(`[YouTube Review] Skipped trailer: "${videoTitle}"`);
        continue;
      }

      const hasPromoChannel = promoChannelKeywords.some(k => channelLow.includes(k));
      if (hasPromoChannel) {
        console.log(`[YouTube Review] Skipped promo "${channelName}": "${videoTitle}"`);
        continue;
      }

      const hasReviewKeyword = reviewKeywords.some(k => vt.includes(k));
      if (!hasReviewKeyword) {
        console.log(`[YouTube Review] Skipped no review keyword: "${videoTitle}"`);
        continue;
      }

      if (!matchesReviewTitle(videoTitle, title)) {
        console.log(`[YouTube Review] Skipped no title match: "${videoTitle}" vs "${title}"`);
        continue;
      }

      const viewCount = await fetchStats(videoId);

      const result: YoutubeReviewResult = {
        videoId,
        title: videoTitle,
        thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '',
        channelName,
        publishedAt: snippet.publishedAt || '',
        viewCount,
      };

      setCache(cacheKey, JSON.stringify(result));
      return result;
    }

    // Lenient pass — review keyword + movie title match, no trailer/promo channel
    for (const item of data.items) {
      const snippet = item.snippet;
      const videoTitle: string = snippet?.title || '';
      const videoId: string = item.id?.videoId;
      if (!videoId) continue;

      const vt = videoTitle.toLowerCase();
      const channelLow = (snippet?.channelTitle || '').toLowerCase();
      const mt = title.toLowerCase();

      const hasTrailerKw = trailerKeywords.some(k => vt.includes(k));
      if (hasTrailerKw) {
        console.log(`[YouTube Review] Lenient skipped trailer: "${videoTitle}"`);
        continue;
      }

      const hasPromoChannel = promoChannelKeywords.some(k => channelLow.includes(k));
      if (hasPromoChannel) {
        console.log(`[YouTube Review] Lenient skipped promo "${snippet?.channelTitle}": "${videoTitle}"`);
        continue;
      }

      const hasReviewKeyword = reviewKeywords.some(k => vt.includes(k));
      if (!hasReviewKeyword) {
        console.log(`[YouTube Review] Lenient skipped no review keyword: "${videoTitle}"`);
        continue;
      }

      if (!vt.includes(mt) && !matchesReviewTitle(videoTitle, title)) {
        console.log(`[YouTube Review] Lenient skipped no title match: "${videoTitle}"`);
        continue;
      }

      const viewCount = await fetchStats(videoId);

      const result: YoutubeReviewResult = {
        videoId,
        title: videoTitle,
        thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '',
        channelName: snippet.channelTitle || '',
        publishedAt: snippet.publishedAt || '',
        viewCount,
      };

      setCache(cacheKey, JSON.stringify(result));
      return result;
    }

    console.warn(`[YouTube Review] No matching review found for "${title}"`);
    setCache(cacheKey, '__EMPTY__');
    return null;
  } catch (e) {
    console.error(`[YouTube Review] Unexpected error for "${title}":`, e);
    return null;
  }
}
