import { useState, useEffect } from 'react';
import MovieCard from '../components/MovieCard';
import TVSeriesCard from '../components/TVSeriesCard';
import SafeImage from '../components/SafeImage';
import { GridSkeleton } from '../components/LoadingSkeleton';
import ErrorMessage from '../components/ErrorMessage';
import { movieService } from '../services/movieService';
import type { Movie, TVSeries } from '../types';
import './Upcoming.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const industryColors: Record<string, string> = {
  Hollywood: '#f5c518', Bollywood: '#e91e63', Tamil: '#2196f3',
  Telugu: '#4caf50', Bengali: '#ff5722', OTT: '#9c27b0',
};

function isInFuture(dateStr: string): boolean {
  if (!dateStr || dateStr === 'TBA') return true;
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    const now = new Date();
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) return true;
    return d >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  const yearMatch = dateStr.match(/\b(20\d{2})\b/);
  if (yearMatch) return parseInt(yearMatch[1]) >= new Date().getFullYear();
  return true;
}

function getMonthGroup(dateStr: string): string {
  if (!dateStr || dateStr === 'TBA') return 'TBA';
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const yearMatch = dateStr.match(/\b(20\d{2})\b/);
  if (yearMatch) return yearMatch[1];
  return dateStr;
}

function isCurrentMonth(dateStr: string): boolean {
  const now = new Date();
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function groupSortValue(key: string): number {
  if (key === 'This Month') return -Infinity;
  if (key === 'TBA') return Infinity;
  const d = new Date(key);
  if (!isNaN(d.getTime())) return d.getTime();
  const yearMatch = key.match(/^(\d{4})$/);
  if (yearMatch) return new Date(`${yearMatch[1]}-01-01`).getTime();
  return 0;
}

function getDaysUntil(dateStr: string) {
  if (!dateStr || dateStr === 'TBA') return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  const diff = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) {
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) return 'Earlier this month';
    return 'Released';
  }
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return `In ${diff} days`;
}

function seriesIndustry(s: TVSeries): string {
  const langMap: Record<string, string> = {
    English: 'Hollywood', Hindi: 'Bollywood', Tamil: 'Tamil',
    Telugu: 'Telugu', Bengali: 'Bengali',
  };
  return langMap[s.language] || 'OTT';
}

type UpcomingItem = {
  id: number;
  title: string;
  poster: string;
  genre: string[];
  industry: string;
  releaseDate: string;
  kind: 'movie' | 'series';
  year: number;
};

