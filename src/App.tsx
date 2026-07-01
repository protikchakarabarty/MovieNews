import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import MovieNews from './pages/MovieNews';
import Upcoming from './pages/Upcoming';
import Trailers from './pages/Trailers';
import OttTrailers from './pages/OttTrailers';
import BoxOffice from './pages/BoxOffice';
import TVSeriesPage from './pages/TVSeries';
import MovieDetail from './pages/MovieDetail';
import AskQuestion from './pages/AskQuestion';
import SearchResults from './pages/SearchResults';
import PersonDetail from './pages/PersonDetail';
import ReviewPage from './pages/Review';

export default function App() {
  return (
    <Router>
      <ThemeProvider>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<ErrorBoundary><Home /></ErrorBoundary>} />
              <Route path="/movie-news" element={<ErrorBoundary><MovieNews /></ErrorBoundary>} />
              <Route path="/upcoming" element={<ErrorBoundary><Upcoming /></ErrorBoundary>} />
              <Route path="/trailers" element={<ErrorBoundary><Trailers /></ErrorBoundary>} />
              <Route path="/ott-trailers" element={<ErrorBoundary><OttTrailers /></ErrorBoundary>} />
              <Route path="/box-office" element={<ErrorBoundary><BoxOffice /></ErrorBoundary>} />
              <Route path="/tv-series" element={<ErrorBoundary><TVSeriesPage /></ErrorBoundary>} />
              <Route path="/movie/:id" element={<ErrorBoundary><MovieDetail /></ErrorBoundary>} />
              <Route path="/series/:id" element={<ErrorBoundary><MovieDetail /></ErrorBoundary>} />
              <Route path="/person/:id" element={<ErrorBoundary><PersonDetail /></ErrorBoundary>} />
              <Route path="/review" element={<ErrorBoundary><ReviewPage /></ErrorBoundary>} />
              <Route path="/ask-question" element={<ErrorBoundary><AskQuestion /></ErrorBoundary>} />
              <Route path="/search" element={<ErrorBoundary><SearchResults /></ErrorBoundary>} />
            </Routes>
          </main>
          <Footer />
          <ScrollToTop />
        </div>
      </ThemeProvider>
    </Router>
  );
}
