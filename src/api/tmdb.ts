import type { Movie, TVSeries, Episode, Season, Person, PersonCredit } from '../types';
import { enrichMovieWithRatings, enrichTvWithRatings, enrichBatchWithRatings } from '../services/ratingService';
import { searchYoutubeTrailer, hasYoutubeKey } from './youtube';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

let tmdbApiKey: string | null = import.meta.env.VITE_TMDB_API_KEY || null;

export function setTmdbApiKey(key: string) { tmdbApiKey = key; }
export function getTmdbApiKey(): string | null { return tmdbApiKey; }
export function hasTmdbKey(): boolean { return !!tmdbApiKey; }

export function getImageUrl(path: string | null, size: 'w500' | 'original' = 'w500'): string {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : '';
}

const langMap: Record<string, string> = {
  en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu',
  bn: 'Bengali', es: 'Spanish', fr: 'French', ja: 'Japanese',
  ko: 'Korean', zh: 'Chinese', de: 'German', ru: 'Russian',
};

const industryMap: Record<string, string> = {
  en: 'Hollywood', hi: 'Bollywood', ta: 'Tamil',
  te: 'Telugu', bn: 'Bengali',
};

const genreMap: Record<number, string> = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
  80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
  14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
  9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi', 10770: 'TV Movie',
  53: 'Thriller', 10752: 'War', 37: 'Western',
};

function getLanguageName(code: string) { return langMap[code] || code.toUpperCase(); }
function getIndustry(code: string) { return (industryMap[code] || 'Hollywood') as any; }
function getGenreNames(ids: number[]) {
  const names = ids.map(id => genreMap[id] || 'Other');
  return [...new Set(names)];
}

async function fetchFromTmdb<T>(endpoint: string, params: Record<string, string> = {}): Promise<T | null> {
  if (!tmdbApiKey) return null;
  try {
    const qs = new URLSearchParams({ api_key: tmdbApiKey, ...params });
    const res = await fetch(`${TMDB_BASE_URL}${endpoint}?${qs}`);
    if (!res.ok) return null;
    return res.json();
  } catch { return null; }
}

function formatCurrency(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `$${Math.round(value / 1e6)}M`;
  return `$${Math.round(value / 1e3)}K`;
}

function getCustomVerdict(revenue: number, budget: number): 'Hit' | 'Average' | 'Flop' {
  if (revenue >= budget * 2.5) return 'Hit';
  if (revenue >= budget) return 'Average';
  return 'Flop';
}

interface TmdbMovieRaw {
  id: number; title: string;
  poster_path: string | null; backdrop_path: string | null;
  release_date: string;
  genres?: { id: number; name: string }[];
  genre_ids?: number[];
  overview: string; runtime: number | null;
  original_language: string; vote_average: number; vote_count: number;
  tagline: string; revenue?: number; budget?: number;
  credits?: { cast: { name: string; character: string; known_for_department: string }[]; crew: { name: string; job: string }[] };
  videos?: { results: { key: string; site: string; type: string }[] };
  imdb_id?: string;
  production_countries?: { iso_3166_1: string; name: string }[];
  similar?: { results: TmdbMovieRaw[] };
  recommendations?: { results: TmdbMovieRaw[] };
}

export interface TmdbReview {
  id: string; author: string;
  author_details: { name: string; username: string; avatar_path: string | null; rating: number | null };
  content: string; created_at: string; url: string;
}

