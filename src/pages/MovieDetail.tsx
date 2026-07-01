import { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import SafeImage from '../components/SafeImage';
import RatingBadge from '../components/RatingBadge';
import SeasonBrowser from '../components/SeasonBrowser';
import MovieCard from '../components/MovieCard';
import ScrollSection from '../components/ScrollSection';
import SectionTitle from '../components/SectionTitle';
import { MovieDetailSkeleton } from '../components/LoadingSkeleton';
import ErrorMessage from '../components/ErrorMessage';
import { movieService } from '../services/movieService';
import type { Movie, TVSeries, CastMember } from '../types';
import type { TmdbReview } from '../api/tmdb';
import './MovieDetail.css';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function formatDate(dateStr: string) {
  if (!dateStr || dateStr === 'TBA') return 'TBA';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function MovieDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const isSeriesRoute = location.pathname.startsWith('/series/');
  const numId = Number(id);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveItem, setLiveItem] = useState<Movie | TVSeries | null>(null);
  const [reviews, setReviews] = useState<TmdbReview[]>([]);

  const hasLive = movieService.hasLiveData();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setReviews([]);

    if (!hasLive) {
      const item = isSeriesRoute
        ? movieService.getSeriesById(numId)
        : movieService.getMovieById(numId);
      setLiveItem(item);
      setLoading(false);
      return;
    }

    const fetchLive = isSeriesRoute
      ? movieService.fetchTvDetails(numId)
      : movieService.fetchMovieDetails(numId);

    fetchLive.then(data => {
      if (cancelled) return;
      if (data) {
        setLiveItem(data);
        if ('director' in data || !isSeriesRoute) {
          movieService.fetchMovieReviews(numId).then(r => {
            if (!cancelled) setReviews(r.slice(0, 6));
          }).catch(() => {});
        }
      } else {
        const item = isSeriesRoute
          ? movieService.getSeriesById(numId)
          : movieService.getMovieById(numId);
        setLiveItem(item);
        if (!item) setError('Movie not found');
      }
      setLoading(false);
    }).catch(() => {
      if (cancelled) return;
      const item = isSeriesRoute
        ? movieService.getSeriesById(numId)
        : movieService.getMovieById(numId);
      setLiveItem(item);
      setError(item ? null : 'Movie not found');
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [numId, isSeriesRoute, hasLive]);

  if (loading) return <MovieDetailSkeleton />;
  if (error || !liveItem) {
    return <ErrorMessage message={error || 'Movie not found'} />;
  }

  const item = liveItem;
  const isMovie = 'director' in item;
  const ratings = item.ratings;
  const castWithRoles = (item as any).castWithRoles as CastMember[] | undefined;
  const castNames = item.cast || [];
  const trailerKey = (item as any).trailerKey as string | undefined;

  return (
    <div className="detail-page">
      <div className="detail-backdrop">
        <SafeImage src={item.backdrop} alt="" type="backdrop" />
      </div>
      <div className="detail-overlay" />
      <div className="detail-scrim" />

      <div className="detail-content">
        <div className="detail-main">
          <div className="detail-poster-col">
            <div className="detail-poster">
              <SafeImage src={item.poster} alt={item.title} type="poster" />
            </div>
            {(ratings.imdb !== undefined || ratings.rottenTomatoes !== undefined) && (
              <div className="detail-ratings-vertical">
                <RatingBadge source="imdb" score={ratings.imdb} size="lg" />
                <RatingBadge source="rotten" score={ratings.rottenTomatoes} size="lg" />
              </div>
            )}
          </div>

          <div className="detail-info">
            <nav className="detail-breadcrumb">
              <Link to="/">Home</Link>
              <span className="breadcrumb-sep">/</span>
              <Link to={isMovie ? '/' : '/tv-series'}>
                {isMovie ? 'Movies' : 'Series'}
              </Link>
              <span className="breadcrumb-sep">/</span>
              <span className="detail-current">{item.title}</span>
            </nav>

            <h1 className="detail-title">{item.title}</h1>

            <div className="detail-meta">
              <span className="detail-meta-item">
                <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                  <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
                </svg>
                {formatDate(item.releaseDate)}
              </span>
              <span className="detail-meta-dot">|</span>
              <span className="detail-meta-item">{isMovie ? (item as Movie).industry : 'TV Series'}</span>
              <span className="detail-meta-dot">|</span>
              <span className="detail-meta-item">
                {isMovie ? (item as Movie).runtime : `${(item as TVSeries).seasons} Seasons`}
              </span>
              {isMovie && (
                <>
                  <span className="detail-meta-dot">|</span>
                  <span className="detail-meta-item">{(item as Movie).language}</span>
                </>
              )}
              {(item as Movie).imdbId && (
                <>
                  <span className="detail-meta-dot">|</span>
                  <span className="detail-meta-item">
                    <a
                      href={`https://www.imdb.com/title/${(item as Movie).imdbId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#f5c518', textDecoration: 'none' }}
                    >
                      IMDb
                    </a>
                  </span>
                </>
              )}
            </div>

            <div className="detail-genres">
              {item.genre.map((g, i) => (
                <span key={`g-${g}-${i}`} className="detail-genre">{g}</span>
              ))}
            </div>

            {(ratings.imdb !== undefined || ratings.rottenTomatoes !== undefined) && (
              <div className="detail-ratings-horizontal">
                <RatingBadge source="imdb" score={ratings.imdb} size="md" showLabel={false} />
                <RatingBadge source="rotten" score={ratings.rottenTomatoes} size="md" showLabel={false} />
              </div>
            )}

            <div className="detail-crew">
              <div className="detail-crew-item">
                <span className="detail-crew-label">{isMovie ? 'Director' : 'Creator'}</span>
                <span className="detail-crew-value">
                  {(isMovie ? (item as Movie).director : (item as TVSeries).creator).split(',').map((name: string) => (
                    <span key={name} className="detail-person-chip">{name.trim()}</span>
                  ))}
                </span>
              </div>
              <div className="detail-crew-item">
                <span className="detail-crew-label">Cast{castWithRoles ? ' & Characters' : ''}</span>
                <div className="detail-cast-list">
                  {(castWithRoles || castNames).map((member: CastMember | string, i: number) => {
                    const name = typeof member === 'string' ? member : member.name;
                    const character = typeof member === 'string' ? undefined : member.character;
                    return (
                      <div key={i} className="detail-cast-chip" title={character ? `${name} as ${character}` : name}>
                        <span className="detail-cast-avatar">{getInitials(name)}</span>
                        <div>
                          <span className="detail-cast-name">{name}</span>
                          {character && <span className="detail-cast-char">as {character}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="detail-story-section">
              <h3 className="detail-section-title">
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm-3.06 16L7.4 14.46l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41L10.94 18zM13 9V3.5L18.5 9H13z" />
                </svg>
                Story
              </h3>
              <p className="detail-story-text">{item.story}</p>
            </div>

            {trailerKey && (
              <div className="detail-trailer-section">
                <h3 className="detail-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Trailer
                </h3>
                <div className="detail-trailer-embed">
                  <iframe
                    src={`https://www.youtube.com/embed/${trailerKey}`}
                    title="Trailer"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {isMovie && (item as Movie).boxOffice && (
              <div className="detail-boxoffice-section">
                <h3 className="detail-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M11.5 1L2 6v2h19V6l-9.5-5zm.5 14.5c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM2 19v2h19v-2H2z" />
                  </svg>
                  Box Office
                </h3>
                <div className="detail-bo-grid">
                  <div className="detail-bo-card">
                    <span className="detail-bo-label">Profit</span>
                    <span className="detail-bo-value" style={{ color: ((item as Movie).boxOffice!.profit.startsWith('-') ? '#f44336' : '#4caf50') }}>
                      {(item as Movie).boxOffice!.profit}
                    </span>
                  </div>
                  <div className="detail-bo-card detail-bo-highlight">
                    <span className="detail-bo-label">Worldwide Collection</span>
                    <span className="detail-bo-value">{(item as Movie).boxOffice!.worldwideCollection}</span>
                  </div>
                  <div className="detail-bo-card">
                    <span className="detail-bo-label">Budget</span>
                    <span className="detail-bo-value">{(item as Movie).boxOffice!.budget}</span>
                  </div>
                  <div className="detail-bo-card">
                    <span className="detail-bo-label">Verdict</span>
                    <span className={`detail-bo-verdict verdict-${(item as Movie).boxOffice!.verdict.toLowerCase()}`}>
                      {(item as Movie).boxOffice!.verdict}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {!isMovie && (
              <div className="detail-series-section">
                <h3 className="detail-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM4 6h2v2H4V6zm0 4h2v2H4v-2zm0 4h2v2H4v-2zm4-8h12v10H8V6z" />
                  </svg>
                  Series Info
                </h3>
                <div className="detail-bo-grid">
                  <div className="detail-bo-card">
                    <span className="detail-bo-label">Platform</span>
                    <span className="detail-bo-value">{(item as TVSeries).platform}</span>
                  </div>
                  <div className="detail-bo-card">
                    <span className="detail-bo-label">Status</span>
                    <span className={`detail-bo-status status-${(item as TVSeries).status.toLowerCase()}`}>
                      {(item as TVSeries).status}
                    </span>
                  </div>
                </div>
                {(item as TVSeries).seasonDetails && (item as TVSeries).seasonDetails!.length > 0 && (
                  <SeasonBrowser seasons={(item as TVSeries).seasonDetails!} />
                )}
                {!(item as TVSeries).seasonDetails && (
                  <div className="detail-bo-grid" style={{ marginTop: 8 }}>
                    <div className="detail-bo-card">
                      <span className="detail-bo-label">Seasons</span>
                      <span className="detail-bo-value">{(item as TVSeries).seasons}</span>
                    </div>
                    <div className="detail-bo-card">
                      <span className="detail-bo-label">Episodes</span>
                      <span className="detail-bo-value">{(item as TVSeries).episodes}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {reviews.length > 0 && (
              <div className="detail-reviews-section">
                <h3 className="detail-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
                  </svg>
                  Reviews ({reviews.length})
                </h3>
                <div className="detail-reviews-list">
                  {reviews.map(r => (
                    <div key={r.id} className="detail-review">
                      <div className="detail-review-author">
                        <span className="detail-review-avatar">
                          {getInitials(r.author_details.name || r.author)}
                        </span>
                        <div>
                          <span className="detail-review-name">{r.author}</span>
                          {r.author_details.rating && (
                            <span className="detail-review-rating">
                              <svg viewBox="0 0 24 24" fill="#f5c518" width="12" height="12">
                                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                              </svg>
                              {r.author_details.rating}/10
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="detail-review-text">
                        {r.content.length > 400 ? `${r.content.slice(0, 400)}...` : r.content}
                      </p>
                      <span className="detail-review-date">
                        {new Date(r.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {item.similar && item.similar.length > 0 && (
              <div className="detail-related-section">
                <SectionTitle title={isMovie ? 'Similar Movies' : 'Similar Series'} subtitle="You might also like" />
                <ScrollSection cardWidth={180}>
                  {item.similar.map(related => (
                    <MovieCard key={related.id} item={related} type={isMovie ? 'movie' : 'series'} />
                  ))}
                </ScrollSection>
              </div>
            )}

            {item.recommendations && item.recommendations.length > 0 && (
              <div className="detail-related-section">
                <SectionTitle title={isMovie ? 'Recommended Movies' : 'Recommended Series'} subtitle="Based on your interest" />
                <ScrollSection cardWidth={180}>
                  {item.recommendations.map(related => (
                    <MovieCard key={related.id} item={related} type={isMovie ? 'movie' : 'series'} />
                  ))}
                </ScrollSection>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
