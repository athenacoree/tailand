import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Power, Radio, RefreshCw, Tv, X } from 'lucide-react';
import { THAI_LIVE_NEWS_CHANNELS } from '../data/thaiNews';
import { CityLiveFeed, fetchInAppCityNews, getFallbackCityFeed } from '../services/thaiLiveNews';

export interface YouTubeChannelItem {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  tag: string;
}

export interface OfficialThaiChannel {
  id: string;
  name: string;
  thaiName: string;
  category: 'Cine Clásico' | 'Series' | 'Tráilers' | 'Cultura';
  url: string;
  note: string;
  accent: string;
}

export const YOUTUBE_PLAYLIST: YouTubeChannelItem[] = [
  // The living-room TV always starts with this official Sech & Omar Courtz video.
  { id: 'yt_omar_baby', videoId: 'vEDQUdQQ5Pg', title: 'BABY · Video Oficial', artist: 'Sech & Omar Courtz', tag: 'Inicio automático' },
  { id: 'yt_omar_baby_schai', videoId: 'e2z11oiqAls', title: 'BABY SCHAI · Video Oficial', artist: 'Omar Courtz', tag: 'Omar Courtz' },
  { id: 'yt_omar_luces', videoId: 'SaVMFl6MGq8', title: 'LUCES DE COLORES · Video Oficial', artist: 'Omar Courtz', tag: 'Omar Courtz' },
  { id: 'yt_omar_una_noti', videoId: 'en6pByH9azE', title: 'UNA NOTi · Video Oficial', artist: 'Omar Courtz', tag: 'Omar Courtz' },
  { id: 'yt_omar_beachy', videoId: 'gdeOO8JOsM4', title: 'BEACHY', artist: 'Omar Courtz', tag: 'Omar Courtz' },
  { id: 'yt_omar_amandita', videoId: 'bVmINs5j90E', title: 'AMANDITA', artist: 'Omar Courtz', tag: 'Omar Courtz' },
  { id: 'yt_bkk_4k', videoId: 'hd6rZM5wlww', title: 'Bangkok 4K · Recorrido en vivo', artist: 'Thailand Walking Tour', tag: 'Ciudad 4K' },
  { id: 'yt_lofi_live', videoId: 'jfKfPfyJRdk', title: 'Lofi Girl · Radio Chill 24/7', artist: 'Lofi Girl Live', tag: 'Música en vivo' },
  { id: 'yt_film_1', videoId: 'Way9Dexny3w', title: 'Dune: Part Two · Official Trailer', artist: 'Warner Bros. Pictures', tag: 'Cine' },
];

export const THAI_OFFICIAL_CHANNELS: OfficialThaiChannel[] = [
  {
    id: 'ch_film_archive',
    name: 'Film Archive Thailand',
    thaiName: 'หอภาพยนตร์',
    category: 'Cine Clásico',
    url: 'https://www.youtube.com/@FilmArchiveThailand',
    note: 'Películas clásicas tailandesas restauradas (como Santi-Vina) y documentales históricos.',
    accent: '#B45309',
  },
  {
    id: 'ch_thaipbs',
    name: 'Thai PBS',
    thaiName: 'ไทยพีบีเอส',
    category: 'Cultura',
    url: 'https://www.youtube.com/@ThaiPBS',
    note: 'Dramas culturales, noticias y documentales públicos de Tailandia.',
    accent: '#0B6E69',
  },
  {
    id: 'ch_gmmtv',
    name: 'GMMTV Official',
    thaiName: 'จีเอ็มเอ็มทีวี',
    category: 'Series',
    url: 'https://www.youtube.com/@gmmtv',
    note: 'Series juveniles tailandesas oficiales, episodios y tráilers.',
    accent: '#1E3A5F',
  },
  {
    id: 'ch_one31',
    name: 'One31 Official',
    thaiName: 'ช่องวัน31',
    category: 'Series',
    url: 'https://www.youtube.com/@one31official',
    note: 'Lakorns, comedias y dramas populares en horario estelar.',
    accent: '#C65341',
  },
  {
    id: 'ch_ch3',
    name: 'Ch3Thailand',
    thaiName: 'ช่อง 3',
    category: 'Series',
    url: 'https://www.youtube.com/@Ch3Thailand',
    note: 'Mega-producciones y telenovelas tailandesas clásicas y actuales.',
    accent: '#0284C7',
  },
  {
    id: 'ch_gdh',
    name: 'GDH',
    thaiName: 'จีดีเอช',
    category: 'Tráilers',
    url: 'https://www.youtube.com/@GDH559',
    note: 'Tráilers oficiales, cortos y bandas sonoras del cine tailandés moderno.',
    accent: '#DE5B8D',
  },
  {
    id: 'ch_sahamongkol',
    name: 'Sahamongkolfilm',
    thaiName: 'สหมงคลฟิล์ม',
    category: 'Tráilers',
    url: 'https://www.youtube.com/@Sahamongkolfilm',
    note: 'Estudio clásico de cine de acción y drama tailandés.',
    accent: '#6D28D9',
  },
];

