import type { ThailandCityId } from '../data/thailandCities';
import { CITY_NEWS_BULLETINS } from '../data/thaiNews';

export interface InAppNewsArticle {
  id: string;
  title: string;
  summary: string;
  source: string;
  category: 'Noticias' | 'Cultura' | 'Ciudad' | 'Guía Real';
  publishedLabel: string;
}

export interface CityLiveFeed {
  cityId: ThailandCityId;
  wikiTitle: string;
  wikiSummary: string;
  articles: InAppNewsArticle[];
  isLive: boolean;
  updatedAt: number;
}

const CACHE_PREFIX = 'sawasdee_inapp_news_v2_';
const CACHE_TTL_MS = 15 * 60 * 1000;

const WIKI_SLUGS: Record<ThailandCityId, string> = {
  bangkok: 'Bangkok',
  chiang_mai: 'Chiang_Mai',
  ayutthaya: 'Ayutthaya',
  phuket: 'Phuket',
  khon_kaen: 'Khon_Kaen',
  pattaya: 'Pattaya',
  krabi: 'Krabi',
  hat_yai: 'Hat_Yai',
};

const CITY_QUERY_TERMS: Record<ThailandCityId, string> = {
  bangkok: 'Bangkok OR Tailandia',
  chiang_mai: 'Chiang Mai OR Tailandia',
  ayutthaya: 'Ayutthaya OR Tailandia',
  phuket: 'Phuket OR Tailandia',
  khon_kaen: 'Khon Kaen OR Tailandia',
  pattaya: 'Pattaya OR Tailandia',
  krabi: 'Krabi OR Tailandia',
  hat_yai: 'Hat Yai OR Tailandia',
};

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDateLabel(raw?: string): string {
  if (!raw) return 'Hoy';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10) || 'Hoy';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

