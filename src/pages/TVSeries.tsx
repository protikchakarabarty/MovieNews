import { useState, useEffect } from 'react';
import SectionTitle from '../components/SectionTitle';
import TVSeriesCard from '../components/TVSeriesCard';
import { GridSkeleton } from '../components/LoadingSkeleton';
import { movieService } from '../services/movieService';
import type { TVSeries } from '../types';
import './TVSeries.css';

export default function TVSeriesPage() {
  const [statusFilter, setStatusFilter] = useState<'All' | TVSeries['status']>('All');
  const [sortBy, setSortBy] = useState<'imdb' | 'year'>('imdb');
  const [loading, setLoading] = useState(false);
  const [liveSeries, setLiveSeries] = useState<TVSeries[]>([]);

  const hasLive = movieService.hasLiveData();

  useEffect(() => {
    if (!hasLive) return;
    let cancelled = false;

    const fetchLive = async () => {
      setLoading(true);
      try {
        const data = await movieService.fetchTrendingSeries();
        if (!cancelled && data) setLiveSeries(data);
      } catch {
        // silent fallback
      }
      if (!cancelled) setLoading(false);
    };

    fetchLive();
    return () => { cancelled = true; };
  }, [hasLive]);

  const mockSeries = movieService.getAllSeries();
  const allSeries = liveSeries.length > 0 ? liveSeries : mockSeries;

  let liveFiltered = statusFilter === 'All'
    ? allSeries
    : allSeries.filter(s => s.status === statusFilter);

  const mockFiltered = statusFilter === 'All'
    ? mockSeries
    : mockSeries.filter(s => s.status === statusFilter);

  const showingFallback = liveSeries.length > 0 && liveFiltered.length === 0 && mockFiltered.length > 0;
  const displayed = showingFallback ? mockFiltered : liveFiltered;
  const filtered = [...displayed].sort((a, b) => {
    if (sortBy === 'imdb') {
      const aScore = a.ratings.imdb ? parseFloat(a.ratings.imdb) : (a.ratings.tmdb ?? 0);
      const bScore = b.ratings.imdb ? parseFloat(b.ratings.imdb) : (b.ratings.tmdb ?? 0);
      return bScore - aScore;
    }
    return b.year - a.year;
  });

  return (
    <div className="tvseries-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">TV Series</h1>
          <p className="page-subtitle">Web series, TV shows, and OTT originals</p>
        </div>
        {liveSeries.length > 0 && (
          <span className="live-badge">
            <span className="live-dot" /> LIVE
          </span>
        )}
      </div>

      <div className="page-body">
        <div className="series-controls">
          <div className="series-status-filters">
            {['All', 'Ongoing', 'Completed', 'Upcoming'].map(s => (
              <button
                key={s}
                className={`series-filter-btn ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s as any)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="series-sort">
            <span className="series-sort-label">Sort:</span>
            <button
              className={`series-sort-btn ${sortBy === 'imdb' ? 'active' : ''}`}
              onClick={() => setSortBy('imdb')}
            >
              IMDb Rating
            </button>
            <button
              className={`series-sort-btn ${sortBy === 'year' ? 'active' : ''}`}
              onClick={() => setSortBy('year')}
            >
              Latest
            </button>
          </div>
        </div>

        {loading ? (
          <GridSkeleton count={8} />
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM4 6h2v2H4V6zm0 4h2v2H4v-2zm0 4h2v2H4v-2zm4-8h12v10H8V6z" />
              </svg>
            </div>
            <h3>No series found</h3>
            <p>Try selecting a different status filter.</p>
          </div>
        ) : (
          <div className="series-grid">
            {showingFallback && (
              <div className="series-fallback-notice">
                No live TMDB results for <strong>{statusFilter}</strong>. Showing cached data.
              </div>
            )}
            {filtered.map(s => (
              <TVSeriesCard key={s.id} item={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
