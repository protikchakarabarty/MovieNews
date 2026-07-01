import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SafeImage from '../components/SafeImage';
import SectionTitle from '../components/SectionTitle';
import { GridSkeleton } from '../components/LoadingSkeleton';
import ErrorMessage from '../components/ErrorMessage';
import { movieService } from '../services/movieService';
import type { Industry, NewsArticle } from '../types';
import './MovieNews.css';

const industries: Industry[] = ['Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali', 'OTT', 'TV Series'];

export default function MovieNews() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeIndustry = (searchParams.get('industry') as Industry) || 'Hollywood';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveNews, setLiveNews] = useState<NewsArticle[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    movieService.fetchLiveNews().then(articles => {
      if (cancelled) return;
      if (articles.length > 0) setLiveNews(articles);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) { setLoading(false); setError('Failed to load news'); }
    });

    return () => { cancelled = true; };
  }, []);

  const mockNews = movieService.getAllNews();
  const allNews = liveNews.length > 0
    ? [...liveNews, ...mockNews.filter(m => !liveNews.some(l => l.industry === m.industry))]
    : mockNews;

  let filtered = allNews.filter(n => n.industry === activeIndustry);
  filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const showingLive = liveNews.some(l => l.industry === activeIndustry);
  const displayNews = filtered;

  const handleIndustryChange = (ind: Industry) => {
    setSearchParams({ industry: ind });
  };

  if (error) {
    return (
      <div className="movie-news-page">
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Movie News</h1>
            <p className="page-subtitle">Complete coverage of movies across all industries</p>
          </div>
        </div>
        <ErrorMessage title="Failed to load news" message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div className="movie-news-page">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Movie News</h1>
          <p className="page-subtitle">Complete coverage of movies across all industries</p>
        </div>
        {liveNews.length > 0 && (
          <span className="live-badge">
            <span className="live-dot" /> LIVE
          </span>
        )}
      </div>

      <div className="page-body">
        <div className="industry-tabs">
          {industries.map(ind => (
            <button
              key={ind}
              className={`industry-tab ${activeIndustry === ind ? 'active' : ''}`}
              onClick={() => handleIndustryChange(ind)}
            >
              {ind}
            </button>
          ))}
        </div>

        {loading ? (
          <GridSkeleton count={4} type="news" />
        ) : displayNews.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            </div>
            <h3>No news articles found</h3>
            <p>Try selecting a different industry.</p>
          </div>
        ) : (
          <div className="news-list">
            {!showingLive && (
              <div className="news-fallback-notice">
                Showing sample data while live sources load.
              </div>
            )}
            {displayNews.map(article => (
              <article key={article.id} className="news-article">
                <div className="news-article-image">
                  <SafeImage src={article.image} alt={article.title} type="thumbnail" />
                </div>
                <div className="news-article-content">
                  <div className="news-article-meta">
                    <span className="news-article-category">{article.category}</span>
                    <span className="news-article-date">{article.date}</span>
                    <span className="news-article-source">{article.source}</span>
                    <span className="news-article-industry">{article.industry}</span>
                  </div>
                  <h2 className="news-article-title">
                    {article.url ? (
                      <a href={article.url} target="_blank" rel="noopener noreferrer" className="news-article-link">
                        {article.title}
                      </a>
                    ) : article.title}
                  </h2>
                  <p className="news-article-summary">{article.summary}</p>
                  <p className="news-article-text">{article.content}</p>
                  <div className="news-article-footer">
                    <a href={article.url} target="_blank" rel="noopener noreferrer" className="news-read-more">
                      Read more on {article.source || 'source'} →
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
