import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SafeImage from '../components/SafeImage';
import { movieService } from '../services/movieService';
import './BoxOffice.css';

const verdictColors: Record<string, string> = {
  Blockbuster: '#4caf50',
  Hit: '#2196f3',
  Average: '#ff9800',
  Flop: '#f44336',
  Disaster: '#9c27b0',
};

function normalizeToUsd(s: string): number {
  if (s === 'N/A' || !s) return 0;
  const val = parseFloat(s.replace(/[$,₹]/g, '')) || 0;
  if (s.includes('B')) return val * 1_000_000_000;
  if (s.includes('M')) return val * 1_000_000;
  if (s.includes('Cr')) return val * 13_000_000;
  if (s.includes('$')) return val;
  if (s.includes('₹')) return val * 12_000;
  return val;
}

interface CombinedEntry {
  movieId: number;
  poster: string;
  movieTitle: string;
  industry: string;
  year: number;
  openingDay: string;
  worldwideCollection: string;
  budget: string;
  profit: string;
  verdict: string;
  isLive?: boolean;
}

export default function BoxOffice() {
  const [sortBy, setSortBy] = useState<'collection' | 'opening' | 'budget'>('collection');
  const [loading, setLoading] = useState(false);
  const [liveEntries, setLiveEntries] = useState<CombinedEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    movieService.fetchBoxOffice().then(data => {
      if (!cancelled) setLiveEntries(data);
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const hasLiveEntries = liveEntries.some(e => e.isLive);

  const sorted = [...liveEntries].sort((a, b) => {
    if (sortBy === 'opening') return normalizeToUsd(b.openingDay) - normalizeToUsd(a.openingDay);
    if (sortBy === 'budget') return normalizeToUsd(b.budget) - normalizeToUsd(a.budget);
    return normalizeToUsd(b.worldwideCollection) - normalizeToUsd(a.worldwideCollection);
  });

  return (
    <div className="boxoffice-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Box Office</h1>
          <p className="page-subtitle">Collections, budgets, and verdicts</p>
        </div>
        {hasLiveEntries && (
          <span className="live-badge">
            <span className="live-dot" /> Live Data
          </span>
        )}
      </div>

      <div className="page-body">
        <div className="bo-controls">
          <div className="bo-sort">
            <span className="bo-sort-label">Sort by:</span>
            {[
              { key: 'collection' as const, label: 'Worldwide Collection' },
              { key: 'opening' as const, label: 'Opening Day' },
              { key: 'budget' as const, label: 'Budget' },
            ].map(s => (
              <button
                key={s.key}
                className={`bo-sort-btn ${sortBy === s.key ? 'active' : ''}`}
                onClick={() => setSortBy(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="bo-count">{sorted.length} entries</span>
        </div>

        {loading ? (
          <div className="bo-table-skeleton">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="bo-skeleton-row">
                <div className="skeleton-line w-10" />
                <div className="skeleton-poster-sm" />
                <div className="skeleton-line w-40" />
                <div className="skeleton-line w-20" />
                <div className="skeleton-line w-25" />
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M11 17h2v-6h-2v6zm1-15C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zM11 9h2V7h-2v2z" />
              </svg>
            </div>
            <h3>Real box office data is not available yet</h3>
            <p>TMDB does not have budget or revenue information for the movies currently loaded.</p>
          </div>
        ) : (
          <div className="bo-table">
            <div className="bo-table-header">
              <span className="bo-col-rank">#</span>
              <span className="bo-col-poster"></span>
              <span className="bo-col-title">Movie</span>
              <span className="bo-col-opening">Opening Day</span>
              <span className="bo-col-worldwide">Worldwide</span>
              <span className="bo-col-budget">Budget</span>
              <span className="bo-col-profit">Profit</span>
              <span className="bo-col-verdict">Verdict</span>
            </div>
            {sorted.map((entry, i) => (
              <Link
                key={entry.movieId}
                to={`/movie/${entry.movieId}`}
                className={`bo-table-row ${i === 0 ? 'bo-top' : ''}`}
              >
                <span className="bo-col-rank">
                  {i === 0 ? <span className="bo-crown">👑</span>
                  : i === 1 ? <span className="bo-medal">🥈</span>
                  : i === 2 ? <span className="bo-medal">🥉</span>
                  : `#${i + 1}`}
                </span>
                <span className="bo-col-poster">
                  <SafeImage src={entry.poster} alt="" type="poster" className="bo-poster-img" />
                </span>
                <span className="bo-col-title">
                  <span className="bo-movie-title">
                    {entry.movieTitle}
                    {entry.isLive && <span className="bo-live-tag">LIVE</span>}
                  </span>
                  <span className="bo-movie-industry">{entry.industry} · {entry.year}</span>
                </span>
                <span className="bo-col-opening">{entry.openingDay}</span>
                <span className="bo-col-worldwide">{entry.worldwideCollection}</span>
                <span className="bo-col-budget">{entry.budget}</span>
                <span className="bo-col-profit">{entry.profit}</span>
                <span className="bo-col-verdict">
                  <span
                    className="bo-verdict"
                    style={{
                      color: verdictColors[entry.verdict] || '#fff',
                      background: `${verdictColors[entry.verdict] || '#fff'}12`,
                      borderColor: `${verdictColors[entry.verdict] || '#fff'}25`,
                    }}
                  >
                    {entry.verdict}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
