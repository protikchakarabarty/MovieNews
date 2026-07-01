const OMDB_BASE = 'https://www.omdbapi.com';
const CACHE_PREFIX = 'omdb-';
const CACHE_TTL = 24 * 60 * 60 * 1000;

const DAILY_LIMIT = 950;

let omdbKey: string | null = import.meta.env.VITE_OMDB_API_KEY || null;

export function setOmdbKey(key: string) { omdbKey = key; }
export function getOmdbKey(): string | null { return omdbKey; }
export function hasOmdbKey(): boolean { return !!omdbKey; }

function getDailyCount(): number {
  try {
    const today = new Date().toDateString();
    const raw = localStorage.getItem('omdb_daily_count');
    if (!raw) return 0;
    const [date, count] = raw.split('|');
    if (date !== today) return 0;
    return parseInt(count) || 0;
  } catch { return 0; }
}

function incrementDailyCount(): void {
  try {
    const today = new Date().toDateString();
    const current = getDailyCount();
    localStorage.setItem('omdb_daily_count', `${today}|${current + 1}`);
  } catch { /* silent */ }
}

interface OmdbCache {
  timestamp: number;
  data: OmdbResult;
}

interface OmdbResult {
  poster: string;
  imdbRating: number | null;
  rtRating: number | null;
}

function getCache(imdbId: string): OmdbResult | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${imdbId}`);
    if (!raw) return null;
    const cache: OmdbCache = JSON.parse(raw);
    if (Date.now() - cache.timestamp > CACHE_TTL) return null;
    return cache.data;
  } catch { return null; }
}

function setCache(imdbId: string, data: OmdbResult) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${imdbId}`, JSON.stringify({ timestamp: Date.now(), data }));
  } catch { /* silent */ }
}

export async function fetchOmdbByImdbId(imdbId: string): Promise<OmdbResult | null> {
  if (!omdbKey || !imdbId) return null;

  const cached = getCache(imdbId);
  if (cached) return cached;

  if (getDailyCount() >= DAILY_LIMIT) return null;
  incrementDailyCount();

  try {
    const res = await fetch(`${OMDB_BASE}/?apikey=${omdbKey}&i=${imdbId}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.Response === 'False') return null;

    const imdbRating = data.imdbRating && data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : null;
    const rtRating = data.Ratings?.find((r: { Source: string }) => r.Source === 'Rotten Tomatoes')?.Value;
    const rtNumeric = rtRating ? parseInt(rtRating) : null;
    const poster = data.Poster && data.Poster !== 'N/A' ? data.Poster : '';

    const result: OmdbResult = { poster, imdbRating, rtRating: rtNumeric };
    setCache(imdbId, result);
    return result;
  } catch {
    return null;
  }
}

export async function fetchOmdbByTitle(title: string, year?: number): Promise<{ imdbId: string } & OmdbResult | null> {
  if (!omdbKey || !title) return null;

  if (getDailyCount() >= DAILY_LIMIT) return null;
  incrementDailyCount();

  try {
    let url = `${OMDB_BASE}/?apikey=${omdbKey}&t=${encodeURIComponent(title)}`;
    if (year) url += `&y=${year}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.Response === 'False') return null;

    const imdbRating = data.imdbRating && data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : null;
    const rtRating = data.Ratings?.find((r: { Source: string }) => r.Source === 'Rotten Tomatoes')?.Value;
    const rtNumeric = rtRating ? parseInt(rtRating) : null;
    const poster = data.Poster && data.Poster !== 'N/A' ? data.Poster : '';

    return { imdbId: data.imdbID, poster, imdbRating, rtRating: rtNumeric };
  } catch {
    return null;
  }
}
