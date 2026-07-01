import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection';
import MovieCard from '../components/MovieCard';
import TVSeriesCard from '../components/TVSeriesCard';
import PersonCard from '../components/PersonCard';
import ReviewCard from '../components/ReviewCard';
import SafeImage from '../components/SafeImage';
import ScrollSection from '../components/ScrollSection';
import SectionTitle from '../components/SectionTitle';
import { GridSkeleton } from '../components/LoadingSkeleton';
import { movieService } from '../services/movieService';
import { detectNewsIndustry } from '../services/newsDetectionService';
import type { Movie, TVSeries, Person, Industry, Review, NewsArticle } from '../types';
import './Home.css';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

const industryColors: Record<string, string> = {
  Hollywood: '#f5c518', Bollywood: '#e91e63', Tamil: '#2196f3',
  Telugu: '#4caf50', Bengali: '#ff5722', OTT: '#9c27b0',
  Malayalam: '#00bcd4', Kannada: '#ff9800', 'TV Series': '#607d8b',
};

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [liveMovies, setLiveMovies] = useState<Movie[]>([]);
  const [liveSeries, setLiveSeries] = useState<TVSeries[]>([]);
  const [liveUpcoming, setLiveUpcoming] = useState<Movie[]>([]);
  const [topRated, setTopRated] = useState<Movie[]>([]);
  const [nowPlaying, setNowPlaying] = useState<Movie[]>([]);
  const [popularPeople, setPopularPeople] = useState<Person[]>([]);
  const [industryCounts, setIndustryCounts] = useState<Record<string, number>>({});
  const [animeMovies, setAnimeMovies] = useState<Movie[]>([]);
  const [animeSeries, setAnimeSeries] = useState<TVSeries[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);

  const hasLive = movieService.hasLiveData();

  useEffect(() => {
    if (!hasLive) return;
    let cancelled = false;
    setLoading(true);

    const promises: Promise<unknown>[] = [];

    if (hasLive) {
      promises.push(
        movieService.fetchTrendingMovies(),
        movieService.fetchTrendingSeries(),
        movieService.fetchUpcomingMovies(),
        movieService.fetchTopRatedMovies(),
        movieService.fetchNowPlaying(),
        movieService.fetchPopularPeople(),
        Promise.all(
          ['Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Bengali'].map(ind =>
            movieService.fetchMoviesByIndustry(ind).then(m => ({ industry: ind, count: m.length }))
          )
        ).then(counts => {
          if (!cancelled) {
            const map: Record<string, number> = {};
            counts.forEach(({ industry, count }) => { map[industry] = count; });
            map['OTT'] = Math.floor(Math.random() * 20) + 5;
            setIndustryCounts(map);
          }
        }),
        movieService.fetchAnimeMovies(),
        movieService.fetchAnimeSeries(),
        movieService.fetchTrendingReviews(4, 2),
      );
    }

    Promise.all(promises).then(results => {
      if (cancelled) return;
      let idx = 0;
      if (hasLive) {
        const movies = results[idx++] as Movie[];
        const series = results[idx++] as TVSeries[];
        const upcoming = results[idx++] as Movie[];
        const top = results[idx++] as Movie[];
        const nowP = results[idx++] as Movie[];
        const people = results[idx++] as Person[];
        idx++; // skip industry counts result
        const aniMovies = results[idx++] as Movie[];
        const aniSeries = results[idx++] as TVSeries[];
        const reviewData = results[idx++] as Review[];
        setAnimeMovies(aniMovies);
        setAnimeSeries(aniSeries);
        setReviews(reviewData || []);
        setLiveMovies(movies.slice(0, 10));
        setLiveSeries(series.slice(0, 10));
        setLiveUpcoming(upcoming.slice(0, 6));
        setTopRated(top.slice(0, 6));
        setNowPlaying(nowP.slice(0, 10));
        setPopularPeople(people.slice(0, 8));
      }
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    movieService.fetchLiveNews().then(articles => {
      if (!cancelled) {
        const corrected = articles.map(a => {
          const detection = detectNewsIndustry(a.title, a.summary || '', a.source);
          return { ...a, industry: detection.industry as Industry };
        });
        setNewsArticles(
          corrected.filter(a => a.industry === 'Hollywood' || a.industry === 'Bollywood').slice(0, 10)
        );
      }
    }).catch(() => {});

    return () => { cancelled = true; };
  }, [hasLive]);

  const featured = movieService.getFeaturedMovies();
  const trendingMovies = movieService.getTrendingMovies();
  const trendingSeries = movieService.getTrendingSeries();
  const allMovies = movieService.getAllMovies();
  const currentYear = new Date().getFullYear();
  const upcoming = liveUpcoming.length > 0 ? liveUpcoming : allMovies.filter(m => {
    const y = m.releaseDate.match(/\b(20\d{2})\b/);
    return m.id === 10 || (y && parseInt(y[1]) >= currentYear);
  });

  const heroMovies = liveMovies.length >= 5 ? liveMovies.slice(0, 5) : featured;

  const displayMovies = liveMovies.length > 0 ? liveMovies : trendingMovies;
  const displaySeries = liveSeries.length > 0 ? liveSeries : trendingSeries;

  const top10 = [...liveMovies, ...liveSeries]
    .filter(m => m.ratings.tmdb)
    .sort((a, b) => (b.ratings.tmdb ?? 0) - (a.ratings.tmdb ?? 0))
    .slice(0, 10);

  return (
    <div className="home">
      <HeroSection movies={heroMovies} loading={loading && liveMovies.length === 0} />

      <section className="home-section">
        <SectionTitle
          title="Recent Releases"
          subtitle="Latest movies hitting the screens"
          action={<Link to="/upcoming" className="view-all-link">View All →</Link>}
        />
        {loading && liveUpcoming.length === 0 ? (
          <GridSkeleton count={5} />
        ) : (
          <ScrollSection>
            {upcoming.slice(0, 10).map(movie => (
              <MovieCard key={movie.id} item={movie} />
            ))}
          </ScrollSection>
        )}
      </section>

      {nowPlaying.length > 0 && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="On Going Theaters"
            subtitle="Now showing in cinemas"
            action={
              <span className="live-badge">
                <span className="live-dot" /> LIVE
              </span>
            }
          />
          <ScrollSection>
            {nowPlaying.map(movie => (
              <MovieCard key={movie.id} item={movie} />
            ))}
          </ScrollSection>
        </section>
      )}

      <section className="home-section home-section-alt">
        <SectionTitle
          title={liveMovies.length > 0 ? 'Trending Movies (Live)' : 'Trending Movies'}
          subtitle="What everyone is watching"
          action={
            hasLive && <span className="live-badge">
              <span className="live-dot" /> LIVE
            </span>
          }
        />
        {loading && liveMovies.length === 0 ? (
          <GridSkeleton count={8} />
        ) : (
          <ScrollSection>
            {displayMovies.slice(0, 10).map(movie => (
              <MovieCard key={movie.id} item={movie} />
            ))}
          </ScrollSection>
        )}
      </section>

      <section className="home-section">
        <SectionTitle
          title={liveSeries.length > 0 ? 'Trending Series (Live)' : 'Trending TV Series'}
          subtitle="Must-watch web series & shows"
          action={
            <Link to="/tv-series" className="view-all-link">View All →</Link>
          }
        />
        {loading && liveSeries.length === 0 ? (
          <GridSkeleton count={8} />
        ) : (
          <ScrollSection>
            {displaySeries.slice(0, 10).map(series => (
              <TVSeriesCard key={series.id} item={series} />
            ))}
          </ScrollSection>
        )}
      </section>

      {(animeMovies.length > 0 || animeSeries.length > 0) && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="Popular Anime Movies & Series"
            subtitle="Top-rated Japanese animation"
            action={
              hasLive && <span className="live-badge">
                <span className="live-dot" /> LIVE
              </span>
            }
          />
          <ScrollSection>
            {animeMovies.map(movie => (
              <MovieCard key={movie.id} item={movie} />
            ))}
            {animeSeries.map(series => (
              <TVSeriesCard key={series.id} item={series} />
            ))}
          </ScrollSection>
        </section>
      )}

      <section className="home-section home-section-alt">
        <SectionTitle
          title="Movie & Series Review"
          subtitle="YouTube reviews of trending movies and series"
          action={
            <Link to="/review" className="btn-see-all">
              See all reviews <span className="btn-arrow">&rarr;</span>
            </Link>
          }
        />
        {reviews.length > 0 ? (
          <ScrollSection>
            {reviews.map(r => (
              <ReviewCard key={r.videoId} review={r} onPlay={(review) => {
                window.open(`https://www.youtube.com/watch?v=${review.videoId}`, '_blank');
              }} />
            ))}
          </ScrollSection>
        ) : (
          <div className="review-placeholder">
            <p>No review videos available right now. Check the <Link to="/review">Review page</Link> for updates.</p>
          </div>
        )}
      </section>

      {top10.length > 0 && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="Top 10 on This Week"
            subtitle="Trending movies & series ranked by rating"
            action={
              <span className="live-badge">
                <span className="live-dot" /> LIVE
              </span>
            }
          />
          <ScrollSection>
            {top10.map((item, i) => (
              <div key={item.id} className="top10-item">
                <span className="top10-rank">{i + 1}</span>
                {'director' in item ? (
                  <MovieCard item={item as Movie} />
                ) : (
                  <TVSeriesCard item={item as TVSeries} />
                )}
              </div>
            ))}
          </ScrollSection>
        </section>
      )}

      {topRated.length > 0 && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="Top Rated (Live)"
            subtitle="Highest rated movies of all time"
            action={
              <span className="live-badge">
                <span className="live-dot" /> LIVE
              </span>
            }
          />
          <ScrollSection>
            {topRated.map(movie => (
              <MovieCard key={movie.id} item={movie} />
            ))}
          </ScrollSection>
        </section>
      )}

      {popularPeople.length > 0 && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="Trending Actors & Actresses"
            subtitle="Most popular people this week"
            action={
              <span className="live-badge">
                <span className="live-dot" /> LIVE
              </span>
            }
          />
          <ScrollSection>
            {popularPeople.map(person => (
              <PersonCard key={person.id} person={person} />
            ))}
          </ScrollSection>
        </section>
      )}

      {newsArticles.length > 0 && (
        <section className="home-section home-section-alt">
          <SectionTitle
            title="News"
            subtitle="Latest movie news from Hollywood & Bollywood"
            action={
              <Link to="/movie-news" className="btn-see-all">
                All news <span className="btn-arrow">&rarr;</span>
              </Link>
            }
          />
          <ScrollSection>
            {newsArticles.map(article => (
              <a key={article.id} href={article.url} target="_blank" rel="noopener noreferrer" className="home-news-card">
                <div className="home-news-card-image">
                  <SafeImage src={article.image} alt={article.title} />
                  <span className={`home-news-industry industry-${article.industry.toLowerCase()}`}>
                    {article.industry}
                  </span>
                </div>
                <div className="home-news-card-body">
                  <h3 className="home-news-card-title">{article.title}</h3>
                  <div className="home-news-card-meta">
                    <span className="home-news-card-source">{article.source}</span>
                    <span className="home-news-card-date">{new Date(article.date).toLocaleDateString()}</span>
                  </div>
                </div>
              </a>
            ))}
          </ScrollSection>
        </section>
      )}

      <section className="home-section home-section-alt">
        <SectionTitle title="Industry Coverage" subtitle="Movies from every industry" />
        <ScrollSection cardWidth={200}>
          {['Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali', 'OTT', 'TV Series'].map(ind => {
            const count = industryCounts[ind] || (ind === 'OTT'
              ? movieService.getAllSeries().length
              : movieService.getMoviesByIndustry(ind as Industry).length);
            const color = industryColors[ind] || '#e50914';
            return (
              <Link key={ind} to={`/movie-news?industry=${ind}`} className="industry-card" style={{ '--industry-color': color } as React.CSSProperties}>
                <div className="industry-card-icon" style={{ background: `${color}15`, color }}>
                  {getInitials(ind)}
                </div>
                <h3 className="industry-card-name">{ind}</h3>
                <span className="industry-card-count">{count} {ind === 'OTT' ? 'Series' : 'Movies'}</span>
              </Link>
            );
          })}
        </ScrollSection>
      </section>
    </div>
  );
}