function transformMovie(m: TmdbMovieRaw): Movie {
  const year = m.release_date ? parseInt(m.release_date.split('-')[0]) : 0;
  const genreIds = m.genres ? m.genres.map(g => g.id) : (m.genre_ids || []);
  const genres = m.genres ? [...new Set(m.genres.map(g => g.name))] : getGenreNames(genreIds);
  const director = m.credits?.crew?.find(c => c.job === 'Director')?.name || 'Unknown';
  const cast = (m.credits?.cast || []).slice(0, 15).map(c => ({ name: c.name, character: c.character }));
  const trailerKey = m.videos?.results?.find(v => v.site === 'YouTube' && v.type === 'Trailer')?.key;

  return {
    id: m.id,
    title: m.title,
    poster: getImageUrl(m.poster_path),
    backdrop: getImageUrl(m.backdrop_path, 'original'),
    year,
    genre: genres,
    director,
    cast: cast.map(c => c.name),
    castWithRoles: cast,
    story: m.overview || m.tagline || 'No synopsis available.',
    releaseDate: m.release_date || 'TBA',
    runtime: m.runtime ? `${Math.floor(m.runtime / 60)}h ${m.runtime % 60}min` : 'N/A',
    language: getLanguageName(m.original_language),
    industry: getIndustry(m.original_language),
    trailer: trailerKey ? `https://www.youtube.com/watch?v=${trailerKey}` : undefined,
    trailerKey,
    ratings: { tmdb: m.vote_average },
    boxOffice: {
      openingDay: m.revenue ? `$${Math.round(m.revenue * 0.15 / 1e6)}M` : 'N/A',
      worldwideCollection: m.revenue ? formatCurrency(m.revenue) : 'N/A',
      budget: m.budget ? formatCurrency(m.budget) : 'N/A',
      profit: m.revenue && m.budget ? formatCurrency(m.revenue - m.budget) : 'N/A',
      verdict: m.revenue && m.budget ? getCustomVerdict(m.revenue, m.budget) : 'Average',
    },
    imdbId: m.imdb_id,
    voteCount: m.vote_count,
    similar: (m.similar?.results || [])
      .filter(r => r.id !== m.id)
      .slice(0, 15)
      .map(transformMovie),
    recommendations: (m.recommendations?.results || [])
      .filter(r => r.id !== m.id)
      .slice(0, 15)
      .map(transformMovie),
  };
}

interface TmdbTvRaw {
  id: number; name: string;
  poster_path: string | null; backdrop_path: string | null;
  first_air_date: string;
  genres?: { id: number; name: string }[];
  genre_ids?: number[];
  overview: string;
  original_language: string; vote_average: number;
  number_of_seasons: number; number_of_episodes: number;
  status: string;
  networks?: { name: string }[];
  seasons?: { season_number: number; episode_count: number; name: string }[];
  credits?: { cast: { name: string; character: string }[]; crew: { name: string; job: string }[] };
  videos?: { results: { key: string; site: string; type: string }[] };
  imdb_id?: string;
  similar?: { results: TmdbTvRaw[] };
  recommendations?: { results: TmdbTvRaw[] };
}

function transformTvShow(s: TmdbTvRaw): TVSeries {
  const year = s.first_air_date ? parseInt(s.first_air_date.split('-')[0]) : 0;
  const genreIds = s.genres ? s.genres.map(g => g.id) : (s.genre_ids || []);
  const genres = s.genres ? s.genres.map(g => g.name) : getGenreNames(genreIds);
  const creator = s.credits?.crew?.find(c => c.job === 'Creator')?.name || 'Unknown';
  const cast = (s.credits?.cast || []).slice(0, 15).map(c => ({ name: c.name, character: c.character }));
  const trailerKey = s.videos?.results?.find(v => v.site === 'YouTube' && v.type === 'Trailer')?.key;

  return {
    id: s.id, title: s.name,
    poster: getImageUrl(s.poster_path), backdrop: getImageUrl(s.backdrop_path, 'original'),
    year, genre: genres, creator,
    cast: cast.map(c => c.name),
    castWithRoles: cast,
    story: s.overview || 'No synopsis available.',
    releaseDate: s.first_air_date || 'TBA',
    seasons: s.number_of_seasons, episodes: s.number_of_episodes,
    language: getLanguageName(s.original_language),
    platform: s.networks?.[0]?.name || 'Streaming',
    trailer: trailerKey ? `https://www.youtube.com/watch?v=${trailerKey}` : undefined,
    trailerKey,
    ratings: { tmdb: s.vote_average },
    imdbId: s.imdb_id,
    status: s.status === 'Returning Series' ? 'Ongoing' as const
          : s.status === 'Ended' ? 'Completed' as const
          : s.status === 'In Production' ? 'Upcoming' as const
          : 'Ongoing' as const,
    similar: (s.similar?.results || [])
      .filter(r => r.id !== s.id)
      .slice(0, 15)
      .map(transformTvShow),
    recommendations: (s.recommendations?.results || [])
      .filter(r => r.id !== s.id)
      .slice(0, 15)
      .map(transformTvShow),
  };
}

