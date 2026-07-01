import { movies, featuredMovies, trendingMovies } from '../data/movies';
import { tvSeries, trendingSeries } from '../data/series';
import { newsArticles } from '../data/news';
import { boxOfficeData } from '../data/boxOffice';
import { trailers } from '../data/trailers';
import { people } from '../data/people';
import {
  hasTmdbKey, fetchTrendingMovies, fetchTrendingTv,
  fetchMovieDetails, fetchTvDetails, searchMulti,
  fetchUpcomingMovies, fetchNowPlaying, fetchPopularMovies,
  fetchTopRatedMovies, fetchTrendingWithVideosAll, fetchMoviesByIndustry, fetchMovieReviews,
  fetchUpcomingMoviesByLanguage, fetchUpcomingTvByLanguage, fetchMovieVideos,
  fetchOttTrailers, fetchPopularPeople, fetchPersonDetails, fetchPersonCredits,
  fetchAnimeMovies, fetchAnimeSeries,
} from '../api/tmdb';
import type { OttPlatformContent } from '../api/tmdb';
import { fetchMovieNews, hasNewsApiKey } from '../api/newsApi';
import { fetchRssNewsByIndustry, hasRssNews } from '../api/rssNews';
import { fetchAllIndustryNews, getNewsDataKey } from '../api/newsDataApi';
import { searchYoutubeReview, hasYoutubeKey } from '../api/youtube';
import type { YoutubeReviewResult } from '../api/youtube';
import type { Movie, TVSeries, NewsArticle, Trailer, Person, PersonCredit, SearchResult, Industry, Review } from '../types';
import type { BoxOfficeEntry } from '../data/boxOffice';
import type { TmdbReview } from '../api/tmdb';

const RSS_INDUSTRIES: Industry[] = ['Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Bengali', 'OTT'];

const FALLBACK_CACHE_KEY = 'yt-review-last-batch';
const FALLBACK_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;

const FALLBACK_REVIEWS: Review[] = [
  {
    videoId: '3PkkHr1pvcA', title: 'Avengers: Endgame - Movie Review', thumbnail: 'https://i.ytimg.com/vi/3PkkHr1pvcA/mqdefault.jpg',
    channelName: 'Chris Stuckmann', publishedAt: '2019-04-23T12:00:00Z', viewCount: 2500000,
    movieTitle: 'Avengers: Endgame', movieId: 299534, isMovie: true,
  },
  {
    videoId: 'R3QFsYLvYlY', title: 'Spider-Man: No Way Home - Movie Review', thumbnail: 'https://i.ytimg.com/vi/R3QFsYLvYlY/mqdefault.jpg',
    channelName: 'Jeremy Jahns', publishedAt: '2021-12-15T12:00:00Z', viewCount: 1800000,
    movieTitle: 'Spider-Man: No Way Home', movieId: 634649, isMovie: true,
  },
  {
    videoId: 'EXeTwQWrcwY', title: 'The Dark Knight - Movie Review', thumbnail: 'https://i.ytimg.com/vi/EXeTwQWrcwY/mqdefault.jpg',
    channelName: 'Chris Stuckmann', publishedAt: '2018-07-18T12:00:00Z', viewCount: 3200000,
    movieTitle: 'The Dark Knight', movieId: 155, isMovie: true,
  },
  {
    videoId: 'zSWdZVtXT7E', title: 'Interstellar - Movie Review', thumbnail: 'https://i.ytimg.com/vi/zSWdZVtXT7E/mqdefault.jpg',
    channelName: 'Chris Stuckmann', publishedAt: '2014-11-05T12:00:00Z', viewCount: 4500000,
    movieTitle: 'Interstellar', movieId: 157336, isMovie: true,
  },
  {
    videoId: '7k3ZuXU1V1I', title: 'Stranger Things 4 - Season Review', thumbnail: 'https://i.ytimg.com/vi/7k3ZuXU1V1I/mqdefault.jpg',
    channelName: 'Schaffrillas Productions', publishedAt: '2022-07-01T12:00:00Z', viewCount: 890000,
    movieTitle: 'Stranger Things', movieId: 66732, isMovie: false,
  },
  {
    videoId: 'J4Y3F2FbZMs', title: 'Avengers: Infinity War - Movie Review', thumbnail: 'https://i.ytimg.com/vi/J4Y3F2FbZMs/mqdefault.jpg',
    channelName: 'Chris Stuckmann', publishedAt: '2018-04-25T12:00:00Z', viewCount: 2800000,
    movieTitle: 'Avengers: Infinity War', movieId: 299536, isMovie: true,
  },
];