const LAST_VIDEO_KEY = 'sawasdee_last_tv_video_v2';
const SAVED_VIDEOS_KEY = 'sawasdee_saved_tv_videos_v2';

export function extractYouTubeId(raw: string): string | null {
  const s = raw.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const match = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

interface YouTubeTvModalProps {
  title: string;
  open: boolean;
  onClose: () => void;
  onPowerOff?: () => void;
  screenMode?: boolean;
  screenElementRef?: React.RefObject<HTMLDivElement | null>;
}

export const YouTubeTvModal: React.FC<YouTubeTvModalProps> = ({
  title,
  open,
  onClose,
  onPowerOff,
  screenMode = false,
  screenElementRef,
}) => {
  const [savedList, setSavedList] = useState<YouTubeChannelItem[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_VIDEOS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as YouTubeChannelItem[];
        if (Array.isArray(parsed)) {
          // Keep the new curated defaults (BABY first) while preserving user-added videos.
          const byVideoId = new Map<string, YouTubeChannelItem>();
          [...YOUTUBE_PLAYLIST, ...parsed].forEach((item) => {
            if (item && typeof item.videoId === 'string') byVideoId.set(item.videoId, item);
          });
          return Array.from(byVideoId.values()).slice(0, 12);
        }
      }
    } catch {
      // ignore invalid local playlist and use curated defaults
    }
    return YOUTUBE_PLAYLIST;
  });

  // Each time the house scene mounts, start the TV from BABY instead of
  // restoring a previously selected channel. The remote can still change it.
  const [activeVideoId, setActiveVideoId] = useState<string>(YOUTUBE_PLAYLIST[0].videoId);

  const [customInput, setCustomInput] = useState('');
  const [remoteTab, setRemoteTab] = useState<'playlist' | 'thai' | 'news'>('playlist');
  const [liveFeed, setLiveFeed] = useState<CityLiveFeed>(() => getFallbackCityFeed('bangkok'));
  const [refreshingNews, setRefreshingNews] = useState(false);
  const [remoteNotice, setRemoteNotice] = useState<string | null>(null);

  const loadNews = (force = false) => {
    setRefreshingNews(true);
    fetchInAppCityNews('bangkok', force)
      .then((loaded) => setLiveFeed(loaded))
      .finally(() => setRefreshingNews(false));
  };

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setRefreshingNews(true);
    fetchInAppCityNews('bangkok')
      .then((loaded) => {
        if (alive) setLiveFeed(loaded);
      })
      .finally(() => {
        if (alive) setRefreshingNews(false);
      });
    return () => {
      alive = false;
    };
  }, [open]);

  const selected =
    savedList.find((v) => v.videoId === activeVideoId) ??
    savedList[0] ??
    YOUTUBE_PLAYLIST[0];

  useEffect(() => {
    try {
      localStorage.setItem(LAST_VIDEO_KEY, activeVideoId);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('sawasdee:tv-sync', { detail: activeVideoId }));
  }, [activeVideoId]);

  const cycleChannel = (dir: -1 | 1) => {
    const idx = Math.max(0, savedList.findIndex((v) => v.videoId === activeVideoId));
    const next = (idx + dir + savedList.length) % savedList.length;
    setActiveVideoId(savedList[next].videoId);
  };

  const loadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(customInput);
    if (!id) return;
    const item: YouTubeChannelItem = {
      id: `custom_${id}`,
      videoId: id,
      title: `Canal guardado (${id.slice(0, 6)})`,
      artist: 'YouTube Oficial',
      tag: 'Guardado',
    };
    const nextList = [item, ...savedList.filter((x) => x.videoId !== id)].slice(0, 12);
    setSavedList(nextList);
    try {
      localStorage.setItem(SAVED_VIDEOS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    setActiveVideoId(id);
    setCustomInput('');
  };

  return (
    <>
      {/* Single iframe remains mounted while the remote selector opens and closes. */}
      <div
        ref={screenMode ? screenElementRef : undefined}
        style={
          screenMode
            ? {
                display: 'none',
                position: 'absolute',
                left: 0,
                top: 0,
                width: 1000,
                height: 562.5,
                transformOrigin: '0 0',
                willChange: 'transform',
              }
            : undefined
        }
        className={
          screenMode
            ? 'pointer-events-auto absolute z-30 overflow-hidden bg-black text-white'
            : 'fixed right-4 bottom-5 z-40 w-56 overflow-hidden rounded-2xl border border-white/20 bg-slate-950 text-white shadow-2xl'
        }
      >
        <div
          className={
            screenMode
              ? 'absolute top-1 right-1 z-10 flex items-center gap-1 opacity-90'
              : 'flex items-center justify-between px-3 py-2'
          }
        >
          <span className={screenMode ? 'sr-only' : 'text-[10px] font-bold'}>
            TV encendida · {selected.title}
          </span>
          <button
            type="button"
            onClick={onPowerOff}
            className="rounded-full bg-black/75 px-2 py-1 text-[9px]"
          >
            Apagar
          </button>
        </div>
        <div className="aspect-video bg-black">
          <iframe
            key={activeVideoId}
            src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?rel=0&modestbranding=1&enablejsapi=1&autoplay=1&mute=1&playsinline=1`}
            title={selected.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="aspect-video h-full w-full border-0"
          />
        </div>
        {!screenMode && (
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-white/10 px-3 py-2 text-[10px] font-semibold"
          >
            Control remoto
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4"
          onClick={onClose}
        >
          <div
            className="anim-sheet flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#0F172A] text-white shadow-2xl ring-1 ring-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600">
                  <Tv className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">{title} · Control Remoto</h3>
                  <p className="text-[11px] text-slate-400">
                    Canales oficiales sin servidor · Sincronizado con tu iPhone 18
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar control remoto"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Remote Quick Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/80 px-5 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cycleChannel(-1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold hover:bg-white/20"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>CH -</span>
                </button>
                <button
                  type="button"
                  onClick={() => cycleChannel(1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold hover:bg-white/20"
                >
                  <span>CH +</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRemoteTab('playlist')}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                    remoteTab === 'playlist' ? 'bg-red-600 text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  Mis Canales ({savedList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRemoteTab('news')}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                    remoteTab === 'news' ? 'bg-amber-600 text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  <span>Noticias</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRemoteTab('thai')}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                    remoteTab === 'thai' ? 'bg-[#0B6E69] text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  Canales de Tailandia
                </button>
                {onPowerOff && (
                  <button
                    type="button"
                    onClick={() => {
                      onPowerOff();
                      onClose();
                    }}
                    title="Apagar TV"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600/80 hover:bg-rose-600"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {/* Paste any official Thai movie/series YouTube URL */}
              <form onSubmit={loadCustom} className="flex gap-2">
                <input
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Pega cualquier enlace o ID de película/serie de YouTube…"
                  className="min-w-0 flex-1 rounded-xl bg-white/10 px-3.5 py-2 text-xs text-white placeholder-slate-400 outline-none ring-1 ring-white/15 focus:ring-red-500"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-red-600 px-4 text-xs font-bold hover:bg-red-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Guardar</span>
                </button>
              </form>

              {remoteTab === 'playlist' ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {savedList.map((item) => {
                    const active = activeVideoId === item.videoId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveVideoId(item.videoId)}
                        className={`rounded-xl px-3 py-3 text-left text-xs transition-colors ${
                          active ? 'bg-red-600 ring-1 ring-white/40' : 'bg-white/10 hover:bg-white/20'
                        }`}
                      >
                        <span className="block font-semibold">{item.title}</span>
                        <span className="mt-1 block text-[10px] opacity-80">
                          {item.artist} · {item.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : remoteTab === 'news' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 px-3 py-2 text-[11px] leading-snug text-amber-100 ring-1 ring-amber-400/25">
                    <span>
                      {liveFeed.isLive
                        ? 'Noticias reales en vivo dentro de tu TV'
                        : 'Boletín local de respaldo · pulsa Actualizar para intentar conexión en vivo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => loadNews(true)}
                      disabled={refreshingNews}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3 w-3 ${refreshingNews ? 'animate-spin' : ''}`} />
                      <span>{refreshingNews ? 'Cargando' : 'Actualizar'}</span>
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {liveFeed.articles.map((art) => (
                      <div
                        key={art.id}
                        className="flex flex-col justify-between rounded-2xl bg-white/8 p-3 ring-1 ring-white/12"
                      >
                        <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold">
                          <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-amber-200">
                            {art.source}
                          </span>
                          <span className="text-slate-400">{art.publishedLabel}</span>
                        </div>
                        <div className="mt-1.5 text-xs font-bold leading-snug text-white">
                          {art.title}
                        </div>
                        <p className="mt-1 text-[10.5px] leading-snug text-slate-300">{art.summary}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                    <div className="mb-1.5 text-[10.5px] font-bold text-slate-300">
                      Señales oficiales tailandesas (pega su enlace de video arriba para reproducirlo aquí dentro):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {THAI_LIVE_NEWS_CHANNELS.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setRemoteNotice(`Copia un video o directo de ${ch.name} y pégalo arriba para verlo sin salir.`);
                          }}
                          className="rounded-full px-2.5 py-1 text-[10px] font-bold text-white"
                          style={{ backgroundColor: ch.accent }}
                        >
                          {ch.name}
                        </button>
                      ))}
                    </div>
                    {remoteNotice && (
                      <p className="mt-2 text-[10px] text-amber-200">{remoteNotice}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="rounded-xl bg-white/8 px-3 py-2 text-[11px] leading-snug text-slate-300">
                    Para no sacarte del juego, aquí puedes elegir señales integradas o pegar el enlace de cualquier video o película oficial de YouTube en la barra de arriba y se reproduce dentro de tu TV:
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {THAI_OFFICIAL_CHANNELS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setRemoteNotice(`${ch.name} (${ch.thaiName}): pega el enlace del episodio en la barra superior para reproducirlo dentro del juego.`);
                        }}
                        className="flex flex-col justify-between rounded-2xl bg-white/8 p-3 text-left ring-1 ring-white/12 hover:bg-white/14"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className="inline-block rounded-full px-2 py-0.5 text-[9.5px] font-bold text-white"
                              style={{ backgroundColor: ch.accent }}
                            >
                              {ch.category}
                            </span>
                            <div className="mt-1 text-xs font-bold text-white">
                              {ch.name}{' '}
                              <span className="font-normal text-slate-400">· {ch.thaiName}</span>
                            </div>
                          </div>
                          <Play className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                        </div>
                        <p className="mt-1.5 text-[10.5px] leading-snug text-slate-300">{ch.note}</p>
                      </button>
                    ))}
                  </div>
                  {remoteNotice && (
                    <p className="rounded-xl bg-[#0B6E69]/35 px-3 py-2 text-[10.5px] text-teal-100">
                      {remoteNotice}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
