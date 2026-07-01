import type { NewsArticle, NewsCategory, Industry } from '../types';
import { detectNewsIndustry } from '../services/newsDetectionService';

const RSS2JSON_PROXY = 'https://api.rss2json.com/v1/api.json';
const CACHE_TTL = 60 * 60 * 1000;

const RSS_QUERIES: Record<string, string> = {
  Bollywood: 'Bollywood OR "Hindi cinema"',
  Tamil: '"Tamil cinema" OR Kollywood',
  Telugu: '"Telugu cinema" OR Tollywood',
  Bengali: '"Bangla cinema" OR "Bengali cinema"',
  OTT: '"OTT platform" OR "web series" OR "streaming service" OR "movie streaming" OR "TV series" OR "new series"',
  Hollywood: '"movie news" OR "Hollywood film" OR "new movie release" OR "box office" OR "film industry" -Bollywood -Hindi -Kollywood -Tollywood',
};

const RSS_INDUSTRIES = Object.keys(RSS_QUERIES);

function buildRssUrl(industry: string): string {
  const query = RSS_QUERIES[industry];
  if (!query) return '';
  const isHollywood = industry === 'Hollywood';
  const region = isHollywood
    ? 'hl=en-US&gl=US&ceid=US:en'
    : 'hl=en-IN&gl=IN&ceid=IN:en';
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${region}`;
  return `${RSS2JSON_PROXY}?rss_url=${encodeURIComponent(rssUrl)}`;
}

interface Rss2JsonItem {
  title: string;
  description: string;
  link: string;
  pubDate: string;
  thumbnail: string;
  enclosure?: { link: string };
  source?: string;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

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

function getCache(industry: string): NewsArticle[] | null {
  try {
    const raw = localStorage.getItem(`rss-${industry}`);
    if (!raw) return null;
    const { timestamp, articles } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    return articles;
  } catch { return null; }
}

function setCache(industry: string, articles: NewsArticle[]) {
  try {
    localStorage.setItem(`rss-${industry}`, JSON.stringify({ timestamp: Date.now(), articles }));
  } catch { /* silent */ }
}

function extractImage(item: Rss2JsonItem): string {
  if (item.enclosure?.link) return item.enclosure.link;
  if (item.thumbnail) return item.thumbnail;
  const imgMatch = item.description.match(/<img[^>]+src=["']([^"']+)["']/);
  return imgMatch ? imgMatch[1] : '';
}

function extractSource(item: Rss2JsonItem): string {
  if (item.source) return item.source;
  const srcMatch = item.description.match(/<[^>]+>\s*([^<]+)\s*<\//);
  const domain = item.link ? new URL(item.link).hostname.replace('www.', '') : '';
  return domain || 'Google News';
}

export async function fetchRssNewsByIndustry(industry: string): Promise<NewsArticle[]> {
  const url = buildRssUrl(industry);
  if (!url) return [];

  const cached = getCache(industry);
  if (cached) return cached;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.items?.length) return [];

    const articles: NewsArticle[] = data.items.map((item: Rss2JsonItem, i: number) => {
      const cleanDesc = stripHtml(item.description);
      const src = extractSource(item);
      const detection = detectNewsIndustry(item.title, cleanDesc, src);
      return {
        id: hashStr(item.link || item.title) + i + industry.charCodeAt(0),
        title: item.title || 'Untitled',
        summary: cleanDesc.slice(0, 200),
        content: cleanDesc.slice(0, 500),
        image: extractImage(item),
        date: new Date(item.pubDate).toLocaleDateString('en-US', {
          year: 'numeric', month: 'long', day: 'numeric',
        }),
        category: detectCategory(item.title, cleanDesc),
        industry: detection.industry as Industry,
        url: item.link || '',
        source: src,
      };
    });

    if (articles.length) setCache(industry, articles);
    return articles;
  } catch {
    return [];
  }
}

export async function fetchAllRssNews(): Promise<NewsArticle[]> {
  const results = await Promise.allSettled(
    RSS_INDUSTRIES.map(ind => fetchRssNewsByIndustry(ind))
  );
  const all: NewsArticle[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') all.push(...r.value);
  }
  return all;
}

export function hasRssNews(): boolean {
  return true;
}