const MOVIE_KEYWORDS = [
  'movie', 'film', 'cinema', 'trailer', 'teaser', 'release',
  'cast', 'director', 'review', 'shooting', 'production',
  'sequel', 'remake', 'prequel', 'franchise', 'premiere',
  'box office', 'blockbuster', 'debut', 'starring', 'directed by',
  'wraps', 'announced', 'confirmed', 'series', 'season', 'episode',
  'streaming', 'web series', 'ott platform',
  'nominated', 'nomination', 'award', 'film festival',
  'actor', 'actress', 'theater', 'theatre',
  'hit', 'flop', 'record', 'salary', 'filmfare',
  'kollywood', 'tollywood', 'bollywood',
];

const NON_MOVIE_KEYWORDS = [
  'stock', 'earnings', 'quarterly', 'investor', 'merger', 'acquisition',
  'arrest', 'lawsuit', 'divorce', 'engaged',
  'tax', 'legislation', 'policy', 'regulation',
  'covid', 'pandemic', 'vaccine',
  'interview', 'exclusive:',
  'opinion:', 'why i', 'how to',
];

const NON_MOVIE_TITLE_KEYWORDS = [
  'recipe', 'cocktail', 'drink', 'food', 'cooking',
  'fashion', 'beauty', 'makeup',
  'sport', 'game', 'match', 'tournament',
  'weather', 'earthquake', 'storm',
  'politics', 'election', 'vote',
  'crypto', 'bitcoin', 'blockchain',
  'stock', 'market', 'trading',
  'covid', 'virus', 'pandemic',
  'church', 'temple', 'prayer',
  'school', 'college', 'university',
];

function isMovieNews(article: NewsArticle): boolean {
  const text = `${article.title} ${article.summary || ''}`.toLowerCase();
  const title = article.title.toLowerCase();

  const hasNonMovie = NON_MOVIE_KEYWORDS.some(kw => text.includes(kw));
  if (hasNonMovie) return false;

  const hasNonMovieTitle = NON_MOVIE_TITLE_KEYWORDS.some(kw => title.includes(kw));
  const titleHasMovieKw = MOVIE_KEYWORDS.some(kw => title.includes(kw));

  if (hasNonMovieTitle && !titleHasMovieKw) return false;

  const hasKeyword = MOVIE_KEYWORDS.some(kw => text.includes(kw));
  return hasKeyword;
}