export default function Upcoming() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<UpcomingItem[]>([]);
  const [filterIndustry, setFilterIndustry] = useState('All');
  const [trailerMap, setTrailerMap] = useState<Record<number, { trailerKey?: string; teaserKey?: string }>>({});
  const [activeTrailer, setActiveTrailer] = useState<{ key: string; title: string } | null>(null);

  const UPCOMING_PICKS = [969681, 1368337]; // Spider-Man: Brand New Day, The Odyssey

  const hasLive = movieService.hasLiveData();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchData = async () => {
      let movies: Movie[] = [];
      let series: TVSeries[] = [];

      if (hasLive) {
        const [upcoming, hollywood, bollywood, tamil, telugu, bangla, seriesEn, seriesHi, seriesTa, seriesTe, seriesBn, picks] = await Promise.all([
          movieService.fetchUpcomingMovies(),
          movieService.fetchUpcomingByIndustry('Hollywood'),
          movieService.fetchUpcomingByIndustry('Bollywood'),
          movieService.fetchUpcomingByIndustry('Tamil'),
          movieService.fetchUpcomingByIndustry('Telugu'),
          movieService.fetchUpcomingByIndustry('Bengali'),
          movieService.fetchUpcomingSeriesByLanguage('en'),
          movieService.fetchUpcomingSeriesByLanguage('hi'),
          movieService.fetchUpcomingSeriesByLanguage('ta'),
          movieService.fetchUpcomingSeriesByLanguage('te'),
          movieService.fetchUpcomingSeriesByLanguage('bn'),
          movieService.fetchUpcomingPicks(UPCOMING_PICKS),
        ]);

        const seen = new Set<number>();
        for (const list of [upcoming, hollywood, bollywood, tamil, telugu, bangla, picks]) {
          if (!list) continue;
          for (const m of list) {
            if (!seen.has(m.id) && isInFuture(m.releaseDate)) {
              seen.add(m.id);
              movies.push(m);
            }
          }
        }

        const seriesSeen = new Set<number>();
        for (const list of [seriesEn, seriesHi, seriesTa, seriesTe, seriesBn]) {
          if (!list) continue;
          for (const s of list) {
            if (!seriesSeen.has(s.id) && isInFuture(s.releaseDate)) {
              seriesSeen.add(s.id);
              series.push(s);
            }
          }
        }

        // No mock data — only real TMDB data
      } else {
        const allMovies = movieService.getAllMovies();
        const allSeries = movieService.getAllSeries();
        movies = allMovies.filter(m => isInFuture(m.releaseDate));
        series = allSeries.filter(s => isInFuture(s.releaseDate));
      }

      const combined: UpcomingItem[] = [
        ...movies.map(m => ({ ...m, kind: 'movie' as const })),
        ...series.map(s => ({
          ...s,
          industry: seriesIndustry(s),
          kind: 'series' as const,
        })),
      ];

      combined.sort((a, b) => {
        if (a.releaseDate === 'TBA' && b.releaseDate === 'TBA') return 0;
        if (a.releaseDate === 'TBA') return 1;
        if (b.releaseDate === 'TBA') return -1;
        const da = new Date(a.releaseDate);
        const db = new Date(b.releaseDate);
        if (!isNaN(da.getTime()) && !isNaN(db.getTime())) return da.getTime() - db.getTime();
        if (!isNaN(da.getTime())) return -1;
        if (!isNaN(db.getTime())) return 1;
        return a.year - b.year;
      });

      if (!cancelled) {
        setItems(combined);

        // Batch-fetch trailers for movie entries
        if (hasLive) {
          const movieIds = combined.filter(i => i.kind === 'movie').map(i => i.id);
          const chunks: number[][] = [];
          for (let i = 0; i < movieIds.length; i += 5) chunks.push(movieIds.slice(i, i + 5));

          const map: Record<number, { trailerKey?: string; teaserKey?: string }> = {};
          for (const chunk of chunks) {
            const results = await Promise.all(
              chunk.map(id => movieService.fetchMovieVideos(id).catch(() => ({ trailerKey: undefined, teaserKey: undefined })))
            );
            for (let j = 0; j < chunk.length; j++) {
              const v = results[j];
              if (v && (v.trailerKey || v.teaserKey)) map[chunk[j]] = v;
            }
          }
          if (!cancelled) setTrailerMap(map);
        }
      }

      setLoading(false);
    };

    fetchData().catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [hasLive]);

  const industries = ['All', 'Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Bengali', 'OTT'];
  const filtered = filterIndustry === 'All'
    ? items
    : items.filter(m => m.industry === filterIndustry);

  const grouped = filtered.reduce<Record<string, UpcomingItem[]>>((acc, item) => {
    const key = isCurrentMonth(item.releaseDate) ? 'This Month' : getMonthGroup(item.releaseDate);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const groupOrder = Object.keys(grouped).sort((a, b) => groupSortValue(a) - groupSortValue(b));

  const label = hasLive ? 'titles' : 'titles';

  if (loading) return <div className="upcoming-page"><GridSkeleton count={12} /></div>;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="upcoming-page">
      <div className="upcoming-header">
        <h1 className="upcoming-title">
          <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
            <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" />
          </svg>
          Upcoming Releases
        </h1>
        <p className="upcoming-subtitle">Stay ahead — discover new movies and series before they hit the screens</p>
        {hasLive && <span className="live-badge"><span className="live-dot" /> LIVE</span>}
      </div>

      <div className="upcoming-filters">
        <div className="upcoming-industry-filters">
          {industries.map(ind => (
            <button
              key={ind}
              className={`upcoming-filter-btn ${filterIndustry === ind ? 'active' : ''}`}
              onClick={() => setFilterIndustry(ind)}
              style={ind !== 'All' && filterIndustry === ind ? { '--accent': industryColors[ind] } as React.CSSProperties : {}}
            >
              {ind}
            </button>
          ))}
        </div>
        <span className="upcoming-count">{filtered.length} {label}</span>
      </div>

      {groupOrder.length === 0 ? (
        <div className="upcoming-empty">
          <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
            <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
          </svg>
          <p>No upcoming releases found</p>
        </div>
      ) : (
        groupOrder.map(month => (
          <section key={month} className="upcoming-month-section">
            <div className="upcoming-month-header">
              <h2 className="upcoming-month-title">
                {month === 'This Month' && (
                  <span className="upcoming-month-badge">Now</span>
                )}
                {month}
              </h2>
              <span className="upcoming-month-count">{grouped[month].length} titles</span>
            </div>
            <div className="upcoming-month-grid">
              {grouped[month].map(item => {
                const days = isNaN(new Date(item.releaseDate).getTime()) ? null : getDaysUntil(item.releaseDate);
                const vid = item.kind === 'movie' ? trailerMap[item.id] : undefined;
                const trailerKey = vid?.trailerKey || vid?.teaserKey;
                return (
                  <div key={`${item.kind}-${item.id}`} className="upcoming-movie-card">
                    <div className="upcoming-movie-poster">
                      {item.kind === 'series' ? (
                        <TVSeriesCard item={item as any} />
                      ) : (
                        <MovieCard item={item as any} type={item.kind} />
                      )}
                      <div className="upcoming-trailer-overlay">
                        {trailerKey ? (
                          <button
                            className="upcoming-trailer-btn"
                            onClick={() => setActiveTrailer({ key: trailerKey, title: item.title })}
                            title="Play Trailer"
                          >
                            <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                            Play
                          </button>
                        ) : (
                          <span className="upcoming-no-trailer">No trailer</span>
                        )}
                      </div>
                      {days && (
                        <div className="upcoming-movie-overlay">
                          <span className="upcoming-movie-countdown">{days}</span>
                        </div>
                      )}
                    </div>
                    <div className="upcoming-movie-info">
                      <div className="upcoming-movie-meta">
                        <span className="upcoming-movie-date">{item.releaseDate}</span>
                        <span className={`upcoming-movie-type-tag ${item.kind === 'series' ? 'type-series' : 'type-movie'}`}>
                          {item.kind === 'series' ? 'Series' : 'Movie'}
                        </span>
                        <span className="upcoming-movie-industry" style={{ color: industryColors[item.industry] || '#888' }}>
                          {item.industry}
                        </span>
                      </div>
                      {days && <span className="upcoming-movie-days">{days}</span>}
                      <div className="upcoming-movie-genres">
                        {item.genre.slice(0, 3).map((g, i) => (
                          <span key={`g-${g}-${i}`} className="upcoming-movie-genre">{g}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
      {activeTrailer && (
        <div className="trailer-modal-overlay" onClick={() => setActiveTrailer(null)}>
          <div className="trailer-modal" onClick={e => e.stopPropagation()}>
            <button className="trailer-modal-close" onClick={() => setActiveTrailer(null)}>
              <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
            <h3 className="trailer-modal-title">{activeTrailer.title}</h3>
            <div className="trailer-modal-embed">
              <iframe
                src={`https://www.youtube.com/embed/${activeTrailer.key}?autoplay=1`}
                title={activeTrailer.title}
                frameBorder="0"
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
