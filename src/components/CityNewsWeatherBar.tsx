import React, { useEffect, useState } from 'react';
import { BookOpen, CloudRain, Moon, Newspaper, Radio, Sun, Wind, X } from 'lucide-react';
import type { ThailandCityId } from '../data/thailandCities';
import { fetchInAppCityNews, getFallbackCityFeed, CityLiveFeed } from '../services/thaiLiveNews';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';

interface CityNewsWeatherBarProps {
  cityId: ThailandCityId;
  cityName: string;
  weather: LiveCityWeather;
  clock: ThailandClockInfo;
}

/**
 * Compact floating live-weather & in-app Thai news reader pill for walkable cities.
 * Displays real headlines & city encyclopedia info DIRECTLY inside the game (never exits to external tabs).
 */
export const CityNewsWeatherBar: React.FC<CityNewsWeatherBarProps> = ({
  cityId,
  cityName,
  weather,
  clock,
}) => {
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<CityLiveFeed>(() => getFallbackCityFeed(cityId));
  const [bulletinIdx, setBulletinIdx] = useState(0);
  const [readerTab, setReaderTab] = useState<'news' | 'guide'>('news');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setFeed(getFallbackCityFeed(cityId));
    setBulletinIdx(0);
    setSelectedArticleId(null);
    fetchInAppCityNews(cityId).then((loaded) => {
      if (alive) setFeed(loaded);
    });
    return () => {
      alive = false;
    };
  }, [cityId]);

  useEffect(() => {
    if (feed.articles.length <= 1) return;
    const id = window.setInterval(() => {
      setBulletinIdx((i) => (i + 1) % feed.articles.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [feed.articles.length]);

  const WeatherIcon = weather.isRaining
    ? CloudRain
    : clock.dayPhase === 'night'
      ? Moon
      : Sun;

  const activeHeadline = feed.articles[bulletinIdx]?.title ?? `Actualidad en ${cityName}`;
  const selectedArticle = feed.articles.find((a) => a.id === selectedArticleId) ?? null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="nav-pill-glass tap-spring fixed bottom-[76px] left-2 z-20 flex max-w-[235px] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-left text-[10px] font-semibold text-slate-900 shadow-md sm:bottom-5 sm:left-3 sm:max-w-[300px]"
        aria-label="Abrir clima real y noticias en vivo dentro del juego"
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${
            weather.isRaining
              ? 'bg-[#2B5A78]'
              : clock.dayPhase === 'night'
                ? 'bg-[#1E293B]'
                : 'bg-[#C88A1E]'
          }`}
        >
          <WeatherIcon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 font-bold leading-tight">
            <span>{weather.temperatureC}°C</span>
            <span className="text-slate-400">·</span>
            <span>{clock.formattedTime} TH</span>
            {(weather.isLive || feed.isLive) && (
              <span className="rounded bg-emerald-600/15 px-1 text-[8.5px] font-extrabold text-emerald-700">
                VIVO
              </span>
            )}
          </span>
          <span className="block truncate text-[9.5px] text-slate-600">{activeHeadline}</span>
        </span>
        <Radio className="h-3.5 w-3.5 shrink-0 text-[#C65341]" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-3 pb-20 sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label={`Noticias y clima de ${cityName}`}
            className="anim-sheet flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl ring-1 ring-slate-900/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between bg-[#0B6E69] px-4 py-3 text-white">
              <div>
                <div className="text-sm font-bold">{cityName} · Noticias y Clima</div>
                <div className="text-[10.5px] text-white/85">
                  Hora Tailandia {clock.formattedTime} · {weather.conditionEs} ({weather.conditionTh})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar panel de noticias"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex shrink-0 gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setReaderTab('news');
                  setSelectedArticleId(null);
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
                  readerTab === 'news' ? 'bg-[#0B6E69] text-white' : 'bg-white text-slate-700'
                }`}
              >
                <Newspaper className="h-3.5 w-3.5" />
                <span>Titulares ({feed.articles.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReaderTab('guide');
                  setSelectedArticleId(null);
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
                  readerTab === 'guide' ? 'bg-[#C88A1E] text-white' : 'bg-white text-slate-700'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Sobre {cityName}</span>
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {/* Live Weather Stats */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-2">
                  <div className="text-base font-extrabold text-slate-900">{weather.temperatureC}°C</div>
                  <div className="text-[9.5px] text-slate-500">Sens. {weather.apparentTempC}°C</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <div className="text-base font-extrabold text-slate-900">{weather.humidityPct}%</div>
                  <div className="text-[9.5px] text-slate-500">Humedad</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  <div className="inline-flex items-center gap-0.5 text-base font-extrabold text-slate-900">
                    <Wind className="h-3.5 w-3.5 text-[#0B6E69]" />
                    <span>{weather.windKmh}</span>
                  </div>
                  <div className="text-[9.5px] text-slate-500">km/h viento</div>
                </div>
              </div>

              {readerTab === 'guide' ? (
                <div className="space-y-2 rounded-2xl bg-amber-50/70 p-3.5 ring-1 ring-amber-200/70">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{feed.wikiTitle}</h4>
                    <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[9.5px] font-bold text-amber-900">
                      {feed.isLive ? 'Wikipedia Oficial' : 'Guía Local'}
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-slate-700">{feed.wikiSummary}</p>
                </div>
              ) : selectedArticle ? (
                <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
                  <button
                    type="button"
                    onClick={() => setSelectedArticleId(null)}
                    className="text-[10.5px] font-bold text-[#0B6E69]"
                  >
                    ← Volver a todos los titulares
                  </button>
                  <div className="flex items-center gap-2 text-[9.5px] font-bold">
                    <span className="rounded-full bg-[#0B6E69] px-2 py-0.5 text-white">
                      {selectedArticle.source}
                    </span>
                    <span className="text-slate-500">{selectedArticle.publishedLabel}</span>
                  </div>
                  <h4 className="text-sm font-bold leading-snug text-slate-900">
                    {selectedArticle.title}
                  </h4>
                  <p className="text-[11.5px] leading-relaxed text-slate-700">
                    {selectedArticle.summary}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {feed.articles.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setSelectedArticleId(art.id)}
                      className="block w-full rounded-2xl border border-slate-200 bg-white p-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold">
                        <span className="text-[#0B6E69]">{art.source}</span>
                        <span className="text-slate-400">{art.publishedLabel}</span>
                      </div>
                      <div className="mt-1 text-xs font-bold leading-snug text-slate-900">
                        {art.title}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] text-slate-600">{art.summary}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
