import './RatingBadge.css';

interface Props {
  source: 'imdb' | 'rotten';
  score?: string | number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function RatingBadge({ source, score, size = 'md', showLabel = true }: Props) {
  if (score === undefined || score === null || score === 'N/A' || score === 0) return null;
  const isImdb = source === 'imdb';
  const numericScore = typeof score === 'string' ? parseFloat(score) : score;
  const isFresh = numericScore >= 60;

  return (
    <div className={`rating-badge rating-${source} rating-${size} ${isImdb ? '' : isFresh ? 'fresh' : 'rotten'}`}>
      <div className="rating-badge-header">
        <div className="rating-badge-icon-wrap">
          {isImdb ? (
            <svg viewBox="0 0 24 24" fill="#f5c518" width="100%" height="100%">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill={isFresh ? '#4caf50' : '#e53935'} width="100%" height="100%">
              <circle cx="12" cy="12" r="10" />
              <text x="12" y="16" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">RT</text>
            </svg>
          )}
        </div>
        {showLabel && (
          <span className="rating-badge-label">{isImdb ? 'IMDb' : 'ROTTEN TOMATOES'}</span>
        )}
      </div>
      <div className="rating-badge-score-wrap">
        <span className="rating-badge-score">
          {isImdb ? numericScore.toFixed(1) : score}
        </span>
        <span className="rating-badge-denom">{isImdb ? '/10' : '%'}</span>
      </div>
    </div>
  );
}
