import { searchMulti, fetchMovieDetails, hasTmdbKey } from '../api/tmdb';
import { askGemini } from '../api/gemini';
import type { Movie } from '../types';

interface TmdbContext {
  title: string;
  year: number;
  genre: string[];
  director: string;
  cast: { name: string; character?: string }[];
  story: string;
  releaseDate: string;
  runtime: string;
  language: string;
  industry: string;
  ratings: { tmdb?: number; imdb?: string; rottenTomatoes?: string };
  boxOffice?: { openingDay: string; worldwideCollection: string; budget: string; verdict: string };
}

function extractMovieName(question: string): string | null {
  const patterns = [
    /(?:about|tell me about|what is|what's|the movie)\s+["""]?([A-Za-z0-9\s:&\-.'!?]+?)["""]?(?:\s+movie|\s+series|\s+film|\s+show|$)/i,
    /(?:rating|review|story|cast|director|plot|trailer)\s+(?:of|for|about)\s+["""]?([A-Za-z0-9\s:&\-.'!?]+?)["""]?$/i,
    /^(?:is\s+)?["""]?([A-Za-z0-9\s:&\-.'!?]+?)["""]?\s+(?:a\s+)?(?:movie|film|series|good|bad|worth|based)/i,
    /^(?:who\s+)?(?:is\s+)?(?:the\s+)?(?:director|actor|star|lead|cast)\s+(?:of|in)\s+["""]?([A-Za-z0-9\s:&\-.'!?]+?)["""]?$/i,
  ];

  for (const pattern of patterns) {
    const match = question.match(pattern);
    if (match?.[1]) {
      const name = match[1].trim();
      if (name.length > 1 && name.length < 80) return name;
    }
  }
  return null;
}

function buildTmdbContext(movie: Movie): TmdbContext {
  const cast = movie.castWithRoles?.map(c => ({ name: c.name, character: c.character }))
    || movie.cast.slice(0, 8).map(name => ({ name, character: undefined }));

  return {
    title: movie.title,
    year: movie.year,
    genre: movie.genre,
    director: movie.director,
    cast,
    story: movie.story,
    releaseDate: movie.releaseDate,
    runtime: movie.runtime,
    language: movie.language,
    industry: movie.industry,
    ratings: movie.ratings,
    boxOffice: movie.boxOffice,
  };
}

function formatTmdbAnswer(ctx: TmdbContext, question: string): string {
  const lines: string[] = [];
  const lower = question.toLowerCase();

  lines.push(`**${ctx.title}** (${ctx.year})`);
  lines.push(`**Industry:** ${ctx.industry} | **Language:** ${ctx.language}`);
  lines.push(`**Genre:** ${ctx.genre.join(', ')}`);
  lines.push(`**Director:** ${ctx.director}`);

  if (ctx.cast.length > 0) {
    const castLine = ctx.cast.slice(0, 6).map(c =>
      c.character ? `${c.name} (as ${c.character})` : c.name
    ).join(', ');
    lines.push(`**Cast:** ${castLine}`);
  }

  lines.push('');
  lines.push(`**Ratings:**`);
  if (ctx.ratings.imdb) {
    lines.push(`⭐ IMDb: **${parseFloat(ctx.ratings.imdb).toFixed(1)}**/10`);
  }
  if (ctx.ratings.tmdb && !ctx.ratings.imdb) {
    lines.push(`🎬 TMDB: **${ctx.ratings.tmdb.toFixed(1)}**/10`);
  }
  if (ctx.ratings.rottenTomatoes) {
    lines.push(`🍅 Rotten Tomatoes: **${ctx.ratings.rottenTomatoes}**`);
  }
  lines.push('');

  if (lower.includes('story') || lower.includes('plot') || lower.includes('about')) {
    lines.push(`**Story:**`);
    lines.push(ctx.story);
    lines.push('');
  }

  if (ctx.boxOffice && (lower.includes('box office') || lower.includes('collection') || lower.includes('budget') || lower.includes('verdict') || lower.includes('earn') || lower.includes('gross'))) {
    lines.push(`**Box Office:**`);
    lines.push(`Opening Day: ${ctx.boxOffice.openingDay}`);
    lines.push(`Worldwide Collection: ${ctx.boxOffice.worldwideCollection}`);
    lines.push(`Budget: ${ctx.boxOffice.budget}`);
    lines.push(`Verdict: ${ctx.boxOffice.verdict}`);
    lines.push('');
  }

  if (lower.includes('rating') || lower.includes('score') || lower.includes('rank')) {
    const bollywoodCtx = ctx.industry === 'Bollywood' || ctx.industry === 'Tamil' || ctx.industry === 'Telugu' || ctx.industry === 'Bengali';
    if (ctx.ratings.imdb) {
      const imdbScore = parseFloat(ctx.ratings.imdb);
      lines.push(`**Verdict:** ${imdbScore >= 8 ? 'Outstanding' : imdbScore >= 7 ? 'Great' : imdbScore >= 6 ? 'Good' : imdbScore >= 5 ? 'Average' : 'Below Average'}`);
    }
    if (ctx.ratings.rottenTomatoes) {
      const rtScore = parseInt(ctx.ratings.rottenTomatoes);
      lines.push(`**TomatoMeter:** ${rtScore >= 90 ? 'Certified Fresh 🍅' : rtScore >= 60 ? 'Fresh 🍅' : 'Rotten 💀'}`);
    }
    lines.push('');
  }

  if (lower.includes('runtime') || lower.includes('length') || lower.includes('duration') || lower.includes('long')) {
    lines.push(`**Runtime:** ${ctx.runtime}`);
    lines.push('');
  }

  lines.push(`_Data sourced from TMDb_`);
  return lines.join('\n');
}

async function findTmdbMatch(query: string): Promise<Movie | null> {
  if (!hasTmdbKey() || !query.trim()) return null;

  const result = await searchMulti(query);
  if (!result) return null;

  if (result.movies.length > 0) {
    const movie = result.movies[0];
    const details = await fetchMovieDetails(movie.id);
    return details || movie;
  }

  if (result.series.length > 0) {
    const series = result.series[0];
    return {
      id: series.id,
      title: series.title,
      poster: series.poster,
      backdrop: series.backdrop,
      year: series.year,
      genre: series.genre,
      director: series.creator,
      cast: series.cast,
      story: series.story,
      releaseDate: series.releaseDate,
      runtime: `${series.seasons} Season${series.seasons > 1 ? 's' : ''}`,
      language: series.language,
      industry: 'Other',
      ratings: series.ratings,
      boxOffice: undefined,
    };
  }

  return null;
}

export async function askMovieAI(question: string): Promise<string> {
  if (!question.trim()) return 'Please ask a question about movies or series.';

  const movieName = extractMovieName(question);
  const searchTerm = movieName || question;
  const tmdbMovie = await findTmdbMatch(searchTerm);

  if (tmdbMovie) {
    const ctx = buildTmdbContext(tmdbMovie);

    try {
      const geminiPrompt = `You are a knowledgeable movie expert assistant with access to live TMDb data. Answer the user's question using the data below.

TMDb Movie Data:
- Title: ${ctx.title}
- Year: ${ctx.year}
- Genre: ${ctx.genre.join(', ')}
- Director: ${ctx.director}
- Cast: ${ctx.cast.map(c => c.character ? `${c.name} (as ${c.character})` : c.name).join(', ')}
- Plot: ${ctx.story}
- IMDb Score: ${ctx.ratings.imdb !== undefined ? ctx.ratings.imdb + '/10' : 'N/A'}
- TMDB Score: ${ctx.ratings.tmdb !== undefined ? ctx.ratings.tmdb + '/10' : 'N/A'}
- Rotten Tomatoes Score: ${ctx.ratings.rottenTomatoes || 'N/A'}
- Runtime: ${ctx.runtime}
- Language: ${ctx.language}
- Industry: ${ctx.industry}
- Release Date: ${ctx.releaseDate}${ctx.boxOffice ? `
- Box Office:
  - Opening Day: ${ctx.boxOffice.openingDay}
  - Worldwide Collection: ${ctx.boxOffice.worldwideCollection}
  - Budget: ${ctx.boxOffice.budget}
  - Verdict: ${ctx.boxOffice.verdict}` : ''}

User question: ${question}

Answer concisely in 2-3 paragraphs based on the data above. If the question asks about ratings, scores, or reviews, include the exact numbers. Keep it informative and engaging. If the data doesn't have the specific answer, say so and offer what you do know.`;

      const answer = await askGemini(geminiPrompt);
      if (answer && !answer.includes('error connecting') && !answer.includes('Please check your API key')) {
        return answer;
      }
    } catch {
      // Gemini failed, fall through to TMDB-only answer
    }

    return formatTmdbAnswer(ctx, question);
  }

  // No TMDB match — try plain Gemini
  try {
    const answer = await askGemini(question);
    if (answer && !answer.includes('error connecting') && !answer.includes('Please check your API key')) {
      return answer;
    }
    return `I couldn't find information about "${question}" in my database. Try asking about a specific movie or series title.`;
  } catch {
    return `I couldn't find information about "${question}" in my database. Try asking about a specific movie or series title.`;
  }
}
