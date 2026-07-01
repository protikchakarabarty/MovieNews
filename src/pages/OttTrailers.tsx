import { useState, useEffect } from 'react';
import MovieCard from '../components/MovieCard';
import TVSeriesCard from '../components/TVSeriesCard';
import { movieService } from '../services/movieService';
import type { OttPlatformContent } from '../api/tmdb';
import type { Movie, TVSeries } from '../types';
import './OttTrailers.css';

export default function OttTrailers() {
  const [platforms, setPlatforms] = useState<OttPlatformContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePlatform, setActivePlatform] = useState<string>('All');
  const [trailerUrl, setTrailerUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    movieService.fetchOttContent().then(data => {
      if (!cancelled) setPlatforms(data);
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const filtered = activePlatform === 'All'
    ? platforms
    : platforms.filter(p => p.providerName === activePlatform);

  const allItems = platforms.reduce((sum, p) => sum + p.movies.length + p.series.length, 0);

  function handlePlayClick(item: Movie | TVSeries) {
    if (item.trailerKey) {
      setTrailerUrl(`https://www.youtube.com/watch?v=${item.trailerKey}`);
    }
  }

  return (
    <div className="ott-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">OTT Movie & Series</h1>
          <p className="page-subtitle">Movies and series streaming on popular platforms</p>
        </div>
        {allItems > 0 && (
          <span className="live-badge">
            <span className="live-dot" /> Live Data
          </span>
        )}
      </div>

      <div className="page-body">
        <div className="ott-platform-filters">
          <button
            className={`ott-filter-btn ${activePlatform === 'All' ? 'active' : ''}`}
            onClick={() => setActivePlatform('All')}
          >
            All Platforms
          </button>
          {platforms.map(p => (
            <button
              key={p.providerName}
              className={`ott-filter-btn ${activePlatform === p.providerName ? 'active' : ''}`}
              style={activePlatform === p.providerName ? { borderColor: p.color, color: p.color } : {}}
              onClick={() => setActivePlatform(p.providerName)}
            >
              {p.providerName}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="ott-loading">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="ott-platform-skeleton">
                <div className="skeleton-line w-40" />
                <div className="ott-grid-skeleton">
                  {Array.from({ length: 4 }, (_, j) => (
                    <div key={j} className="ott-card-skeleton">
                      <div className="skeleton-poster" />
                      <div className="skeleton-line w-60" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : allItems === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M10 8v8l5-4-5-4zm9-5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
              </svg>
            </div>
            <h3>No OTT trailers available</h3>
            <p>Connect a TMDB API key to see trailers for movies and series on streaming platforms.</p>
          </div>
        ) : (
          <div className="ott-sections">
            {filtered.map(platform => {
              const hasAny = platform.movies.length > 0 || platform.series.length > 0;
              if (!hasAny) return null;

              return (
                <section key={platform.providerName} className="ott-platform-section">
                  <div className="ott-platform-header" style={{ borderLeftColor: platform.color }}>
                    <span className="ott-platform-name" style={{ color: platform.color }}>
                      {platform.providerName}
                    </span>
                    <span className="ott-platform-count">
                      {platform.movies.length + platform.series.length} titles
                    </span>
                  </div>

                  {platform.movies.length > 0 && (
                    <div className="ott-content-block">
                      <h3 className="ott-content-type">Movies</h3>
                      <div className="ott-grid">
                        {platform.movies.map(movie => (
                          <MovieCard key={`m-${movie.id}`} item={movie} type="movie" onPlayClick={handlePlayClick} />
                        ))}
                      </div>
                    </div>
                  )}

                  {platform.series.length > 0 && (
                    <div className="ott-content-block">
                      <h3 className="ott-content-type">Series</h3>
                      <div className="ott-grid">
                        {platform.series.map(series => (
                          <TVSeriesCard key={`s-${series.id}`} item={series} onPlayClick={handlePlayClick} />
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {trailerUrl && (
        <div className="ott-modal" onClick={() => setTrailerUrl(null)}>
          <div className="ott-modal-content" onClick={e => e.stopPropagation()}>
            <button className="ott-modal-close" onClick={() => setTrailerUrl(null)}>
              <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${trailerUrl.split('v=')[1]}?autoplay=1`}
              title="Trailer"
              className="ott-modal-iframe"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
