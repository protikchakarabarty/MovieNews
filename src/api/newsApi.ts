import type { NewsArticle, NewsCategory, Industry } from '../types';
import { detectNewsIndustry } from '../services/newsDetectionService';

const NEWS_API_BASE = 'https://newsapi.org/v2';
const CACHE_TTL = 60 * 60 * 1000;

let newsApiKey: string | null = import.meta.env.VITE_NEWS_API_KEY || null;

export function setNewsApiKey(key: string) { newsApiKey = key; }
export function getNewsApiKey(): string | null { return newsApiKey; }
export function hasNewsApiKey(): boolean { return !!newsApiKey; }

function detectCategory(title: string, description: string): NewsCategory {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes('trailer') || text.includes('teaser')) return 'Trailer';
  if (text.includes('release') || text.includes('premiere') || text.includes('opening')) return 'Release Date';
  if (text.includes('cast') || text.includes('casting') || text.includes('starring')) return 'Casting';
  if (text.includes('review') || text.includes('rating') || text.includes('critic')) return 'Review';
  if (text.includes('production') || text.includes('filming') || text.includes('shoot')) return 'Production';
  return 'Update';
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

function truncateContent(text: string, maxLen = 500): string {
  if (!text || text.length <= maxLen) return text || '';
  return text.slice(0, text.lastIndexOf(' ', maxLen)) + '...';
}

interface NewsApiArticle {
  title: string;
  description: string;
  content: string;
  urlToImage: string | null;
  url: string;
  publishedAt: string;
  source: { name: string };
}

function transformArticle(a: NewsApiArticle, index: number): NewsArticle {
  const title = a.title || 'Untitled';
  const description = a.description || '';
  const detection = detectNewsIndustry(title, description, a.source?.name);
  return {
    id: hashString(a.url || title) + index,
    title,
    summary: description.slice(0, 200),
    content: truncateContent(a.content || description),
    image: a.urlToImage || '',
    date: new Date(a.publishedAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
    }),
    category: detectCategory(title, description),
    industry: detection.industry as Industry,
    url: a.url || '',
    source: a.source?.name || 'NewsAPI',
  };
}

interface CacheData {
  timestamp: number;
  articles: NewsArticle[];
}

function getCache(key: string): NewsArticle[] | null {
  try {
    const raw = localStorage.getItem(`newsapi-${key}`);
    if (!raw) return null;
    const cache: CacheData = JSON.parse(raw);
    if (Date.now() - cache.timestamp > CACHE_TTL) return null;
    return cache.articles;
  } catch { return null; }
}

function setCache(key: string, articles: NewsArticle[]) {
  try {
    localStorage.setItem(`newsapi-${key}`, JSON.stringify({ timestamp: Date.now(), articles }));
  } catch { /* silent */ }
}

async function queryNewsApi(params: Record<string, string>, pageSize = 12): Promise<NewsArticle[]> {
  if (!newsApiKey) return [];
  const qs = new URLSearchParams({ ...params, apiKey: newsApiKey, pageSize: String(pageSize) });
  try {
    const res = await fetch(`${NEWS_API_BASE}/everything?${qs}`);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.articles?.length) return [];
    return data.articles.map(transformArticle);
  } catch { return []; }
}

export async function fetchMovieNews(pageSize = 12): Promise<NewsArticle[]> {
  if (!newsApiKey) return [];

  const cachedGlobal = getCache('global');
  const cachedIndian = getCache('indian');
  if (cachedGlobal && cachedIndian) return [...cachedGlobal, ...cachedIndian];

  const [globalArticles, indianArticles] = await Promise.all([
    cachedGlobal ? Promise.resolve<NewsArticle[]>([]) : queryNewsApi({
      q: '(movie OR film OR cinema)',
      language: 'en',
      sortBy: 'publishedAt',
    }, pageSize),
    cachedIndian ? Promise.resolve<NewsArticle[]>([]) : queryNewsApi({
      q: '(movie OR film) AND ((Bollywood OR Kollywood OR Tollywood) OR ("Tamil cinema" OR "Telugu cinema" OR "Bangla cinema") OR (OTT OR "web series" OR streaming) OR ("Indian film" OR "Indian cinema"))',
      language: 'en',
      sortBy: 'publishedAt',
    }, pageSize * 2),
  ]);

  if (globalArticles.length) setCache('global', globalArticles);
  if (indianArticles.length) setCache('indian', indianArticles);

  const seen = new Set<number>();
  const merged: NewsArticle[] = [];
  for (const list of [cachedGlobal || globalArticles, cachedIndian || indianArticles]) {
    for (const a of list) {
      if (!seen.has(a.id)) { seen.add(a.id); merged.push(a); }
    }
  }

  return merged;
}

export async function fetchMovieNewsByIndustry(industry: Industry, pageSize = 12): Promise<NewsArticle[]> {
  const all = await fetchMovieNews(pageSize * 3);
  return all.filter(a => a.industry === industry);
}
