export interface CastMember {
  name: string;
  character: string;
}

export interface Movie {
  id: number;
  title: string;
  poster: string;
  backdrop: string;
  year: number;
  genre: string[];
  director: string;
  cast: string[];
  castWithRoles?: CastMember[];
  story: string;
  releaseDate: string;
  runtime: string;
  language: string;
  industry: 'Hollywood' | 'Bollywood' | 'Tamil' | 'Telugu' | 'Bengali' | 'Other';
  platform?: string;
  trailer?: string;
  trailerKey?: string;
  imdbId?: string;
  voteCount?: number;
  ratings: {
    tmdb?: number;
    imdb?: string;
    rottenTomatoes?: string;
  };
  boxOffice?: BoxOffice;
  isTrending?: boolean;
  isFeatured?: boolean;
  similar?: Movie[];
  recommendations?: Movie[];
}

export interface Episode {
  id: number;
  name: string;
  episodeNumber: number;
  seasonNumber: number;
  airDate: string;
  still: string;
  overview: string;
  voteAverage: number;
}

export interface Season {
  id: number;
  seasonNumber: number;
  name: string;
  episodeCount: number;
  overview: string;
  poster: string;
  airDate: string;
  episodes: Episode[];
}

export interface TVSeries {
  id: number;
  title: string;
  poster: string;
  backdrop: string;
  year: number;
  genre: string[];
  creator: string;
  cast: string[];
  castWithRoles?: CastMember[];
  story: string;
  releaseDate: string;
  seasons: number;
  episodes: number;
  seasonDetails?: Season[];
  language: string;
  platform: string;
  trailer?: string;
  trailerKey?: string;
  imdbId?: string;
  ratings: {
    tmdb?: number;
    imdb?: string;
    rottenTomatoes?: string;
  };
  isTrending?: boolean;
  status: 'Ongoing' | 'Completed' | 'Upcoming';
  similar?: TVSeries[];
  recommendations?: TVSeries[];
}

export interface NewsArticle {
  id: number;
  title: string;
  summary: string;
  content: string;
  image: string;
  date: string;
  category: NewsCategory;
  industry: Industry;
  url: string;
  source: string;
  relatedMovieId?: number;
}

export type NewsCategory = 'Release Date' | 'Trailer' | 'Teaser Trailer' | 'Casting' | 'Review' | 'Production' | 'Update';
export type Industry = 'Hollywood' | 'Bollywood' | 'Tamil' | 'Telugu' | 'Bengali' | 'Malayalam' | 'Kannada' | 'OTT' | 'TV Series' | 'MOVIE NEWS';

export interface BoxOffice {
  openingDay: string;
  worldwideCollection: string;
  budget: string;
  profit: string;
  verdict: 'Hit' | 'Average' | 'Flop';
  highestGrossing?: boolean;
}

export interface Trailer {
  id: number;
  title: string;
  thumbnail: string;
  url: string;
  trailerKey?: string;
  releaseDate: string;
  type: 'Trailer' | 'Teaser' | 'Teaser Trailer';
  movieId?: number;
  seriesId?: number;
  industry: string;
  contentType: 'movie' | 'series';
  language?: string;
}

export interface PersonCredit {
  id: number;
  title: string;
  mediaType: 'movie' | 'tv';
  character?: string;
  job?: string;
  department?: string;
  releaseDate?: string;
  poster?: string;
  voteAverage: number;
}

export interface Person {
  id: number;
  name: string;
  profile: string;
  department: string;
  knownFor: { title: string; id: number; mediaType: 'movie' | 'tv' }[];
  biography?: string;
  birthday?: string;
  deathday?: string;
  placeOfBirth?: string;
  age?: number;
  alsoKnownAs?: string[];
  gender?: number;
  popularity?: number;
  credits?: PersonCredit[];
  movieCreditsCount?: number;
  tvCreditsCount?: number;
}

export interface SearchResult {
  movies: Movie[];
  series: TVSeries[];
  actors: Person[];
  directors: Person[];
}

export interface Review {
  videoId: string;
  title: string;
  thumbnail: string;
  channelName: string;
  publishedAt: string;
  viewCount?: number;
  movieTitle: string;
  movieId: number;
  moviePoster?: string;
  isMovie: boolean;
}