export async function fetchUpcomingMoviesByLanguage(langCode: string, page = 1): Promise<Movie[] | null> {
  const today = new Date().toISOString().split('T')[0];
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/discover/movie', {
    with_original_language: langCode,
    sort_by: 'primary_release_date.asc',
    'primary_release_date.gte': today,
    page: String(page),
  });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchUpcomingTvByLanguage(langCode: string, page = 1): Promise<TVSeries[] | null> {
  const today = new Date().toISOString().split('T')[0];
  const data = await fetchFromTmdb<{ results: TmdbTvRaw[] }>('/discover/tv', {
    with_original_language: langCode,
    sort_by: 'first_air_date.asc',
    'first_air_date.gte': today,
    page: String(page),
  });
  if (!data) return null;
  return enrichBatchWithRatings(data.results.map(transformTvShow));
}

/* ---- Exported API methods ---- */

export async function fetchTrendingMovies(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/trending/movie/week', { page: String(page) });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchTrendingTv(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbTvRaw[] }>('/trending/tv/week', { page: String(page) });
  if (!data) return null;
  const series = data.results.map(transformTvShow);

  // Enrich items with missing seasons/episodes via lightweight detail fetch
  const needsDetail = series.filter(s => !s.seasons || !s.episodes);
  if (needsDetail.length > 0) {
    const chunkSize = 5;
    for (let i = 0; i < needsDetail.length; i += chunkSize) {
      const chunk = needsDetail.slice(i, i + chunkSize);
      const details = await Promise.allSettled(
        chunk.map(s => fetchFromTmdb<TmdbTvRaw>(`/tv/${s.id}`))
      );
      for (let j = 0; j < details.length; j++) {
        const r = details[j];
        if (r.status === 'fulfilled' && r.value) {
          const idx = series.findIndex(s => s.id === chunk[j].id);
          if (idx !== -1) {
            series[idx] = { ...series[idx], seasons: r.value.number_of_seasons, episodes: r.value.number_of_episodes };
          }
        }
      }
    }
  }

  return enrichBatchWithRatings(series);
}

export async function fetchUpcomingMovies(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/movie/upcoming', { page: String(page) });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchNowPlaying(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/movie/now_playing', { page: String(page) });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchPopularMovies(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/movie/popular', { page: String(page) });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchTopRatedMovies(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/movie/top_rated', { page: String(page) });
  if (!data) return null;
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchAnimeMovies(page = 1, limit = 10): Promise<Movie[]> {
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/discover/movie', {
    with_original_language: 'ja',
    with_genres: '16',
    sort_by: 'vote_count.desc',
    'vote_count.gte': '200',
    page: String(page),
  });
  if (!data) return [];
  const movies = data.results.map(transformMovie).slice(0, limit);
  return enrichBatchWithRatings(movies);
}

export async function fetchAnimeSeries(page = 1, limit = 10): Promise<TVSeries[]> {
  const data = await fetchFromTmdb<{ results: TmdbTvRaw[] }>('/discover/tv', {
    with_original_language: 'ja',
    with_genres: '16',
    sort_by: 'vote_count.desc',
    'vote_count.gte': '200',
    page: String(page),
  });
  if (!data) return [];
  const series = data.results.map(transformTvShow).slice(0, limit);
  return enrichBatchWithRatings(series);
}

export async function fetchTrendingWithVideos(limit = 8) {
  const trending = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/trending/movie/week');
  if (!trending?.results.length) return [];
  const ids = trending.results.slice(0, limit).map(m => m.id);
  const details = await Promise.all(ids.map(id => fetchMovieDetails(id)));
  return details.filter((m): m is NonNullable<typeof m> => m !== null && !!m.trailerKey);
}

