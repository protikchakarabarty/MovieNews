import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-section">
            <h3 className="footer-brand">
              <span className="brand-icon">🎬</span>
              Movie<span className="brand-highlight">News</span>
            </h3>
            <p className="footer-desc">
              Your ultimate destination for complete movie updates before and after release. 
              Covering Hollywood, Bollywood, Tamil, Telugu, Bengali, Malayalam, Kannada, OTT & TV Series.
            </p>
          </div>

          <div className="footer-section">
            <h4 className="footer-heading">Quick Links</h4>
            <div className="footer-links">
              <Link to="/">Home</Link>
              <Link to="/movie-news">Movie News</Link>
              <Link to="/trailers">Trailers</Link>
              <Link to="/box-office">Box Office</Link>
            </div>
          </div>

          <div className="footer-section">
            <h4 className="footer-heading">More</h4>
            <div className="footer-links">
              <Link to="/tv-series">TV Series</Link>
              <Link to="/ask-question">Ask Question</Link>
              <Link to="/">Trending</Link>
              <Link to="/">Upcoming</Link>
            </div>
          </div>

          <div className="footer-section">
            <h4 className="footer-heading">Connect</h4>
            <p className="footer-connect-text">
              Stay updated with the latest movie news, trailers, and box office collections.
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} MovieNews. All rights reserved.</p>
          <p className="footer-credit">Your complete movie destination</p>
        </div>
      </div>
    </footer>
  );
}
