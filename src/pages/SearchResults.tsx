import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import SafeImage from '../components/SafeImage';
import MovieCard from '../components/MovieCard';
import TVSeriesCard from '../components/TVSeriesCard';
import { GridSkeleton } from '../components/LoadingSkeleton';
import { movieService } from '../services/movieService';
import type { Movie, TVSeries } from '../types';
import './SearchResults.css';

export default function SearchResults() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [loading, setLoading] = useState(false);
  const [liveMovies, setLiveMovies] = useState<Movie[]>([]);
  const [liveSeries, setLiveSeries] = useState<TVSeries[]>([]);

  const hasLive = movieService.hasLiveData();
  const results = movieService.search(query);

  useEffect(() => {
    if (!query.trim() || !hasLive) return;
    let cancelled = false;
    setLoading(true);
    movieService.searchLive(query).then(({ movies, series }) => {
      if (!cancelled) {
        setLiveMovies(movies);
        setLiveSeries(series);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [query, hasLive]);

  const hasResults = results.movies.length > 0 || results.series.length > 0 || results.actors.length > 0 || results.directors.length > 0
    || liveMovies.length > 0 || liveSeries.length > 0;

  return (
    <div className="search-results-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Search Results</h1>
          <p className="page-subtitle">
            {query
              ? `Found results for "${query}"`
              : 'Enter a search query'}
          </p>
        </div>
      </div>

      <div className="page-body">
        {!query ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
              </svg>
            </div>
            <h3>Search movies, series, and people</h3>
            <p>Type in the search bar above to find what you're looking for.</p>
          </div>
        ) : loading ? (
          <div className="page-body">
            <GridSkeleton count={6} />
          </div>
        ) : !hasResults ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            </div>
            <h3>No results found</h3>
            <p>We couldn't find anything for "{query}". Try different keywords.</p>
          </div>
        ) : (
          <>
            {(liveMovies.length > 0 || results.movies.length > 0) && (
              <section className="search-section">
                <h2 className="search-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z" />
                  </svg>
                  Movies {liveMovies.length > 0 ? `(Live: ${liveMovies.length})` : `(${results.movies.length})`}
                </h2>
                <div className="search-grid">
                  {(liveMovies.length > 0 ? liveMovies : results.movies).map(m => (
                    <MovieCard key={m.id} item={m} />
                  ))}
                </div>
              </section>
            )}

            {(liveSeries.length > 0 || results.series.length > 0) && (
              <section className="search-section">
                <h2 className="search-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM4 6h2v2H4V6zm0 4h2v2H4v-2zm0 4h2v2H4v-2zm4-8h12v10H8V6z" />
                  </svg>
                  TV Series {liveSeries.length > 0 ? `(Live: ${liveSeries.length})` : `(${results.series.length})`}
                </h2>
                <div className="search-grid">
                  {(liveSeries.length > 0 ? liveSeries : results.series).map(s => (
                    <TVSeriesCard key={s.id} item={s} />
                  ))}
                </div>
              </section>
            )}

            {results.actors.length > 0 && (
              <section className="search-section">
                <h2 className="search-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                  </svg>
                  Actors ({results.actors.length})
                </h2>
                <div className="people-grid">
                  {results.actors.map(person => (
                    <div key={person.id} className="person-card">
                      <SafeImage src={person.profile} alt={person.name} type="avatar" />
                      <div className="person-info">
                        <h4 className="person-name">{person.name}</h4>
                        <p className="person-role">Actor</p>
                        <p className="person-known">
                          Known for: {person.knownFor.slice(0, 3).map(k => k.title).join(', ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {results.directors.length > 0 && (
              <section className="search-section">
                <h2 className="search-section-title">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                  </svg>
                  Directors ({results.directors.length})
                </h2>
                <div className="people-grid">
                  {results.directors.map(person => (
                    <div key={person.id} className="person-card">
                      <SafeImage src={person.profile} alt={person.name} type="avatar" />
                      <div className="person-info">
                        <h4 className="person-name">{person.name}</h4>
                        <p className="person-role">Director</p>
                        <p className="person-known">
                          Known for: {person.knownFor.slice(0, 3).map(k => k.title).join(', ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
