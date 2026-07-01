import type { BoxOffice, Movie } from '../types';

export interface BoxOfficeEntry extends BoxOffice {
  movieId: number;
  movieTitle: string;
  poster: string;
  year: number;
  industry: string;
}

export const boxOfficeData: BoxOfficeEntry[] = [
  { movieId: 2, movieTitle: 'Avatar 4', poster: 'https://image.tmdb.org/t/p/w500/9PBxVfHsc9FEzP5EHZZ9J3QBOy.jpg', year: 2026, industry: 'Hollywood', openingDay: '$40M', worldwideCollection: '$2.3B', budget: '$350M', profit: '$1.95B', verdict: 'Hit', highestGrossing: true },
  { movieId: 9, movieTitle: 'Deadpool & Wolverine 2', poster: 'https://image.tmdb.org/t/p/w500/9Y9Y9Y9Y9Y9Y9Y9Y9Y9Y9Y9Y9Y.jpg', year: 2026, industry: 'Hollywood', openingDay: '$45M', worldwideCollection: '$1.5B', budget: '$250M', profit: '$1.25B', verdict: 'Hit' },
  { movieId: 10, movieTitle: 'Kalki 2898 AD Part 2', poster: 'https://image.tmdb.org/t/p/w500/0Y0Y0Y0Y0Y0Y0Y0Y0Y0Y0Y0Y0Y.jpg', year: 2027, industry: 'Telugu', openingDay: '₹80Cr', worldwideCollection: '₹1500Cr', budget: '₹600Cr', profit: '₹900Cr', verdict: 'Hit' },
  { movieId: 3, movieTitle: 'Jawan 2', poster: 'https://image.tmdb.org/t/p/w500/4BnViBkK8TYhbQ2kH4B2Vn5QmK.jpg', year: 2026, industry: 'Bollywood', openingDay: '₹75Cr', worldwideCollection: '₹1200Cr', budget: '₹300Cr', profit: '₹900Cr', verdict: 'Hit' },
  { movieId: 7, movieTitle: 'Spider-Man: Beyond the Spider-Verse', poster: 'https://image.tmdb.org/t/p/w500/7Y7Y7Y7Y7Y7Y7Y7Y7Y7Y7Y7Y7Y.jpg', year: 2026, industry: 'Hollywood', openingDay: '$35M', worldwideCollection: '$1.1B', budget: '$150M', profit: '$950M', verdict: 'Hit' },
  { movieId: 5, movieTitle: 'Pushpa 3: The Rule', poster: 'https://image.tmdb.org/t/p/w500/4Y4Y4Y4Y4Y4Y4Y4Y4Y4Y4Y4Y4Y.jpg', year: 2026, industry: 'Telugu', openingDay: '₹60Cr', worldwideCollection: '₹1000Cr', budget: '₹250Cr', profit: '₹750Cr', verdict: 'Hit' },
  { movieId: 6, movieTitle: 'The Dark Knight Returns', poster: 'https://image.tmdb.org/t/p/w500/6Y6Y6Y6Y6Y6Y6Y6Y6Y6Y6Y6Y6Y.jpg', year: 2026, industry: 'Hollywood', openingDay: '$30M', worldwideCollection: '$900M', budget: '$180M', profit: '$720M', verdict: 'Hit' },
  { movieId: 1, movieTitle: 'Inception 2', poster: 'https://image.tmdb.org/t/p/w500/8QrZqnHNEhSksQ7o0VWnP8Z4sNR.jpg', year: 2026, industry: 'Hollywood', openingDay: '$25M', worldwideCollection: '$850M', budget: '$200M', profit: '$650M', verdict: 'Hit' },
  { movieId: 4, movieTitle: 'Leo 2', poster: 'https://image.tmdb.org/t/p/w500/5Zli9Q7J7V9QrFQ7ZmBn7QmR6T.jpg', year: 2026, industry: 'Tamil', openingDay: '₹50Cr', worldwideCollection: '₹800Cr', budget: '₹200Cr', profit: '₹600Cr', verdict: 'Hit' },
  { movieId: 8, movieTitle: 'Bangla Superstar', poster: 'https://image.tmdb.org/t/p/w500/8Y8Y8Y8Y8Y8Y8Y8Y8Y8Y8Y8Y8Y.jpg', year: 2026, industry: 'Bengali', openingDay: '₹5Cr', worldwideCollection: '₹50Cr', budget: '₹15Cr', profit: '₹35Cr', verdict: 'Hit' },
];