export async function fetchMoviesByIndustry(industry: string, page = 1) {
  const langCode = Object.entries(industryMap).find(([, v]) => v === industry)?.[0];
  if (!langCode) return [];
  const params: Record<string, string> = { page: String(page), sort_by: 'popularity.desc' };
  if (langCode === 'hi') params.with_original_language = 'hi';
  else if (langCode === 'ta') params.with_original_language = 'ta';
  else if (langCode === 'te') params.with_original_language = 'te';
  else if (langCode === 'bn') params.with_original_language = 'bn';
  else params.language = 'en-US';
  const data = await fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/discover/movie', params);
  if (!data) return [];
  const movies = data.results.map(transformMovie);
  return enrichBatchWithRatings(movies);
}

export async function fetchMovieDetails(movieId: number) {
  const data = await fetchFromTmdb<TmdbMovieRaw>(
    `/movie/${movieId}`,
    { append_to_response: 'credits,videos,similar,recommendations' }
  );
  if (!data) return null;
  const movie = transformMovie(data);
  return enrichMovieWithRatings(movie);
}

export async function fetchMovieReviews(movieId: number): Promise<TmdbReview[]> {
  const data = await fetchFromTmdb<{ results: TmdbReview[] }>(`/movie/${movieId}/reviews`);
  return data?.results || [];
}

interface TmdbSeasonRaw {
  id: number;
  name: string;
  season_number: number;
  overview: string;
  air_date: string | null;
  poster_path: string | null;
  episodes: {
    id: number;
    name: string;
    episode_number: number;
    season_number: number;
    air_date: string | null;
    still_path: string | null;
    overview: string;
    vote_average: number;
  }[];
}

export async function fetchTvSeasonDetails(tvId: number, seasonNumber: number): Promise<Season | null> {
  const data = await fetchFromTmdb<TmdbSeasonRaw>(`/tv/${tvId}/season/${seasonNumber}`);
  if (!data) return null;
  return {
    id: data.id,
    seasonNumber: data.season_number,
    name: data.name,
    episodeCount: data.episodes.length,
    overview: data.overview || '',
    poster: getImageUrl(data.poster_path),
    airDate: data.air_date || 'TBA',
    episodes: data.episodes.map(e => ({
      id: e.id,
      name: e.name,
      episodeNumber: e.episode_number,
      seasonNumber: e.season_number,
      airDate: e.air_date || 'TBA',
      still: getImageUrl(e.still_path),
      overview: e.overview || '',
      voteAverage: e.vote_average,
    })),
  };
}

export async function fetchTvAllSeasons(tvId: number, seasonNumbers: number[]): Promise<Season[]> {
  const chunkSize = 3;
  const seasons: Season[] = [];
  for (let i = 0; i < seasonNumbers.length; i += chunkSize) {
    const chunk = seasonNumbers.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map(sn => fetchTvSeasonDetails(tvId, sn))
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) seasons.push(r.value);
    }
  }
  return seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
}

export async function fetchTvDetails(tvId: number) {
  const data = await fetchFromTmdb<TmdbTvRaw>(
    `/tv/${tvId}`,
    { append_to_response: 'credits,videos,similar,recommendations' }
  );
  if (!data) return null;
  const series = transformTvShow(data);
  const enriched = await enrichTvWithRatings(series);
  const seasonNumbers = (data.seasons || [])
    .map(s => s.season_number)
    .filter(n => n > 0)
    .slice(0, 20);
  const seasonDetails = seasonNumbers.length > 0
    ? await fetchTvAllSeasons(tvId, seasonNumbers)
    : [];
  return { ...enriched, seasonDetails };
}

interface TmdbVideoResult {
  key: string;
  site: string;
  type: string;
  official: boolean;
}

export async function fetchMovieVideos(movieId: number): Promise<{ trailerKey?: string; teaserKey?: string }> {
  const data = await fetchFromTmdb<{ results: TmdbVideoResult[] }>(`/movie/${movieId}/videos`);
  if (!data?.results) return {};
  const official = data.results.filter(v => v.site === 'YouTube');
  const trailer = official.find(v => v.type === 'Trailer' && v.official);
  const teaser = official.find(v => v.type === 'Teaser' && v.official);
  return {
    trailerKey: trailer?.key || official.find(v => v.type === 'Trailer')?.key,
    teaserKey: teaser?.key || official.find(v => v.type === 'Teaser')?.key,
  };
}

