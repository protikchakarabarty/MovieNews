import { useState } from 'react';
import SafeImage from './SafeImage';
import type { Season } from '../types';
import './SeasonBrowser.css';

interface Props {
  seasons: Season[];
}

export default function SeasonBrowser({ seasons }: Props) {
  const [expandedSeason, setExpandedSeason] = useState<number | null>(
    seasons.length > 0 ? seasons[0].seasonNumber : null
  );

  return (
    <div className="season-browser">
      <div className="season-browser-summary">
        <span className="season-browser-count">{seasons.length} Season{seasons.length !== 1 ? 's' : ''}</span>
        <span className="season-browser-total-episodes">
          {seasons.reduce((sum, s) => sum + s.episodeCount, 0)} Episodes
        </span>
      </div>

      {seasons.map(season => (
        <div key={season.seasonNumber} className="season-block">
          <button
            className={`season-header ${expandedSeason === season.seasonNumber ? 'expanded' : ''}`}
            onClick={() => setExpandedSeason(
              expandedSeason === season.seasonNumber ? null : season.seasonNumber
            )}
          >
            <div className="season-header-left">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
              </svg>
              <div className="season-header-info">
                <span className="season-name">{season.name}</span>
                <span className="season-meta">
                  {season.episodeCount} Episode{season.episodeCount !== 1 ? 's' : ''}
                  {season.airDate !== 'TBA' ? ` · ${season.airDate.split('-')[0]}` : ''}
                </span>
              </div>
            </div>
            {season.poster && (
              <div className="season-thumb-wrap">
                <SafeImage src={season.poster} alt={season.name} type="poster" />
              </div>
            )}
          </button>

          {expandedSeason === season.seasonNumber && (
            <div className="season-episodes">
              {season.episodes.length === 0 && (
                <div className="season-empty">No episode data available</div>
              )}
              {season.episodes.map(ep => (
                <div key={ep.id} className="episode-row">
                  <div className="episode-still-wrap">
                    {ep.still ? (
                      <SafeImage src={ep.still} alt={ep.name} type="poster" />
                    ) : (
                      <div className="episode-still-placeholder">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                          <path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM4 6h2v2H4V6zm0 4h2v2H4v-2zm0 4h2v2H4v-2zm4-8h12v10H8V6z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="episode-info">
                    <div className="episode-header">
                      <span className="episode-number">E{ep.episodeNumber}</span>
                      <span className="episode-name">{ep.name}</span>
                      {ep.voteAverage > 0 && (
                        <span className="episode-rating">
                          <svg viewBox="0 0 24 24" fill="#f5c518" width="12" height="12">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                          {ep.voteAverage.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <span className="episode-air-date">{ep.airDate}</span>
                    {ep.overview && <p className="episode-overview">{ep.overview}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