function parseRssXml(xmlText: string, sourceName: string, idPrefix: string): InAppNewsArticle[] {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    const items = Array.from(doc.querySelectorAll('item'));
    const out: InAppNewsArticle[] = [];
    for (let i = 0; i < Math.min(items.length, 6); i++) {
      const it = items[i];
      const rawTitle = it.querySelector('title')?.textContent ?? '';
      const rawDesc = it.querySelector('description')?.textContent ?? '';
      const pubDate = it.querySelector('pubDate')?.textContent ?? '';
      const sourceEl = it.querySelector('source')?.textContent ?? '';
      const title = stripHtml(rawTitle);
      if (!title || title.length < 6) continue;
      const summary =
        stripHtml(rawDesc).slice(0, 220) ||
        `Titular actualizado desde ${sourceEl || sourceName}.`;
      out.push({
        id: `${idPrefix}_${i}_${title.slice(0, 8)}`,
        title: title.replace(/\s+-\s+[^-]+$/, '').trim() || title,
        summary,
        source: stripHtml(sourceEl) || sourceName,
        category: 'Noticias',
        publishedLabel: formatDateLabel(pubDate),
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchWithTimeout(url: string, ms = 5500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function getFallbackCityFeed(cityId: ThailandCityId): CityLiveFeed {
  const bulletins = CITY_NEWS_BULLETINS[cityId] ?? CITY_NEWS_BULLETINS.bangkok;
  const wikiTitle = WIKI_SLUGS[cityId].replace(/_/g, ' ');
  return {
    cityId,
    wikiTitle,
    wikiSummary:
      cityId === 'bangkok'
        ? 'Bangkok (กรุงเทพมหานคร) es la capital de Tailandia: mezcla templos dorados históricos, rascacielos modernos, BTS Skytrain, universidades como Chulalongkorn y famosos mercados nocturnos.'
        : cityId === 'chiang_mai'
          ? 'Chiang Mai es la capital cultural del norte de Tailandia, rodeada de montañas y un foso histórico con templos Lanna, cafés artesanales y el monte Doi Suthep.'
          : cityId === 'ayutthaya'
            ? 'Ayutthaya fue la antigua capital del Reino de Siam; su Parque Histórico alberga majestuosos templos y torres de ladrillo rojo junto al río Chao Phraya.'
            : cityId === 'phuket'
              ? 'Phuket es la mayor isla de Tailandia en el mar de Andamán, famosa por su arquitectura sino-portuguesa pastel, bahías turquesa y colinas verdes.'
              : 'Khon Kaen es el corazón moderno y universitario del noreste (Isan), conocido por el lago Bueng Kaen Nakhon, su templo de nueve niveles y su vida nocturna.',
    articles: bulletins.map((b, i) => ({
      id: `local_${cityId}_${i}`,
      title: b.split(':')[0] || `Actualidad en ${wikiTitle}`,
      summary: b,
      source: 'Boletín Local',
      category: 'Ciudad',
      publishedLabel: 'Hoy',
    })),
    isLive: false,
    updatedAt: Date.now(),
  };
}

/**
 * Multi-source live Thailand news fetcher (free, no API key, CORS-safe, client-side only).
 * Falls through Google News ES RSS -> Bangkok Post RSS -> Thai PBS World RSS -> Wikipedia ES REST.
 */
export async function fetchInAppCityNews(
  cityId: ThailandCityId,
  forceRefresh = false
): Promise<CityLiveFeed> {
  const key = `${CACHE_PREFIX}${cityId}`;
  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as CityLiveFeed;
        if (parsed && Date.now() - parsed.updatedAt < CACHE_TTL_MS && parsed.isLive) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const base = getFallbackCityFeed(cityId);
  const slug = WIKI_SLUGS[cityId];
  let wikiSummary = base.wikiSummary;
  let wikiTitle = base.wikiTitle;
  let gotLive = false;
  const articles: InAppNewsArticle[] = [];

  const q = encodeURIComponent(CITY_QUERY_TERMS[cityId] ?? 'Tailandia');
  const googleRssUrl = `https://news.google.com/rss/search?q=${q}&hl=es-419&gl=US&ceid=US:es-419`;
  const bangkokPostRssUrl = 'https://www.bangkokpost.com/rss/data/topstories.xml';
  const thaiPbsRssUrl = 'https://www.thaipbsworld.com/feed/';

  // Run Wikipedia ES summary in parallel with live news cascade
  const wikiTask = (async () => {
    try {
      const res = await fetchWithTimeout(
        `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`,
        5000
      );
      if (res.ok) {
        const json = (await res.json()) as { title?: string; extract?: string };
        if (json.extract && json.extract.length > 40) {
          wikiTitle = json.title ?? wikiTitle;
          wikiSummary = json.extract.slice(0, 340);
          gotLive = true;
        }
      }
    } catch {
      // ignore
    }
  })();

  const newsTask = (async () => {
    // Source 1: Google News RSS in Spanish via rss2json
    try {
      const res = await fetchWithTimeout(
        `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(googleRssUrl)}`,
        5500
      );
      if (res.ok) {
        const data = (await res.json()) as {
          status?: string;
          items?: { title?: string; description?: string; pubDate?: string; guid?: string; author?: string }[];
        };
        if (Array.isArray(data.items) && data.items.length > 0) {
          data.items.slice(0, 6).forEach((it, idx) => {
            const rawT = stripHtml(it.title ?? '');
            if (!rawT) return;
            const dashParts = rawT.split(' - ');
            const inferredSource = dashParts.length > 1 ? dashParts.pop() : it.author;
            const cleanTitle = dashParts.join(' - ').trim() || rawT;
            articles.push({
              id: `gnews_${idx}_${(it.guid ?? cleanTitle).slice(-6)}`,
              title: cleanTitle,
              summary:
                stripHtml(it.description ?? '').slice(0, 220) ||
                `Noticia reciente sobre ${wikiTitle} publicada por ${inferredSource || 'Google News'}.`,
              source: stripHtml(inferredSource || 'Google News ES'),
              category: 'Noticias',
              publishedLabel: formatDateLabel(it.pubDate),
            });
          });
        }
      }
    } catch {
      // fall through
    }

    // Source 2: Google News RSS XML via allorigins raw proxy
    if (articles.length < 2) {
      try {
        const res = await fetchWithTimeout(
          `https://api.allorigins.win/raw?url=${encodeURIComponent(googleRssUrl)}`,
          6000
        );
        if (res.ok) {
          const xml = await res.text();
          const parsed = parseRssXml(xml, 'Google News ES', 'gxml');
          articles.push(...parsed);
        }
      } catch {
        // fall through
      }
    }

    // Source 3: Bangkok Post RSS XML via allorigins raw proxy
    if (articles.length < 2) {
      try {
        const res = await fetchWithTimeout(
          `https://api.allorigins.win/raw?url=${encodeURIComponent(bangkokPostRssUrl)}`,
          6000
        );
        if (res.ok) {
          const xml = await res.text();
          const parsed = parseRssXml(xml, 'Bangkok Post', 'bkp');
          articles.push(...parsed);
        }
      } catch {
        // fall through
      }
    }

    // Source 4: Thai PBS World RSS via rss2json
    if (articles.length < 2) {
      try {
        const res = await fetchWithTimeout(
          `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(thaiPbsRssUrl)}`,
          5500
        );
        if (res.ok) {
          const data = (await res.json()) as {
            items?: { title?: string; description?: string; pubDate?: string; guid?: string }[];
          };
          if (Array.isArray(data.items) && data.items.length > 0) {
            data.items.slice(0, 6).forEach((it, idx) => {
              const t = stripHtml(it.title ?? 'Noticias de Tailandia');
              const d = stripHtml(it.description ?? '').slice(0, 220);
              articles.push({
                id: `tpbs_${idx}_${it.guid?.slice(-6) ?? idx}`,
                title: t,
                summary: d || 'Reporte informativo actualizado desde Tailandia.',
                source: 'Thai PBS World',
                category: 'Noticias',
                publishedLabel: formatDateLabel(it.pubDate),
              });
            });
          }
        }
      } catch {
        // ignore
      }
    }

    if (articles.length > 0) gotLive = true;
  })();

  await Promise.all([wikiTask, newsTask]);

  // Deduplicate by normalized title
  const seen = new Set<string>();
  const deduped = articles.filter((a) => {
    const k = a.title.toLowerCase().slice(0, 48);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const finalFeed: CityLiveFeed = {
    cityId,
    wikiTitle,
    wikiSummary,
    articles: deduped.length > 0 ? [...deduped, ...base.articles] : base.articles,
    isLive: gotLive,
    updatedAt: Date.now(),
  };

  if (gotLive) {
    try {
      localStorage.setItem(key, JSON.stringify(finalFeed));
    } catch {
      // ignore quota errors
    }
  }
  return finalFeed;
}