export async function fetchTvVideos(seriesId: number): Promise<{ trailerKey?: string; teaserKey?: string; promoKey?: string }> {
  const data = await fetchFromTmdb<{ results: TmdbVideoResult[] }>(`/tv/${seriesId}/videos`);
  if (!data?.results) return {};
  const official = data.results.filter(v => v.site === 'YouTube');
  const trailer = official.find(v => v.type === 'Trailer' && v.official);
  const teaser = official.find(v => v.type === 'Teaser' && v.official);
  const promo = official.find(v => v.type === 'Promo' && v.official);
  return {
    trailerKey: trailer?.key || official.find(v => v.type === 'Trailer')?.key,
    teaserKey: teaser?.key || official.find(v => v.type === 'Teaser')?.key,
    promoKey: promo?.key || official.find(v => v.type === 'Promo')?.key,
  };
}

export async function fetchPopularTv(page = 1) {
  const data = await fetchFromTmdb<{ results: TmdbTvRaw[] }>('/tv/popular', { page: String(page) });
  if (!data) return null;
  return enrichBatchWithRatings(data.results.map(transformTvShow));
}

export async function fetchTrendingWithVideosAll(movieCount = 120, seriesCount = 80) {
  const REGIONAL_LANGS = ['hi', 'ta', 'te', 'bn'];

  const [trendingMovies, popularMovies, ...regionalMovies] = await Promise.all([
    fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/trending/movie/week'),
    fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/movie/popular'),
    ...REGIONAL_LANGS.map(lang =>
      fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/discover/movie', {
        with_original_language: lang,
        sort_by: 'popularity.desc',
        page: '1',
      })
    ),
  ]);

  const [trendingSeries, popularSeries, ...regionalSeries] = await Promise.all([
    fetchFromTmdb<{ results: TmdbTvRaw[] }>('/trending/tv/week'),
    fetchFromTmdb<{ results: TmdbTvRaw[] }>('/tv/popular'),
    ...REGIONAL_LANGS.map(lang =>
      fetchFromTmdb<{ results: TmdbTvRaw[] }>('/discover/tv', {
        with_original_language: lang,
        sort_by: 'popularity.desc',
        page: '1',
      })
    ),
  ]);

  const movieMap = new Map<number, TmdbMovieRaw>();
  for (const m of trendingMovies?.results || []) movieMap.set(m.id, m);
  for (const m of popularMovies?.results || []) if (!movieMap.has(m.id)) movieMap.set(m.id, m);
  for (const regional of regionalMovies) {
    for (const m of regional?.results || []) if (!movieMap.has(m.id)) movieMap.set(m.id, m);
  }
  const movieList = Array.from(movieMap.values()).slice(0, movieCount);

  const seriesMap = new Map<number, TmdbTvRaw>();
  for (const s of trendingSeries?.results || []) seriesMap.set(s.id, s);
  for (const s of popularSeries?.results || []) if (!seriesMap.has(s.id)) seriesMap.set(s.id, s);
  for (const regional of regionalSeries) {
    for (const s of regional?.results || []) if (!seriesMap.has(s.id)) seriesMap.set(s.id, s);
  }
  const seriesList = Array.from(seriesMap.values()).slice(0, seriesCount);

  const chunkSize = 5;
  const ytChunk = 3;
  const movieTrailers: Array<{ id: number; title: string; poster: string; releaseDate: string; trailerKey: string; industry: string; language: string }> = [];
  const seriesTrailers: Array<{ id: number; title: string; poster: string; releaseDate: string; trailerKey: string; industry: string; language: string }> = [];
  const moviesWithTmdb = new Set<number>();
  const seriesWithTmdb = new Set<number>();
  const canUseYt = hasYoutubeKey();

  for (let i = 0; i < movieList.length; i += chunkSize) {
    const chunk = movieList.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map(m => fetchFromTmdb<TmdbMovieRaw>(
        `/movie/${m.id}`,
        { append_to_response: 'videos' }
      ))
    );
    for (let j = 0; j < results.length; j++) {
      const r = results[j];
      if (r.status !== 'fulfilled' || !r.value?.videos?.results) continue;
      const vid = r.value.videos.results.find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
      if (!vid) continue;
      const m = chunk[j];
      movieTrailers.push({
        id: m.id,
        title: m.title,
        poster: getImageUrl(m.poster_path),
        releaseDate: m.release_date || 'TBA',
        trailerKey: vid.key,
        industry: getIndustry(m.original_language),
        language: m.original_language,
      });
      moviesWithTmdb.add(m.id);
    }
  }

  if (canUseYt) {
    const missing = movieList.filter(m => !moviesWithTmdb.has(m.id));
    for (let i = 0; i < missing.length; i += ytChunk) {
      const chunk = missing.slice(i, i + ytChunk);
      const ytResults = await Promise.allSettled(
        chunk.map(m => searchYoutubeTrailer(
          m.id,
          m.title,
          m.release_date ? parseInt(m.release_date.split('-')[0]) : undefined,
          'movie'
        ))
      );
      for (let j = 0; j < ytResults.length; j++) {
        const r = ytResults[j];
        if (r.status !== 'fulfilled' || !r.value) continue;
        const m = chunk[j];
        movieTrailers.push({
          id: m.id,
          title: m.title,
          poster: getImageUrl(m.poster_path),
          releaseDate: m.release_date || 'TBA',
          trailerKey: r.value,
          industry: getIndustry(m.original_language),
          language: m.original_language,
        });
      }
    }
  }

  for (let i = 0; i < seriesList.length; i += chunkSize) {
    const chunk = seriesList.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map(s => fetchFromTmdb<TmdbTvRaw>(
        `/tv/${s.id}`,
        { append_to_response: 'videos' }
      ))
    );
    for (let j = 0; j < results.length; j++) {
      const r = results[j];
      if (r.status !== 'fulfilled' || !r.value?.videos?.results) continue;
      const vid = r.value.videos.results.find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
      if (!vid) continue;
      const s = chunk[j];
      seriesTrailers.push({
        id: s.id,
        title: s.name,
        poster: getImageUrl(s.poster_path),
        releaseDate: s.first_air_date || 'TBA',
        trailerKey: vid.key,
        industry: getIndustry(s.original_language),
        language: s.original_language,
      });
      seriesWithTmdb.add(s.id);
    }
  }

  if (canUseYt) {
    const missing = seriesList.filter(s => !seriesWithTmdb.has(s.id));
    for (let i = 0; i < missing.length; i += ytChunk) {
      const chunk = missing.slice(i, i + ytChunk);
      const ytResults = await Promise.allSettled(
        chunk.map(s => searchYoutubeTrailer(
          s.id,
          s.name,
          s.first_air_date ? parseInt(s.first_air_date.split('-')[0]) : undefined,
          'series'
        ))
      );
      for (let j = 0; j < ytResults.length; j++) {
        const r = ytResults[j];
        if (r.status !== 'fulfilled' || !r.value) continue;
        const s = chunk[j];
        seriesTrailers.push({
          id: s.id,
          title: s.name,
          poster: getImageUrl(s.poster_path),
          releaseDate: s.first_air_date || 'TBA',
          trailerKey: r.value,
          industry: getIndustry(s.original_language),
          language: s.original_language,
        });
      }
    }
  }

  return { movieTrailers, seriesTrailers };
}

