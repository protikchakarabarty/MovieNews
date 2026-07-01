import type { Review } from '../types';
import './ReviewCard.css';

interface Props {
  review: Review;
  onPlay: (review: Review) => void;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export default function ReviewCard({ review, onPlay }: Props) {
  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    onPlay(review);
  }

  return (
    <div className="review-card" onClick={handleClick}>
      <div className="review-card-thumbnail">
        <img src={review.thumbnail} alt={review.title} loading="lazy" />
        <div className="review-card-overlay">
          <span className="review-card-play">
            <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </div>
        {review.moviePoster && (
          <img src={review.moviePoster} alt="" className="review-card-poster-badge" />
        )}
        <span className="review-card-type">{review.isMovie ? 'Movie' : 'Series'}</span>
      </div>
      <div className="review-card-body">
        <h3 className="review-card-video-title">{review.title}</h3>
        <div className="review-card-meta">
          <span className="review-card-channel">{review.channelName}</span>
          {review.viewCount !== undefined && (
            <span className="review-card-views">{formatCount(review.viewCount)} views</span>
          )}
        </div>
        <div className="review-card-footer">
          <span className="review-card-movie-title">{review.movieTitle}</span>
          <span className="review-card-date">{timeAgo(review.publishedAt)}</span>
        </div>
      </div>
    </div>
  );
}
