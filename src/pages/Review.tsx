import { useState, useEffect } from 'react';
import ReviewCard from '../components/ReviewCard';
import { GridSkeleton } from '../components/LoadingSkeleton';
import ErrorMessage from '../components/ErrorMessage';
import { movieService } from '../services/movieService';
import type { Review } from '../types';
import './Review.css';

export default function ReviewPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const hasLive = movieService.hasLiveData();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!hasLive) {
      setLoading(false);
      return;
    }

    movieService.fetchTrendingReviews(6, 4).then(data => {
      if (cancelled) return;
      setReviews(data);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) {
        setError('Failed to load reviews');
        setLoading(false);
      }
    });

    return () => { cancelled = true; };
  }, [hasLive]);

  const movieReviews = reviews.filter(r => r.isMovie);
  const seriesReviews = reviews.filter(r => !r.isMovie);

  function handlePlay(review: Review) {
    setActiveVideo({ videoId: review.videoId, title: review.title });
  }

  if (loading) {
    return (
      <div className="review-page">
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Movie & Series Review</h1>
            <p className="page-subtitle">YouTube reviews of trending movies and series</p>
          </div>
        </div>
        <div className="review-loading">
          <GridSkeleton count={8} />
        </div>
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="review-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">
            <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
              <path d="M10 8v8l5-4-5-4zm9-5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
            </svg>
            Movie & Series Review
          </h1>
          <p className="page-subtitle">YouTube reviews of trending movies and series</p>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="review-empty">
          <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
            <path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z" />
          </svg>
          <h3>No reviews available</h3>
          <p>Check back later or open the browser console (F12) for API debug logs.</p>
        </div>
      ) : (
        <div className="review-sections">
          {movieReviews.length > 0 && (
            <section className="review-section">
              <h2 className="review-section-title">Trending Movie Reviews</h2>
              <div className="review-grid">
                {movieReviews.map(r => (
                  <ReviewCard key={r.videoId} review={r} onPlay={handlePlay} />
                ))}
              </div>
            </section>
          )}

          {seriesReviews.length > 0 && (
            <section className="review-section">
              <h2 className="review-section-title">Trending Series Reviews</h2>
              <div className="review-grid">
                {seriesReviews.map(r => (
                  <ReviewCard key={r.videoId} review={r} onPlay={handlePlay} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeVideo && (
        <div className="review-modal" onClick={() => setActiveVideo(null)}>
          <div className="review-modal-content" onClick={e => e.stopPropagation()}>
            <button className="review-modal-close" onClick={() => setActiveVideo(null)}>
              <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
            <h3 className="review-modal-title">{activeVideo.title}</h3>
            <div className="review-modal-embed">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.videoId}?autoplay=1`}
                title={activeVideo.title}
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
