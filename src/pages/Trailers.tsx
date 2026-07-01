import { useState, useEffect, useMemo } from 'react';
import SafeImage from '../components/SafeImage';
import SectionTitle from '../components/SectionTitle';
import { GridSkeleton } from '../components/LoadingSkeleton';
import { movieService } from '../services/movieService';
import type { Trailer } from '../types';
import './Trailers.css';

interface FilterTab {
  id: string;
  label: string;
}

const FILTER_TABS: FilterTab[] = [
  { id: 'all', label: 'All Trailers' },
  { id: 'movie', label: 'Movie Trailers' },
  { id: 'series', label: 'TV Series Trailers' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'bollywood', label: 'Bollywood' },
  { id: 'tamil', label: 'Tamil' },
  { id: 'telugu', label: 'Telugu' },
  { id: 'bengali', label: 'Bengali' },
];

function matchesFilter(trailer: Trailer, filterId: string): boolean {
  switch (filterId) {
    case 'all': return true;
    case 'movie': return trailer.contentType === 'movie';
    case 'series': return trailer.contentType === 'series';
    case 'hollywood': return trailer.contentType === 'movie' && trailer.industry === 'Hollywood';
    case 'bollywood': return trailer.contentType === 'movie' && trailer.industry === 'Bollywood';
    case 'tamil': return trailer.contentType === 'movie' && trailer.industry === 'Tamil';
    case 'telugu': return trailer.contentType === 'movie' && trailer.industry === 'Telugu';
    case 'bengali': return trailer.contentType === 'movie' && trailer.industry === 'Bengali';
    default: return true;
  }
}

export default function Trailers() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [liveTrailers, setLiveTrailers] = useState<Trailer[]>([]);
  const [playingTrailer, setPlayingTrailer] = useState<Trailer | null>(null);

  const hasLiveTmdb = movieService.hasLiveData();

  useEffect(() => {
    if (!hasLiveTmdb) return;
    let cancelled = false;
    setLoading(true);

    movieService.fetchLiveTrailers().then(data => {
      if (!cancelled && data.length > 0) setLiveTrailers(data);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [hasLiveTmdb]);

  const allTrailers = useMemo(() =>
    liveTrailers.length > 0 ? liveTrailers : movieService.getTrailers(),
    [liveTrailers]
  );

  const filtered = useMemo(() =>
    activeFilter === 'all' ? allTrailers : allTrailers.filter(t => matchesFilter(t, activeFilter)),
    [allTrailers, activeFilter]
  );

  const movieCount = useMemo(() => allTrailers.filter(t => t.contentType === 'movie').length, [allTrailers]);
  const seriesCount = useMemo(() => allTrailers.filter(t => t.contentType === 'series').length, [allTrailers]);

  const handlePlay = (trailer: Trailer) => {
    if (!trailer.trailerKey) return;
    setPlayingTrailer(trailer);
  };

  const handleCloseModal = () => setPlayingTrailer(null);

  return (
    <div className="trailers-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Trailers & Teasers</h1>
          <p className="page-subtitle">
            {liveTrailers.length > 0
              ? `${movieCount} Movies · ${seriesCount} Series — Latest trailers, teasers, and previews`
              : 'Latest trailers, teasers, and previews'}
          </p>
        </div>
      </div>

      <div className="page-body">
        <div className="trailer-filters">
          {FILTER_TABS.map(f => (
            <button
              key={f.id}
              className={`trailer-filter-btn ${activeFilter === f.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <GridSkeleton count={6} type="news" />
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M10 8v8l5-4-5-4zm9-5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
              </svg>
            </div>
            <h3>No trailers found</h3>
            <p>Try selecting a different filter.</p>
          </div>
        ) : (
          <>
            <p className="trailer-count">{filtered.length} trailer{filtered.length !== 1 ? 's' : ''}</p>
            <div className="trailer-grid">
              {filtered.map(trailer => (
                <div
                  key={trailer.id}
                  className="trailer-card"
                  onClick={() => handlePlay(trailer)}
                >
                  <div className="trailer-thumbnail">
                    <SafeImage src={trailer.thumbnail} alt={trailer.title} type="thumbnail" />
                    <div className="trailer-play-overlay">
                      <div className="trailer-play-btn">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                    <div className="trailer-type-badge">{trailer.type}</div>
                    <div className={`trailer-industry-badge badge-${trailer.industry?.toLowerCase() || 'other'}`}>
                      {trailer.industry}
                    </div>
                    <div className={`trailer-content-badge ${trailer.contentType === 'movie' ? 'badge-movie' : 'badge-series'}`}>
                      {trailer.contentType === 'movie' ? 'MOVIE' : 'SERIES'}
                    </div>
                  </div>
                  <div className="trailer-info">
                    <h3 className="trailer-title">{trailer.title}</h3>
                    <div className="trailer-meta">
                      <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
                        <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
                      </svg>
                      <span className="trailer-date">{trailer.releaseDate}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {playingTrailer && (
        <div className="trailer-modal-overlay" onClick={handleCloseModal}>
          <div className="trailer-modal" onClick={e => e.stopPropagation()}>
            <button className="trailer-modal-close" onClick={handleCloseModal}>
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
            <h3 className="trailer-modal-title">{playingTrailer.title}</h3>
            <div className="trailer-modal-embed">
              <iframe
                src={`https://www.youtube.com/embed/${playingTrailer.trailerKey}?autoplay=1&rel=0`}
                title={playingTrailer.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
