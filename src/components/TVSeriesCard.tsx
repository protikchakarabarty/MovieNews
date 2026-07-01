import { Link } from 'react-router-dom';
import SafeImage from './SafeImage';
import type { TVSeries } from '../types';
import './MovieCard.css';
import './TVSeriesCard.css';

interface Props {
  item: TVSeries;
  onPlayClick?: (item: TVSeries) => void;
}

export default function TVSeriesCard({ item, onPlayClick }: Props) {
  const { ratings } = item;

  function handlePlay(e: React.MouseEvent) {
    if (onPlayClick) {
      e.preventDefault();
      e.stopPropagation();
      onPlayClick(item);
    }
  }

  return (
    <Link to={`/series/${item.id}`} className="tvseries-card">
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
        <div className="movie-card-language">{item.language}</div>
        <div className="movie-card-type-badge">SERIES</div>
      </div>
      <div className="tvseries-card-body">
        <h3 className="tvseries-card-title">{item.title}</h3>
        <div className="tvseries-card-meta-row">
          {item.year > 0 && <span className="tvseries-card-year">{item.year}</span>}
          {item.year > 0 && item.releaseDate && item.releaseDate !== 'TBA' && <span className="tvseries-card-dot">·</span>}
          {item.releaseDate && item.releaseDate !== 'TBA' && <span className="tvseries-card-release">{item.releaseDate}</span>}
        </div>
        {(item.seasons > 0 || item.episodes > 0) && (
          <div className="tvseries-card-episode-meta">
            {item.seasons > 0 && <span>{item.seasons} Season{item.seasons !== 1 ? 's' : ''}</span>}
            {item.seasons > 0 && item.episodes > 0 && <span className="tvseries-card-dot">·</span>}
            {item.episodes > 0 && <span>{item.episodes} Episode{item.episodes !== 1 ? 's' : ''}</span>}
          </div>
        )}
        <div className="tvseries-card-ratings-row">
          {ratings.imdb !== undefined && ratings.imdb !== null && ratings.imdb !== 'N/A' && (
            <span className="tvseries-card-imdb">
              <svg viewBox="0 0 24 24" fill="#f5c518" width="14" height="14">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              {parseFloat(ratings.imdb).toFixed(1)}
            </span>
          )}
          {ratings.rottenTomatoes !== undefined && ratings.rottenTomatoes !== null && ratings.rottenTomatoes !== 'N/A' && (
            <span className={`tvseries-card-rt ${parseInt(ratings.rottenTomatoes) >= 60 ? 'fresh' : 'rotten'}`}>
              {ratings.rottenTomatoes}
            </span>
          )}
          {ratings.tmdb !== undefined && ratings.tmdb !== null && ratings.tmdb > 0 && (
            <span className="tvseries-card-tmdb">
              <svg viewBox="0 0 24 24" fill="#01d277" width="14" height="14">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              {ratings.tmdb.toFixed(1)}
            </span>
          )}
        </div>
        {item.genre.length > 0 && (
          <div className="tvseries-card-genres">
            {item.genre.slice(0, 3).map((g, i) => (
              <span key={`g-${g}-${i}`} className="tvseries-card-genre">{g}</span>
            ))}
          </div>
        )}
        <div className="tvseries-card-status-bar">
          <span className={`tvseries-card-status tvseries-card-status-${item.status.toLowerCase()}`}>
            {item.status}
          </span>
        </div>
      </div>
    </Link>
  );
}