export async function fetchTrendingAll() {
  const [movies, series] = await Promise.all([fetchTrendingMovies(), fetchTrendingTv()]);
  return { movies: movies || [], series: series || [] };
}

interface TmdbSearchItem {
  media_type: string; title?: string; name?: string; [key: string]: unknown;
}

export async function searchMulti(query: string) {
  const data = await fetchFromTmdb<{ results: TmdbSearchItem[] }>('/search/multi', { query });
  if (!data) return null;
  const movies: any[] = [];
  const series: any[] = [];
  for (const item of data.results) {
    if (item.media_type === 'movie' && item.title) {
      movies.push(transformMovie(item as unknown as TmdbMovieRaw));
    } else if (item.media_type === 'tv' && item.name) {
      series.push(transformTvShow(item as unknown as TmdbTvRaw));
    }
  }
  return {
    movies: await enrichBatchWithRatings(movies),
    series: await enrichBatchWithRatings(series),
  };
}

/* ---- People / Person ---- */
interface TmdbPersonRaw {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  known_for: {
    id: number;
    title?: string;
    name?: string;
    media_type: string;
    vote_average: number;
  }[];
  popularity: number;
  gender: number;
  biography?: string;
  birthday?: string;
  deathday?: string;
  place_of_birth?: string;
  also_known_as?: string[];
}

