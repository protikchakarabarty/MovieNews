import type { NewsArticle, NewsCategory, Industry } from '../types';
import { detectNewsIndustry } from '../services/newsDetectionService';

const BASE = 'https://api.newsdata.io/v1';
const CACHE_PREFIX = 'newsdata-';
const CACHE_TTL = 60 * 60 * 1000;

let newsDataKey: string | null = import.meta.env.VITE_NEWSDATA_API_KEY || null;

export function setNewsDataKey(key: string) { newsDataKey = key; }
export function getNewsDataKey(): string | null { return newsDataKey; }

const langToIndustry: Record<string, Industry> = {
  hi: 'Bollywood', ta: 'Tamil', te: 'Telugu', bn: 'Bengali',
};

const langKeywords: Record<string, string> = {
  hi: 'Bollywood+AND+(movie+OR+film+OR+cinema)',
  ta: 'Tamil+cinema+AND+(movie+OR+film+OR+cinema)',
  te: 'Telugu+cinema+AND+(movie+OR+film+OR+cinema)',
  bn: 'Bangla+cinema+AND+(movie+OR+film+OR+cinema)',
};

function detectCategory(title: string, description: string): NewsCategory {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes('trailer') || text.includes('teaser')) return 'Trailer';
  if (text.includes('release') || text.includes('premiere') || text.includes('opening')) return 'Release Date';
  if (text.includes('cast') || text.includes('casting') || text.includes('starring')) return 'Casting';
  if (text.includes('review') || text.includes('rating') || text.includes('critic')) return 'Review';
  if (text.includes('production') || text.includes('filming') || text.includes('shoot')) return 'Production';
  return 'Update';
}

function hashStr(s: string): number {
  let hash = 0;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); hash = ((hash << 5) - hash) + c; hash |= 0; }
  return Math.abs(hash);
}

function truncate(text: string, maxLen = 500): string {
  if (!text || text.length <= maxLen) return text || '';
  return text.slice(0, text.lastIndexOf(' ', maxLen)) + '...';
}

interface NewsDataArticle {
  article_id: string;
  title: string;
  description: string;
  content: string;
  image_url: string | null;
  link: string;
  pubDate: string;
  source_name: string;
}

function getCache(lang: string): NewsArticle[] | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (!raw) return null;
    const { timestamp, articles } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    return articles;
  } catch { return null; }
}

function setCache(lang: string, articles: NewsArticle[]) {
  try { localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify({ timestamp: Date.now(), articles })); }
  catch { /* silent */ }
}

async function fetchByLanguage(lang: string): Promise<NewsArticle[]> {
  if (!newsDataKey) return [];
  const cached = getCache(lang);
  if (cached) return cached;

  const q = langKeywords[lang] || '(movie+OR+film+OR+cinema)';
  const url = `${BASE}/news?apikey=${newsDataKey}&language=${lang}&q=${q}&size=10`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.results?.length) return [];

    const articles = data.results.map((a: NewsDataArticle, i: number) => {
      const src = a.source_name || 'NewsData';
      const detection = detectNewsIndustry(a.title, a.description, src);
      return {
        id: hashStr(a.article_id || a.link) + i,
        title: a.title || 'Untitled',
        summary: (a.description || '').slice(0, 200),
        content: truncate(a.content || a.description || ''),
        image: a.image_url || '',
        date: new Date(a.pubDate).toLocaleDateString('en-US', {
          year: 'numeric', month: 'long', day: 'numeric',
        }),
        category: detectCategory(a.title, a.description),
        industry: detection.industry as Industry,
        url: a.link || '',
        source: src,
      };
    });

    setCache(lang, articles);
    return articles;
  } catch { return []; }
}

export async function fetchAllIndustryNews(): Promise<NewsArticle[]> {
  const results = await Promise.all(
    Object.keys(langToIndustry).map(lang => fetchByLanguage(lang))
  );
  return results.flat();
}