function getFallbackBatch(): Review[] | null {
  try {
    const raw = localStorage.getItem(FALLBACK_CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > FALLBACK_CACHE_TTL) {
      localStorage.removeItem(FALLBACK_CACHE_KEY);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function saveFallbackBatch(reviews: Review[]) {
  try {
    localStorage.setItem(FALLBACK_CACHE_KEY, JSON.stringify({
      timestamp: Date.now(),
      data: reviews,
    }));
  } catch { /* silent */ }
}

export const movieService = {
  hasLiveData: () => hasTmdbKey(),
  hasNewsData: () => hasNewsApiKey() || hasRssNews(),

  /* ---- Mock data (sync) ---- */
  getFeaturedMovies: () => featuredMovies,
  getTrendingMovies: () => trendingMovies,
  getAllMovies: () => movies,
  getMovieById: (id: number) => movies.find(m => m.id === id) || null,
  getMoviesByIndustry: (industry: Industry) => movies.filter(m => m.industry === industry),

  getTrendingSeries: () => trendingSeries,
  getAllSeries: () => tvSeries,
  getSeriesById: (id: number) => tvSeries.find(s => s.id === id) || null,

  getAllNews: () => newsArticles,
  getNewsByIndustry: (industry: Industry) => newsArticles.filter(n => n.industry === industry),
  getNewsByCategory: (category: string) => newsArticles.filter(n => n.category === category),

  getBoxOfficeData: () => boxOfficeData,
  getHighestGrossing: () => boxOfficeData.filter(b => b.highestGrossing),

  getTrailers: () => trailers,
  getTrailersByType: (type: Trailer['type']) => trailers.filter(t => t.type === type),

  getAllPeople: () => people,
  getActors: () => people.filter(p => p.department === 'Acting'),
  getDirectors: () => people.filter(p => p.department === 'Directing'),

  search: (query: string): SearchResult => {
    const q = query.toLowerCase().trim();
    if (!q) return { movies: [], series: [], actors: [], directors: [] };

    const filteredMovies = movies.filter(m =>
      m.title.toLowerCase().includes(q) ||
      m.director.toLowerCase().includes(q) ||
      m.cast.some(c => c.toLowerCase().includes(q)) ||
      m.genre.some(g => g.toLowerCase().includes(q))
    );

    const filteredSeries = tvSeries.filter(s =>
      s.title.toLowerCase().includes(q) ||
      s.creator.toLowerCase().includes(q) ||
      s.cast.some(c => c.toLowerCase().includes(q)) ||
      s.genre.some(g => g.toLowerCase().includes(q))
    );

    const filteredPeople = people.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.knownFor.some(k => k.title.toLowerCase().includes(q))
    );

    return {
      movies: filteredMovies,
      series: filteredSeries,
      actors: filteredPeople.filter(p => p.department === 'Acting'),
      directors: filteredPeople.filter(p => p.department === 'Directing'),
    };
  },

  /* ---- Live TMDB methods ---- */
  async fetchTrendingMovies(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchTrendingMovies();
    return data || [];
  },

  async fetchTrendingSeries(): Promise<TVSeries[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchTrendingTv();
    return data || [];
  },

  async fetchMovieDetails(id: number): Promise<Movie | null> {
    if (!hasTmdbKey()) return null;
    return fetchMovieDetails(id);
  },

  async fetchTvDetails(id: number): Promise<TVSeries | null> {
    if (!hasTmdbKey()) return null;
    return fetchTvDetails(id);
  },

  async fetchUpcomingMovies(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchUpcomingMovies();
    return data || [];
  },

  async fetchNowPlaying(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchNowPlaying();
    return data || [];
  },

  async fetchPopularMovies(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchPopularMovies();
    return data || [];
  },

  async fetchTopRatedMovies(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchTopRatedMovies();
    return data || [];
  },

  async fetchMoviesByIndustry(industry: string): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const data = await fetchMoviesByIndustry(industry);
    return data || [];
  },

  async fetchMovieReviews(movieId: number): Promise<TmdbReview[]> {
    if (!hasTmdbKey()) return [];
    return fetchMovieReviews(movieId);
  },

  async fetchMovieVideos(movieId: number): Promise<{ trailerKey?: string; teaserKey?: string }> {
    if (!hasTmdbKey()) return {};
    return fetchMovieVideos(movieId);
  },

  async searchLive(query: string): Promise<{ movies: Movie[]; series: TVSeries[] }> {
    if (!hasTmdbKey() || !query.trim()) {
      const local = this.search(query);
      return { movies: local.movies, series: local.series };
    }
    const tmdb = await searchMulti(query);
    if (!tmdb) {
      const local = this.search(query);
      return { movies: local.movies, series: local.series };
    }
    return tmdb;
  },

  async fetchUpcomingByIndustry(industry: string, pages = 3): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    const langMap: Record<string, string> = {
      Bollywood: 'hi', Tamil: 'ta', Telugu: 'te', Bengali: 'bn', Hollywood: 'en',
    };
    const code = langMap[industry];
    if (!code) return [];
    const all: Movie[] = [];
    const seen = new Set<number>();
    for (let p = 1; p <= pages; p++) {
      const data = await fetchUpcomingMoviesByLanguage(code, p);
      if (!data) break;
      for (const m of data) {
        if (!seen.has(m.id)) { seen.add(m.id); all.push(m); }
      }
      if (data.length < 20) break;
    }
    return all;
  },

  async fetchUpcomingSeriesByLanguage(langCode: string, pages = 3): Promise<TVSeries[]> {
    if (!hasTmdbKey()) return [];
    const all: TVSeries[] = [];
    const seen = new Set<number>();
    for (let p = 1; p <= pages; p++) {
      const data = await fetchUpcomingTvByLanguage(langCode, p);
      if (!data) break;
      for (const s of data) {
        if (!seen.has(s.id)) { seen.add(s.id); all.push(s); }
      }
      if (data.length < 20) break;
    }
    return all;
  },

  async fetchUpcomingPicks(ids: number[]): Promise<Movie[]> {
    if (!hasTmdbKey() || !ids.length) return [];
    const results = await Promise.allSettled(ids.map(id => fetchMovieDetails(id)));
    const movies: Movie[] = [];
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) movies.push(r.value);
    }
    return movies;
  },

  async fetchAnimeMovies(): Promise<Movie[]> {
    if (!hasTmdbKey()) return [];
    return fetchAnimeMovies();
  },

  async fetchAnimeSeries(): Promise<TVSeries[]> {
    if (!hasTmdbKey()) return [];
    return fetchAnimeSeries();
  },

  async fetchTrendingReviews(movieLimit = 6, seriesLimit = 4): Promise<Review[]> {
    localStorage.removeItem('yt-review-last-batch');
    if (!hasTmdbKey() || !hasYoutubeKey()) {
      console.warn('[Reviews] Missing TMDB or YouTube API key, using fallback');
      return getFallbackBatch() || FALLBACK_REVIEWS;
    }
    const [movies, series] = await Promise.all([
      fetchTrendingMovies(),
      fetchTrendingTv(),
    ]);
    if (!movies && !series) {
      console.warn('[Reviews] No trending movies or series found, using fallback');
      return getFallbackBatch() || FALLBACK_REVIEWS;
    }
    console.log(`[Reviews] Fetching reviews for ${movies?.length || 0} movies and ${series?.length || 0} series`);

    const allReviews: Review[] = [];
    const seen = new Set<string>();
    let hadQuotaError = false;

    const processItem = async (
      item: Movie | TVSeries,
      isMovie: boolean
    ) => {
      const title = item.title;
      const year = item.year;
      const id = item.id;
      const result = await searchYoutubeReview(id, title, year, isMovie ? 'movie' : 'series');
      if (!result || seen.has(result.videoId)) return;
      seen.add(result.videoId);
      allReviews.push({
        videoId: result.videoId,
        title: result.title,
        thumbnail: result.thumbnail,
        channelName: result.channelName,
        publishedAt: result.publishedAt,
        viewCount: result.viewCount,
        movieTitle: title,
        movieId: id,
        moviePoster: item.poster,
        isMovie,
      });
      console.log(`[Reviews] Found review for "${title}": ${result.title} (${result.viewCount || 0} views)`);
    };

    const items: { item: Movie | TVSeries; isMovie: boolean }[] = [
      ...(movies || []).slice(0, movieLimit).map(m => ({ item: m, isMovie: true })),
      ...(series || []).slice(0, seriesLimit).map(s => ({ item: s, isMovie: false })),
    ];

    const chunkSize = 5;
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      const results = await Promise.allSettled(chunk.map(({ item, isMovie }) => processItem(item, isMovie)));
      for (const r of results) {
        if (r.status === 'rejected') hadQuotaError = true;
      }
    }

    console.log(`[Reviews] Total reviews found: ${allReviews.length}`);

    if (allReviews.length > 0) {
      saveFallbackBatch(allReviews);
      return allReviews.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    }

    if (hadQuotaError) {
      const batch = getFallbackBatch();
      if (batch) return batch;
    }

    return FALLBACK_REVIEWS;
  },

  /* ---- Live News: Hybrid RSS + NewsAPI + NewsData.io ---- */
  async fetchLiveNews(): Promise<NewsArticle[]> {
    const all: NewsArticle[] = [];
    const seen = new Set<number>();

    // 1. Hollywood from NewsAPI (if key exists)
    if (hasNewsApiKey()) {
      const hollywood = await fetchMovieNews();
      if (hollywood?.length) {
        for (const a of hollywood) {
          if (!seen.has(a.id)) { seen.add(a.id); all.push(a); }
        }
      }
    }

    // 2. Indian industries from Google News RSS (primary)
    const rssResults = await Promise.allSettled(
      RSS_INDUSTRIES.map(ind => fetchRssNewsByIndustry(ind))
    );
    const rssByIndustry: Record<string, NewsArticle[]> = {};
    for (const r of rssResults) {
      if (r.status === 'fulfilled' && r.value.length) {
        for (const a of r.value) {
          if (!rssByIndustry[a.industry]) rssByIndustry[a.industry] = [];
          rssByIndustry[a.industry].push(a);
          if (!seen.has(a.id)) { seen.add(a.id); all.push(a); }
        }
      }
    }

    // 3. Fallback to NewsData.io for industries RSS returned nothing
    const ndKey = getNewsDataKey();
    if (ndKey) {
      const missing = RSS_INDUSTRIES.filter(ind => !rssByIndustry[ind]?.length);
      if (missing.length) {
        const ndAll = await fetchAllIndustryNews();
        if (ndAll?.length) {
          for (const a of ndAll) {
            if (missing.includes(a.industry as Industry) && !seen.has(a.id)) {
              seen.add(a.id);
              all.push(a);
            }
          }
        }
      }
    }

    const filtered = all.filter(isMovieNews);
    console.log(`[News] Filtered ${all.length - filtered.length} non-movie articles out of ${all.length}`);
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  /* ---- Box Office: TMDB only ---- */
  async fetchBoxOffice() {
    const entries: Array<{
      movieId: number; poster: string; movieTitle: string;
      industry: string; year: number; openingDay: string;
      worldwideCollection: string; budget: string; profit: string;
      verdict: string; isLive?: boolean;
    }> = [];

    if (!hasTmdbKey()) return entries;

    const [topRated, nowPlaying] = await Promise.all([
      this.fetchTopRatedMovies(),
      this.fetchNowPlaying(),
    ]);

    const nowPlayingIds = new Set<number>();
    if (nowPlaying) for (const m of nowPlaying) nowPlayingIds.add(m.id);

    const allIds = new Set<number>();
    for (const list of [topRated, nowPlaying]) {
      if (list) for (const m of list) allIds.add(m.id);
    }

    const idArray = Array.from(allIds).slice(0, 30);
    for (let i = 0; i < idArray.length; i += 5) {
      const chunk = idArray.slice(i, i + 5);
      const results = await Promise.allSettled(
        chunk.map(id => fetchMovieDetails(id))
      );
      for (const r of results) {
        if (r.status !== 'fulfilled' || !r.value) continue;
        const m = r.value;
        const bo = m.boxOffice;
        if (!bo || bo.budget === 'N/A' || bo.worldwideCollection === 'N/A') continue;
        entries.push({
          movieId: m.id,
          poster: m.poster,
          movieTitle: m.title,
          industry: m.industry,
          year: m.year,
          openingDay: bo.openingDay,
          worldwideCollection: bo.worldwideCollection,
          budget: bo.budget,
          profit: bo.profit,
          verdict: bo.verdict,
          isLive: nowPlayingIds.has(m.id) || undefined,
        });
      }
    }

    return entries;
  },

  /* ---- Live Trailers method (TMDB) ---- */
  async fetchLiveTrailers(): Promise<Trailer[]> {
    if (!hasTmdbKey()) return [];
    const { movieTrailers, seriesTrailers } = await fetchTrendingWithVideosAll();
    const result: Trailer[] = [];
    let nextId = 1000;

    for (const mt of movieTrailers) {
      result.push({
        id: nextId++,
        title: mt.title,
        thumbnail: mt.poster,
        url: `https://www.youtube.com/watch?v=${mt.trailerKey}`,
        trailerKey: mt.trailerKey,
        releaseDate: mt.releaseDate,
        type: 'Trailer' as const,
        movieId: mt.id,
        industry: mt.industry || 'Other',
        contentType: 'movie',
      });
    }

    for (const st of seriesTrailers) {
      result.push({
        id: nextId++,
        title: st.title,
        thumbnail: st.poster,
        url: `https://www.youtube.com/watch?v=${st.trailerKey}`,
        trailerKey: st.trailerKey,
        releaseDate: st.releaseDate,
        type: 'Trailer' as const,
        seriesId: st.id,
        industry: st.industry || 'Other',
        contentType: 'series',
      });
    }

    return result;
  },

  /* ---- People ---- */
  async fetchPopularPeople(): Promise<Person[]> {
    if (!hasTmdbKey()) return [];
    return fetchPopularPeople();
  },

  async fetchPersonDetails(id: number): Promise<Person | null> {
    if (!hasTmdbKey()) return null;
    return fetchPersonDetails(id);
  },

  async fetchPersonCredits(id: number): Promise<PersonCredit[]> {
    if (!hasTmdbKey()) return [];
    return fetchPersonCredits(id);
  },

  /* ---- OTT Trailers ---- */
  async fetchOttContent(): Promise<OttPlatformContent[]> {
    if (!hasTmdbKey()) return [];
    return fetchOttTrailers();
  },
};