interface TmdbCombinedCreditRaw {
  cast: {
    id: number;
    title?: string;
    name?: string;
    media_type: string;
    character?: string;
    release_date?: string;
    first_air_date?: string;
    poster_path?: string | null;
    vote_average: number;
  }[];
  crew: {
    id: number;
    title?: string;
    name?: string;
    media_type: string;
    job?: string;
    department?: string;
    release_date?: string;
    first_air_date?: string;
    poster_path?: string | null;
    vote_average: number;
  }[];
}

function calcAge(birthday: string, deathday?: string): number | undefined {
  if (!birthday) return undefined;
  const birth = new Date(birthday);
  if (isNaN(birth.getTime())) return undefined;
  const end = deathday ? new Date(deathday) : new Date();
  if (isNaN(end.getTime())) return undefined;
  let age = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) age--;
  return age;
}

function transformPerson(p: TmdbPersonRaw): Person {
  return {
    id: p.id,
    name: p.name,
    profile: getImageUrl(p.profile_path),
    department: p.known_for_department || 'Unknown',
    knownFor: (p.known_for || []).map(k => ({
      title: k.title || k.name || 'Unknown',
      id: k.id,
      mediaType: k.media_type === 'tv' ? 'tv' as const : 'movie' as const,
    })),
    biography: p.biography,
    birthday: p.birthday || undefined,
    deathday: p.deathday || undefined,
    placeOfBirth: p.place_of_birth || undefined,
    age: calcAge(p.birthday || '', p.deathday),
    alsoKnownAs: p.also_known_as,
    gender: p.gender,
    popularity: p.popularity,
  };
}

function transformCredits(credits: TmdbCombinedCreditRaw, personId: number): PersonCredit[] {
  const castCredits: PersonCredit[] = (credits.cast || []).map(c => ({
    id: c.id,
    title: c.title || c.name || 'Unknown',
    mediaType: c.media_type === 'tv' ? 'tv' as const : 'movie' as const,
    character: c.character,
    releaseDate: c.release_date || c.first_air_date || undefined,
    poster: getImageUrl(c.poster_path || null),
    voteAverage: c.vote_average,
  }));
  const crewCredits: PersonCredit[] = (credits.crew || []).map(c => ({
    id: c.id,
    title: c.title || c.name || 'Unknown',
    mediaType: c.media_type === 'tv' ? 'tv' as const : 'movie' as const,
    job: c.job,
    department: c.department,
    releaseDate: c.release_date || c.first_air_date || undefined,
    poster: getImageUrl(c.poster_path || null),
    voteAverage: c.vote_average,
  }));
  const all = [...castCredits, ...crewCredits];
  const seen = new Set<number>();
  return all.filter(c => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });
}

export async function fetchPopularPeople(page = 1): Promise<Person[]> {
  const data = await fetchFromTmdb<{ results: TmdbPersonRaw[] }>('/person/popular', { page: String(page) });
  if (!data?.results) return [];
  return data.results.map(transformPerson);
}

export async function fetchPersonDetails(personId: number): Promise<Person | null> {
  const data = await fetchFromTmdb<TmdbPersonRaw>(`/person/${personId}`);
  if (!data) return null;
  return transformPerson(data);
}

export async function fetchPersonCredits(personId: number): Promise<PersonCredit[]> {
  const data = await fetchFromTmdb<TmdbCombinedCreditRaw>(`/person/${personId}/combined_credits`);
  if (!data) return [];
  return transformCredits(data, personId);
}

