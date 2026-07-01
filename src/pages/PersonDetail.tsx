import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import SafeImage from '../components/SafeImage';
import { movieService } from '../services/movieService';
import type { Person, PersonCredit } from '../types';
import './PersonDetail.css';

export default function PersonDetail() {
  const { id } = useParams();
  const [person, setPerson] = useState<Person | null>(null);
  const [credits, setCredits] = useState<PersonCredit[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'acting' | 'directing' | 'all'>('all');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);

    const fetchData = async () => {
      const [details, creditsData] = await Promise.all([
        movieService.fetchPersonDetails(Number(id)),
        movieService.fetchPersonCredits(Number(id)),
      ]);
      if (!cancelled) {
        setPerson(details);
        setCredits(creditsData);
        setLoading(false);
      }
    };

    fetchData();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <div className="person-detail-page">
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Loading...</h1>
          </div>
        </div>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="person-detail-page">
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Person not found</h1>
          </div>
        </div>
      </div>
    );
  }

  const actingCredits = credits.filter(c => c.character);
  const directingCredits = credits.filter(c => c.department === 'Directing' || c.job === 'Director');
  const knownCredits = credits.filter(c => c.voteAverage > 0).sort((a, b) => b.voteAverage - a.voteAverage).slice(0, 10);

  const displayCredits = activeTab === 'acting' ? actingCredits
    : activeTab === 'directing' ? directingCredits
    : credits;

  const sortedDisplay = [...displayCredits].sort((a, b) => {
    const dateA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
    const dateB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
    return dateB - dateA;
  });

  return (
    <div className="person-detail-page">
      <div className="person-detail-header">
        <div className="person-detail-image">
          <SafeImage src={person.profile} alt={person.name} type="avatar" />
        </div>
        <div className="person-detail-info">
          <h1 className="person-detail-name">{person.name}</h1>
          <span className="person-detail-department">{person.department}</span>
          <div className="person-detail-stats">
            {person.birthday && (
              <div className="person-detail-stat">
                <span className="person-detail-stat-label">Born</span>
                <span className="person-detail-stat-value">
                  {person.birthday}
                  {person.age !== undefined && <span className="person-detail-age"> ({person.age})</span>}
                </span>
              </div>
            )}
            {person.placeOfBirth && (
              <div className="person-detail-stat">
                <span className="person-detail-stat-label">Birthplace</span>
                <span className="person-detail-stat-value">{person.placeOfBirth}</span>
              </div>
            )}
            {person.deathday && (
              <div className="person-detail-stat">
                <span className="person-detail-stat-label">Died</span>
                <span className="person-detail-stat-value">
                  {person.deathday}
                  {person.age !== undefined && <span className="person-detail-age"> (aged {person.age})</span>}
                </span>
              </div>
            )}
            <div className="person-detail-stat">
              <span className="person-detail-stat-label">Known for</span>
              <span className="person-detail-stat-value">{person.department}</span>
            </div>
            <div className="person-detail-stat">
              <span className="person-detail-stat-label">Total Credits</span>
              <span className="person-detail-stat-value">{credits.length}</span>
            </div>
          </div>
        </div>
      </div>

      {person.biography && (
        <section className="person-detail-section">
          <h2 className="person-detail-section-title">Biography</h2>
          <p className="person-detail-bio">{person.biography}</p>
        </section>
      )}

      {knownCredits.length > 0 && (
        <section className="person-detail-section">
          <h2 className="person-detail-section-title">Known For</h2>
          <div className="person-known-grid">
            {knownCredits.map(credit => (
              <Link
                key={`k-${credit.id}-${credit.mediaType}`}
                to={credit.mediaType === 'movie' ? `/movie/${credit.id}` : `/series/${credit.id}`}
                className="person-known-card"
              >
                <div className="person-known-poster">
                  <SafeImage src={credit.poster} alt={credit.title} type="poster" />
                </div>
                <div className="person-known-info">
                  <h4 className="person-known-title">{credit.title}</h4>
                  <span className="person-known-type">{credit.mediaType === 'movie' ? 'Movie' : 'Series'}</span>
                  {credit.character && (
                    <span className="person-known-character">as {credit.character}</span>
                  )}
                  {credit.job && (
                    <span className="person-known-job">{credit.job}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {credits.length > 0 && (
        <section className="person-detail-section">
          <h2 className="person-detail-section-title">Credits</h2>
          <div className="person-credit-tabs">
            <button
              className={`person-credit-tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All ({credits.length})
            </button>
            <button
              className={`person-credit-tab ${activeTab === 'acting' ? 'active' : ''}`}
              onClick={() => setActiveTab('acting')}
            >
              Acting ({actingCredits.length})
            </button>
            <button
              className={`person-credit-tab ${activeTab === 'directing' ? 'active' : ''}`}
              onClick={() => setActiveTab('directing')}
            >
              Directing ({directingCredits.length})
            </button>
          </div>
          <div className="person-credit-grid">
            {sortedDisplay.map(credit => (
              <Link
                key={`c-${credit.id}-${credit.mediaType}-${credit.character || credit.job || ''}`}
                to={credit.mediaType === 'movie' ? `/movie/${credit.id}` : `/series/${credit.id}`}
                className="person-credit-card"
              >
                <div className="person-credit-poster">
                  <SafeImage src={credit.poster} alt={credit.title} type="poster" />
                  {credit.voteAverage > 0 && (
                    <span className="person-credit-rating">⭐ {credit.voteAverage.toFixed(1)}</span>
                  )}
                </div>
                <div className="person-credit-body">
                  <h4 className="person-credit-title">{credit.title}</h4>
                  <span className="person-credit-type">{credit.mediaType === 'movie' ? 'Movie' : 'TV'}</span>
                  {credit.releaseDate && (
                    <span className="person-credit-date">{credit.releaseDate}</span>
                  )}
                  {credit.character && (
                    <span className="person-credit-role">{credit.character}</span>
                  )}
                  {credit.job && (
                    <span className="person-credit-role">{credit.job}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
