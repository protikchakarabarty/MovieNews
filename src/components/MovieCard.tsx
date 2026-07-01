import { Link } from 'react-router-dom';
import SafeImage from './SafeImage';
import type { Movie, TVSeries } from '../types';
import './MovieCard.css';

interface Props {
  item: Movie | TVSeries;
  type?: 'movie' | 'series';
  onPlayClick?: (item: Movie | TVSeries) => void;
}

export default function MovieCard({ item, type = 'movie', onPlayClick }: Props) {
  const linkTo = type === 'series' ? `/series/${item.id}` : `/movie/${item.id}`;
  const isMovie = 'director' in item;
  const ratings = item.ratings;
  const year = 'year' in item ? item.year : '';
  const language = item.language;

  function handlePlay(e: React.MouseEvent) {
    if (onPlayClick) {
      e.preventDefault();
      e.stopPropagation();
      onPlayClick(item);
    }
  }

  return (
    <Link to={linkTo} className="movie-card">
      <div className="movie-card-poster">
        <SafeImage src={item.poster} alt={item.title} type="poster" />
        <div className="movie-card-overlay" onClick={handlePlay}>
          <span className="movie-card-play">
            <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </div>
        {ratings.imdb !== undefined && ratings.imdb !== null && ratings.imdb !== 'N/A' && (
          <div className="movie-card-rating-badge">
            <svg viewBox="0 0 24 24" fill="#f5c518" width="12" height="12">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            {parseFloat(ratings.imdb).toFixed(1)}
          </div>
        )}
        {!ratings.imdb && ratings.tmdb !== undefined && ratings.tmdb !== null && ratings.tmdb > 0 && (
          <div className="movie-card-rating-badge">
            <svg viewBox="0 0 24 24" fill="#01d277" width="12" height="12">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            {ratings.tmdb.toFixed(1)}
          </div>
        )}
        <div className="movie-card-language">{language}</div>
        <div className="movie-card-type-badge">{type === 'series' ? 'SERIES' : (item as Movie).industry?.toUpperCase()}</div>
      </div>
      <div className="movie-card-body">
        <h3 className="movie-card-title">{item.title}</h3>
        <div className="movie-card-meta-row">
          <span className="movie-card-year">{year}</span>
          <span className="movie-card-dot">·</span>
          <span className="movie-card-release">{item.releaseDate}</span>
          {isMovie && (item as Movie).runtime && (item as Movie).runtime !== 'N/A' && (
            <>
              <span className="movie-card-dot">·</span>
              <span className="movie-card-runtime">{(item as Movie).runtime}</span>
            </>
          )}
        </div>
        {type === 'series' && ((item as TVSeries).seasons > 0 || (item as TVSeries).episodes > 0) && (
          <div className="movie-card-series-meta">
            {(item as TVSeries).seasons > 0 && (
              <span>{(item as TVSeries).seasons} Season{(item as TVSeries).seasons !== 1 ? 's' : ''}</span>
            )}
            {(item as TVSeries).seasons > 0 && (item as TVSeries).episodes > 0 && (
              <span className="movie-card-series-dot">·</span>
            )}
            {(item as TVSeries).episodes > 0 && (
              <span>{(item as TVSeries).episodes} Episode{(item as TVSeries).episodes !== 1 ? 's' : ''}</span>
            )}
          </div>
        )}
        {ratings.rottenTomatoes !== undefined && ratings.rottenTomatoes !== null && ratings.rottenTomatoes !== 'N/A' && (
          <div className="movie-card-rt">
            <span className={`movie-card-rt-score ${parseInt(ratings.rottenTomatoes) >= 60 ? 'fresh' : 'rotten'}`}>
              {ratings.rottenTomatoes}
            </span>
            <span className="movie-card-rt-label">RT</span>
          </div>
        )}
        <div className="movie-card-genres">
          {item.genre.slice(0, 3).map((g, i) => (
            <span key={`g-${g}-${i}`} className="movie-card-genre">{g}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
