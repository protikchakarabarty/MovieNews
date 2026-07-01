import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SafeImage from './SafeImage';
import type { Movie } from '../types';
import './HeroSection.css';

interface Props {
  movies: Movie[];
  loading?: boolean;
}

export default function HeroSection({ movies, loading }: Props) {
  const [current, setCurrent] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const movie = movies[current];

  useEffect(() => {
    setImgLoaded(false);
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % movies.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [movies.length]);

  if (loading) {
    return (
      <section className="hero hero-loading">
        <div className="hero-skeleton-backdrop" />
        <div className="hero-overlay" />
        <div className="hero-gradient" />
        <div className="hero-content">
          <div className="hero-info">
            <div className="skeleton-line w-20" style={{ height: 20, marginBottom: 16 }} />
            <div className="skeleton-line w-80 skeleton-line-lg" style={{ marginBottom: 16 }} />
            <div className="skeleton-line w-40" style={{ marginBottom: 20 }} />
            <div className="skeleton-line w-60" style={{ marginBottom: 24 }} />
            <div className="skeleton-line w-30" style={{ height: 44 }} />
          </div>
        </div>
      </section>
    );
  }

  if (!movie) return null;

  return (
    <section className="hero">
      <div className={`hero-backdrop ${imgLoaded ? 'loaded' : ''}`}>
        <SafeImage src={movie.backdrop} alt="" type="backdrop" className="hero-backdrop-img" />
      </div>
      <div className="hero-overlay" />
      <div className="hero-gradient" />

      <div className="hero-content">
        <div className="hero-info">
          <span className="hero-badge">
            <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            Featured Movie
          </span>
          <h1 className="hero-title">{movie.title}</h1>
          <div className="hero-meta">
            <span className="hero-year">{movie.year}</span>
            <span className="hero-separator">|</span>
            <span className="hero-industry">{movie.industry}</span>
            <span className="hero-separator">|</span>
            {movie.ratings.imdb && movie.ratings.imdb !== 'N/A' && (
              <span className="hero-rating">
                <svg viewBox="0 0 24 24" fill="#f5c518" width="16" height="16">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {parseFloat(movie.ratings.imdb).toFixed(1)} / 10
              </span>
            )}
            {!movie.ratings.imdb && movie.ratings.tmdb !== undefined && movie.ratings.tmdb > 0 && (
              <span className="hero-rating">
                <svg viewBox="0 0 24 24" fill="#01d277" width="16" height="16">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {movie.ratings.tmdb.toFixed(1)} / 10
              </span>
            )}
            {movie.ratings.rottenTomatoes && movie.ratings.rottenTomatoes !== 'N/A' && (
              <>
                <span className="hero-separator">|</span>
                <span className="hero-rating-rt">
                  <span className={`rt-dot ${parseInt(movie.ratings.rottenTomatoes) >= 60 ? 'fresh' : 'rotten'}`} />
                  {movie.ratings.rottenTomatoes}
                </span>
              </>
            )}
          </div>
          <div className="hero-genres">
            {movie.genre.map((g, i) => (
              <span key={`g-${g}-${i}`} className="hero-genre">{g}</span>
            ))}
          </div>
          <p className="hero-story">{movie.story.slice(0, 200)}...</p>
          <div className="hero-actions">
            <Link to={`/movie/${movie.id}`} className="hero-btn hero-btn-primary">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M8 5v14l11-7z" />
              </svg>
              Watch Details
            </Link>
            <Link to="/movie-news" className="hero-btn hero-btn-secondary">
              More Info
            </Link>
          </div>
        </div>

        <div className="hero-poster">
          <SafeImage src={movie.poster} alt={movie.title} type="poster" />
        </div>
      </div>

      <div className="hero-dots">
        {movies.map((_, i) => (
          <button
            key={i}
            className={`hero-dot ${i === current ? 'active' : ''}`}
            onClick={() => setCurrent(i)}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
