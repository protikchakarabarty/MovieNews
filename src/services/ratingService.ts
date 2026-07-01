import type { Movie, TVSeries } from '../types';
import { fetchOmdbByImdbId } from '../api/omdb';

const TMDB_BASE = 'https://api.themoviedb.org/3';

interface OmdbRatingCache {
  imdb?: string;
  rottenTomatoes?: string;
}

const ratingCache = new Map<string, OmdbRatingCache>();

function getTmdbKey(): string | null {
  return import.meta.env.VITE_TMDB_API_KEY || null;
}

async function fetchFromTmdb<T>(endpoint: string): Promise<T | null> {
  const key = getTmdbKey();
  if (!key) return null;
  try {
    const res = await fetch(`${TMDB_BASE}${endpoint}?api_key=${key}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getTvImdbId(tmdbId: number): Promise<string | undefined> {
  const data = await fetchFromTmdb<{ imdb_id?: string }>(`/tv/${tmdbId}/external_ids`);
  return data?.imdb_id || undefined;
}

async function fetchOmdbRatings(imdbId: string): Promise<OmdbRatingCache | null> {
  const cached = ratingCache.get(imdbId);
  if (cached) return cached;

  const omdb = await fetchOmdbByImdbId(imdbId);
  if (!omdb) return null;

  const result: OmdbRatingCache = {
    imdb: omdb.imdbRating !== null ? String(omdb.imdbRating) : undefined,
    rottenTomatoes: omdb.rtRating !== null ? `${omdb.rtRating}%` : undefined,
  };

  ratingCache.set(imdbId, result);
  return result;
}

function debugLog(
  type: 'movie' | 'series',
  tmdbId: number,
  imdbId: string | undefined,
  omdb: OmdbRatingCache | null,
  tmdbRating: number
) {
  console.debug(`[RatingService] ${type === 'movie' ? 'Movie' : 'Series'}:`);
  console.debug(`  TMDB ID: ${tmdbId}`);
  console.debug(`  IMDb ID: ${imdbId || 'N/A'}`);
  console.debug(`  OMDb IMDb: ${omdb?.imdb || 'N/A'}`);
  console.debug(`  OMDb RT: ${omdb?.rottenTomatoes || 'N/A'}`);
  console.debug(`  TMDB Rating: ${tmdbRating}`);
  console.debug(`  Final UI ratings:
    IMDb ${omdb?.imdb ? '✓' : '✗'}
    RT ${omdb?.rottenTomatoes ? '✓' : '✗'}
    TMDB ${tmdbRating > 0 ? '✓' : '✗'}`);
}

function isValidRating(value: string | undefined | null): value is string {
  return value !== undefined && value !== null && value !== 'N/A';
}

export async function enrichMovieWithRatings(movie: Movie): Promise<Movie> {
  const tmdbScore = movie.ratings.tmdb ?? 0;

  let omdb: OmdbRatingCache | null = null;
  if (movie.imdbId) {
    omdb = await fetchOmdbRatings(movie.imdbId);
  }

  debugLog('movie', movie.id, movie.imdbId, omdb, tmdbScore);

  return {
    ...movie,
    ratings: {
      tmdb: tmdbScore,
      imdb: isValidRating(omdb?.imdb) ? omdb!.imdb : undefined,
      rottenTomatoes: isValidRating(omdb?.rottenTomatoes) ? omdb!.rottenTomatoes : undefined,
    },
  };
}

export async function enrichTvWithRatings(series: TVSeries): Promise<TVSeries> {
  const tmdbScore = series.ratings.tmdb ?? 0;
  let imdbId = series.imdbId;

  if (!imdbId) {
    imdbId = await getTvImdbId(series.id);
  }

  let omdb: OmdbRatingCache | null = null;
  if (imdbId) {
    omdb = await fetchOmdbRatings(imdbId);
  }

  debugLog('series', series.id, imdbId, omdb, tmdbScore);

  return {
    ...series,
    imdbId: imdbId || series.imdbId,
    ratings: {
      tmdb: tmdbScore,
      imdb: isValidRating(omdb?.imdb) ? omdb!.imdb : undefined,
      rottenTomatoes: isValidRating(omdb?.rottenTomatoes) ? omdb!.rottenTomatoes : undefined,
    },
  };
}

export async function enrichBatchWithRatings<T extends (Movie | TVSeries)[]>(items: T): Promise<T> {
  const enriched = await Promise.all(
    items.map(item => {
      if ('director' in item) {
        return enrichMovieWithRatings(item);
      }
      return enrichTvWithRatings(item);
    })
  );
  return enriched as T;
}
