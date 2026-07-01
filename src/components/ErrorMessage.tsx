import './ErrorMessage.css';

interface Props {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ title = 'Error', message = 'Something went wrong', onRetry }: Props) {
  return (
    <div className="error-message-container">
      <div className="error-message-card">
        <div className="error-icon">
          <svg viewBox="0 0 24 24" fill="#e50914" width="48" height="48">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
        </div>
        <h3>{title}</h3>
        <p>{message}</p>
        {onRetry && (
          <button className="hero-btn hero-btn-primary" onClick={onRetry}>
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}