/* ---- OTT Trailers ---- */
export interface OttPlatformContent {
  providerName: string;
  providerId: number;
  region: string;
  color: string;
  movies: Movie[];
  series: TVSeries[];
}

export const OTT_PLATFORMS = [
  { name: 'Netflix', providerId: 8, region: 'US', color: '#e50914' },
  { name: 'Amazon Prime Video', providerId: 9, region: 'US', color: '#00a8e1' },
  { name: 'HBO Max', providerId: 1899, region: 'US', color: '#5822b4' },
  { name: 'Hulu', providerId: 15, region: 'US', color: '#1ce783' },
  { name: 'Hoichoi', providerId: 315, region: 'IN', color: '#ff5722' },
  { name: 'Disney+', providerId: 337, region: 'US', color: '#113ccf' },
];

export async function fetchOttTrailers(): Promise<OttPlatformContent[]> {
  if (!tmdbApiKey) return OTT_PLATFORMS.map(p => ({
    providerName: p.name, providerId: p.providerId, region: p.region,
    color: p.color, movies: [], series: [],
  }));

  const moviePlatforms = new Map<number, Set<string>>();
  const seriesPlatforms = new Map<number, Set<string>>();

  for (const platform of OTT_PLATFORMS) {
    const [movieData, tvData] = await Promise.all([
      fetchFromTmdb<{ results: TmdbMovieRaw[] }>('/discover/movie', {
        with_watch_providers: String(platform.providerId),
        watch_region: platform.region,
        sort_by: 'popularity.desc', page: '1',
      }),
      fetchFromTmdb<{ results: TmdbTvRaw[] }>('/discover/tv', {
        with_watch_providers: String(platform.providerId),
        watch_region: platform.region,
        sort_by: 'popularity.desc', page: '1',
      }),
    ]);

    for (const m of movieData?.results?.slice(0, 10) || []) {
      if (!moviePlatforms.has(m.id)) moviePlatforms.set(m.id, new Set());
      moviePlatforms.get(m.id)!.add(platform.name);
    }
    for (const s of tvData?.results?.slice(0, 10) || []) {
      if (!seriesPlatforms.has(s.id)) seriesPlatforms.set(s.id, new Set());
      seriesPlatforms.get(s.id)!.add(platform.name);
    }
  }

  const chunkSize = 5;

  const movieIds = Array.from(moviePlatforms.keys());
  const movies = new Map<number, Movie>();
  for (let i = 0; i < movieIds.length; i += chunkSize) {
    const chunk = movieIds.slice(i, i + chunkSize);
    const results = await Promise.allSettled(chunk.map(id => fetchMovieDetails(id)));
    for (let j = 0; j < results.length; j++) {
      const r = results[j];
      if (r.status === 'fulfilled' && r.value) {
        movies.set(chunk[j], r.value);
      }
    }
  }

  const seriesIds = Array.from(seriesPlatforms.keys());
  const seriesData = new Map<number, TVSeries>();
  for (let i = 0; i < seriesIds.length; i += chunkSize) {
    const chunk = seriesIds.slice(i, i + chunkSize);
    const results = await Promise.allSettled(chunk.map(id => fetchTvDetails(id)));
    for (let j = 0; j < results.length; j++) {
      const r = results[j];
      if (r.status === 'fulfilled' && r.value) {
        seriesData.set(chunk[j], r.value);
      }
    }
  }

  return OTT_PLATFORMS.map(platform => {
    const platformMovies: Movie[] = [];
    const platformSeries: TVSeries[] = [];
    for (const [id, platforms] of moviePlatforms) {
      if (platforms.has(platform.name)) {
        const movie = movies.get(id);
        if (movie) platformMovies.push(movie);
      }
    }
    for (const [id, platforms] of seriesPlatforms) {
      if (platforms.has(platform.name)) {
        const series = seriesData.get(id);
        if (series) platformSeries.push(series);
      }
    }
    return {
      providerName: platform.name,
      providerId: platform.providerId,
      region: platform.region,
      color: platform.color,
      movies: platformMovies,
      series: platformSeries,
    };
  });
}
