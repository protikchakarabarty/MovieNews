import './LoadingSkeleton.css';

export function MovieCardSkeleton() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-poster" />
      <div className="skeleton-body">
        <div className="skeleton-line skeleton-line-title" />
        <div className="skeleton-line skeleton-line-meta" />
        <div className="skeleton-line skeleton-line-genre" />
      </div>
    </div>
  );
}

export function MovieDetailSkeleton() {
  return (
    <div className="skeleton-detail">
      <div className="skeleton-detail-backdrop" />
      <div className="skeleton-detail-content">
        <div className="skeleton-detail-poster" />
        <div className="skeleton-detail-info">
          <div className="skeleton-line w-40" />
          <div className="skeleton-line w-80 skeleton-line-lg" />
          <div className="skeleton-line w-60" />
          <div className="skeleton-line w-100" />
          <div className="skeleton-line w-100" />
          <div className="skeleton-line w-70" />
          <div className="skeleton-line w-100" />
          <div className="skeleton-line w-90" />
        </div>
      </div>
    </div>
  );
}

export function NewsCardSkeleton() {
  return (
    <div className="skeleton-news-card">
      <div className="skeleton-news-image" />
      <div className="skeleton-news-body">
        <div className="skeleton-line w-40" />
        <div className="skeleton-line w-90" />
        <div className="skeleton-line w-70" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 6, type = 'movie' }: { count?: number; type?: 'movie' | 'news' }) {
  const Item = type === 'news' ? NewsCardSkeleton : MovieCardSkeleton;
  return (
    <div className={`skeleton-grid skeleton-grid-${type}`}>
      {Array.from({ length: count }, (_, i) => (
        <Item key={i} />
      ))}
    </div>
  );
}
