import React, { useEffect, useState } from 'react';
import {
  Camera,
  Car,
  Check,
  ChevronRight,
  Download,
  Hash,
  Home,
  MessageSquare,
  Newspaper,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { THAILAND_CITIES, ThailandCityId } from '../data/thailandCities';
import {
  CityLiveFeed,
  fetchInAppCityNews,
  getFallbackCityFeed,
  InAppNewsArticle,
} from '../services/thaiLiveNews';
import { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import { CityBuildingId } from '../types/game';

export type InstallableAppId = 'line' | 'whatsapp' | 'discord' | 'grab' | 'cctv' | 'news_th';

export interface InstallableAppDef {
  id: InstallableAppId;
  name: string;
  subtitle: string;
  category: string;
  sizeMb: string;
  bg: string;
  accentHex: string;
  badge?: string;
}

export const APP_STORE_CATALOG: InstallableAppDef[] = [
  {
    id: 'line',
    name: 'LINE',
    subtitle: 'La app #1 de Tailandia · Chats y stickers',
    category: 'Social',
    sizeMb: '84 MB',
    bg: 'bg-[#06C755]',
    accentHex: '#06C755',
    badge: 'Popular TH',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    subtitle: 'Mensajes rápidos y envío de fotos',
    category: 'Social',
    sizeMb: '62 MB',
    bg: 'bg-[#25D366]',
    accentHex: '#25D366',
  },
  {
    id: 'discord',
    name: 'Discord',
    subtitle: 'Canales de Bangkok, Chiang Mai y juegos',
    category: 'Comunidad',
    sizeMb: '98 MB',
    bg: 'bg-[#5865F2]',
    accentHex: '#5865F2',
  },
  {
    id: 'grab',
    name: 'Grab',
    subtitle: 'Viajes rápidos por la ciudad',
    category: 'Transporte',
    sizeMb: '51 MB',
    bg: 'bg-[#00B14F]',
    accentHex: '#00B14F',
    badge: 'Popular TH',
  },
  {
    id: 'cctv',
    name: 'Cámaras CCTV',
    subtitle: 'Seguridad en vivo y captura de fotos',
    category: 'Seguridad',
    sizeMb: '34 MB',
    bg: 'bg-slate-900',
    accentHex: '#0F172A',
  },
  {
    id: 'news_th',
    name: 'Noticias TH',
    subtitle: 'Titulares reales sin salir del juego',
    category: 'Noticias',
    sizeMb: '28 MB',
    bg: 'bg-rose-600',
    accentHex: '#E11D48',
  },
];

export interface SocialAppMessage {
  id: string;
  sender: 'me' | 'them';
  author: string;
  text: string;
  time: string;
  photoDataUrl?: string;
  photoCaption?: string;
}

export type SocialChannelKey =
  | 'line:somchai'
  | 'line:ploy'
  | 'whatsapp:familia'
  | 'whatsapp:amigos'
  | 'discord:general-bangkok'
  | 'discord:chiang-mai'
  | 'discord:juegos-th';

export const DEFAULT_SOCIAL_THREADS: Record<SocialChannelKey, SocialAppMessage[]> = {
  'line:somchai': [
    {
      id: 'ln_1',
      sender: 'them',
      author: 'Somchai',
      text: 'Sawasdee khrap! ¿Nos vemos hoy en Siam Square?',
      time: '09:15',
    },
  ],
  'line:ploy': [
    {
      id: 'ln_2',
      sender: 'them',
      author: 'Ploy',
      text: 'Mándame tu selfie desde la galería si pasas por Chula',
      time: '09:20',
    },
  ],
  'whatsapp:familia': [
    {
      id: 'wa_1',
      sender: 'them',
      author: 'Mamá',
      text: 'Recuerda comer bien y avisarnos cuando llegues a casa.',
      time: '08:40',
    },
  ],
  'whatsapp:amigos': [
    {
      id: 'wa_2',
      sender: 'them',
      author: 'Grupo Bangkok',
      text: '¡Hoy hay clima perfecto para visitar Lumpini Park!',
      time: '09:02',
    },
  ],
  'discord:general-bangkok': [
    {
      id: 'dc_1',
      sender: 'them',
      author: 'Nok_BKK',
      text: 'Bienvenidos al canal oficial de Bangkok. Compartan sus fotos.',
      time: '09:00',
    },
  ],
  'discord:chiang-mai': [
    {
      id: 'dc_2',
      sender: 'them',
      author: 'Kanya_CM',
      text: 'En el norte la brisa está deliciosa hoy en Chiang Mai.',
      time: '09:08',
    },
  ],
  'discord:juegos-th': [
    {
      id: 'dc_3',
      sender: 'them',
      author: 'Tae_GG',
      text: '¿Quién va a la Feria de Juegos esta noche?',
      time: '09:18',
    },
  ],
};

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const AppStorePanel: React.FC<{
  installedApps: InstallableAppId[];
  onInstall: (id: InstallableAppId) => void;
  onUninstall: (id: InstallableAppId) => void;
  onOpenApp: (id: InstallableAppId) => void;
}> = ({ installedApps, onInstall, onUninstall, onOpenApp }) => {
  const [installing, setInstalling] = useState<Record<string, number>>({});

  const startInstall = (id: InstallableAppId) => {
    if (installing[id] !== undefined) return;
    setInstalling((prev) => ({ ...prev, [id]: 12 }));
    const t1 = window.setTimeout(() => {
      setInstalling((prev) => ({ ...prev, [id]: 58 }));
    }, 260);
    const t2 = window.setTimeout(() => {
      setInstalling((prev) => ({ ...prev, [id]: 100 }));
    }, 560);
    const t3 = window.setTimeout(() => {
      setInstalling((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      onInstall(id);
    }, 760);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  };

  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-700 p-3 text-white shadow">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-sky-100">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Tienda Oficial Tailandia</span>
        </div>
        <div className="mt-1 text-sm font-bold leading-tight">Descarga apps reales para tu vida 3D</div>
        <p className="mt-0.5 text-[10px] text-sky-100">
          Comparte tus selfies entre LINE, WhatsApp y Discord.
        </p>
      </div>

      <div className="space-y-2">
        {APP_STORE_CATALOG.map((item) => {
          const isInstalled = installedApps.includes(item.id);
          const prog = installing[item.id];
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200/70"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-sm ${item.bg}`}
                >
                  {item.id === 'line'
                    ? 'LN'
                    : item.id === 'whatsapp'
                      ? 'WA'
                      : item.id === 'discord'
                        ? 'DC'
                        : item.id === 'grab'
                          ? 'GR'
                          : item.id === 'cctv'
                            ? 'CV'
                            : 'TH'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-slate-900">{item.name}</span>
                    {item.badge && (
                      <span className="rounded bg-amber-100 px-1 py-0.5 text-[8.5px] font-bold text-amber-800">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[9.5px] text-slate-500">{item.subtitle}</div>
                  <div className="text-[9px] text-slate-400">
                    {item.category} · {item.sizeMb}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                {prog !== undefined ? (
                  <div className="w-16">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-sky-600 transition-all duration-200"
                        style={{ width: `${prog}%` }}
                      />
                    </div>
                    <div className="mt-0.5 text-center text-[8.5px] font-semibold text-sky-700">
                      {prog}%
                    </div>
                  </div>
                ) : isInstalled ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenApp(item.id)}
                      className="rounded-full bg-sky-600 px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() => onUninstall(item.id)}
                      aria-label={`Desinstalar ${item.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-600 hover:bg-rose-100 hover:text-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startInstall(item.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3 w-3" />
                    <span>Bajar</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SocialChatPanel: React.FC<{
  platform: 'line' | 'whatsapp' | 'discord';
  threads: Record<SocialChannelKey, SocialAppMessage[]>;
  typingChannels?: Record<string, boolean>;
  onSendMessage: (channel: SocialChannelKey, text: string) => void;
  onOpenCameraGallery: () => void;
  latestPhoto?: { dataUrl?: string; caption: string };
  onShareLatestPhoto?: (channel: SocialChannelKey) => void;
}> = ({
  platform,
  threads,
  typingChannels,
  onSendMessage,
  onOpenCameraGallery,
  latestPhoto,
  onShareLatestPhoto,
}) => {
  const channels: Array<{ key: SocialChannelKey; label: string }> =
    platform === 'line'
      ? [
          { key: 'line:somchai', label: 'Somchai' },
          { key: 'line:ploy', label: 'Ploy' },
        ]
      : platform === 'whatsapp'
        ? [
            { key: 'whatsapp:familia', label: 'Familia' },
            { key: 'whatsapp:amigos', label: 'Amigos' },
          ]
        : [
            { key: 'discord:general-bangkok', label: 'general-bangkok' },
            { key: 'discord:chiang-mai', label: 'chiang-mai' },
            { key: 'discord:juegos-th', label: 'juegos-th' },
          ];

  const [selected, setSelected] = useState<SocialChannelKey>(channels[0].key);
  const [text, setText] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; caption: string } | null>(null);

  useEffect(() => {
    setSelected(channels[0].key);
    setPreviewPhoto(null);
  }, [platform]);

  const activeKey = channels.some((c) => c.key === selected) ? selected : channels[0].key;
  const activeChannel = channels.find((c) => c.key === activeKey) ?? channels[0];
  const messages = threads[activeKey] ?? [];
  const isTyping = Boolean(typingChannels?.[activeKey]);
  const isDiscord = platform === 'discord';
  const externalAppUrl = platform === 'whatsapp'
    ? `https://wa.me/?text=${encodeURIComponent(`¡Únete a Sawasdee Life conmigo! ${window.location.href}`)}`
    : platform === 'line'
      ? 'https://line.me/'
      : 'https://discord.com/app';
  const externalAppLabel = platform === 'whatsapp' ? 'Abrir WhatsApp real' : platform === 'line' ? 'Abrir LINE' : 'Abrir Discord';
  const brandColor =
    platform === 'line' ? '#06C755' : platform === 'whatsapp' ? '#25D366' : '#5865F2';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onSendMessage(activeKey, clean);
    setText('');
  };

  return (
    <div
      className={`flex h-full flex-col gap-2 ${
        isDiscord ? '-m-3 rounded-b-[38px] bg-[#1E1F22] p-3 text-slate-100' : ''
      }`}
    >
      {/* Channel/chat selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {channels.map((ch) => {
          const active = ch.key === activeKey;
          return (
            <button
              key={ch.key}
              type="button"
              onClick={() => setSelected(ch.key)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                active
                  ? 'text-white shadow-sm'
                  : isDiscord
                    ? 'bg-[#2B2D31] text-slate-300'
                    : 'bg-slate-100 text-slate-700'
              }`}
              style={active ? { backgroundColor: brandColor } : undefined}
            >
              {isDiscord ? <Hash className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
              <span>{ch.label}</span>
            </button>
          );
        })}
      </div>

      {/* Realistic active contact / channel bar */}
      <div
        className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[10px] ${
          isDiscord ? 'bg-[#2B2D31] text-slate-200' : 'bg-slate-50 text-slate-700 ring-1 ring-slate-200/70'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
          <span className="truncate font-bold">
            {isDiscord ? `#${activeChannel.label}` : activeChannel.label}
          </span>
        </div>
        <span className={isTyping ? 'font-semibold text-emerald-500' : 'opacity-70'}>
          {isTyping ? 'Escribiendo…' : 'En línea'}
        </span>
      </div>

      {/* Message stream */}
      <div
        className={`flex-1 space-y-2 overflow-y-auto rounded-2xl p-2.5 ${
          isDiscord
            ? 'bg-[#313338]'
            : platform === 'whatsapp'
              ? 'bg-[#ECE5DD]'
              : 'bg-[#7494C0]/25'
        }`}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[86%] rounded-2xl px-3 py-2 text-[11px] leading-snug ${
              isDiscord
                ? m.sender === 'me'
                  ? 'ml-auto bg-[#5865F2] text-white'
                  : 'bg-[#2B2D31] text-slate-100'
                : m.sender === 'me'
                  ? 'ml-auto text-white'
                  : 'bg-white text-slate-800 shadow-sm'
            }`}
            style={!isDiscord && m.sender === 'me' ? { backgroundColor: brandColor } : undefined}
          >
            {m.sender === 'them' && (
              <div
                className={`mb-0.5 text-[9.5px] font-bold ${
                  isDiscord ? 'text-indigo-300' : 'text-slate-500'
                }`}
              >
                {m.author}
              </div>
            )}
            {m.photoDataUrl && (
              <button
                type="button"
                onClick={() =>
                  setPreviewPhoto({
                    url: m.photoDataUrl!,
                    caption: m.photoCaption ?? 'Foto compartida',
                  })
                }
                className="mb-1.5 block w-full overflow-hidden rounded-xl"
              >
                <img
                  src={m.photoDataUrl}
                  alt={m.photoCaption ?? 'Foto compartida'}
                  className="max-h-36 w-full rounded-xl object-cover hover:opacity-95"
                />
              </button>
            )}
            <div>{m.text}</div>
            <div
              className={`mt-0.5 text-[8.5px] ${
                m.sender === 'me' || isDiscord ? 'text-white/70' : 'text-slate-400'
              }`}
            >
              {m.time} {m.sender === 'me' ? '✓✓' : ''}
            </div>
          </div>
        ))}
        {isTyping && (
          <div
            className={`inline-flex items-center gap-1 rounded-2xl px-3 py-2 text-[10px] ${
              isDiscord ? 'bg-[#2B2D31] text-slate-300' : 'bg-white text-slate-500 shadow-sm'
            }`}
          >
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:120ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:240ms]" />
          </div>
        )}
      </div>

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-md overflow-hidden rounded-2xl bg-slate-950 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              aria-label="Cerrar foto"
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={previewPhoto.url} alt={previewPhoto.caption} className="max-h-[70vh] w-full rounded-xl object-contain" />
            <p className="mt-2 px-1 text-center text-xs font-medium text-white">{previewPhoto.caption}</p>
          </div>
        </div>
      )}

      {/* Launch the real external app; in-game demo threads remain separate from external accounts. */}
      <div className="flex items-center justify-between gap-2">
        {platform === 'whatsapp' && <span className="min-w-0 text-[9px] leading-snug text-slate-500">Los chats de esta pantalla son del juego. Usa WhatsApp para compartir la invitación fuera del juego.</span>}
        <a href={externalAppUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full px-2.5 py-1.5 text-[9.5px] font-bold text-white" style={{ backgroundColor: brandColor }}>{externalAppLabel}</a>
      </div>

      {/* Share latest photo quick button */}
      <div className="flex items-center gap-1.5">
        {latestPhoto?.dataUrl && onShareLatestPhoto && (
          <button
            type="button"
            onClick={() => onShareLatestPhoto(activeKey)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px] font-bold ${
              isDiscord ? 'bg-[#2B2D31] text-indigo-300' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Camera className="h-3 w-3" />
            <span>Enviar última foto</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenCameraGallery}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px] font-bold ${
            isDiscord ? 'bg-[#2B2D31] text-slate-200' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <span>Galería</span>
        </button>
      </div>

      <form onSubmit={submit} className="flex items-center gap-1.5">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            isDiscord
              ? `Escribir en #${channels.find((c) => c.key === activeKey)?.label ?? 'canal'}`
              : 'Escribe un mensaje…'
          }
          className={`flex-1 rounded-full px-3 py-2 text-[11px] outline-none ${
            isDiscord
              ? 'bg-[#383A40] text-white placeholder:text-slate-400'
              : 'bg-slate-100 text-slate-900 placeholder:text-slate-400'
          }`}
        />
        <button
          type="submit"
          aria-label="Enviar"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: brandColor }}
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};

export const GrabRidePanel: React.FC<{
  cityLabel: string;
  onJumpToBuilding: (id: CityBuildingId) => void;
  onEnterHome: (kind: 'house' | 'condo', title: string) => void;
  onEnterPark: () => void;
  onOpenHospital: () => void;
  onClosePhone: () => void;
}> = ({ cityLabel, onJumpToBuilding, onEnterHome, onEnterPark, onOpenHospital, onClosePhone }) => {
  const rides: Array<{ label: string; sub: string; eta: string; run: () => void }> = [
    {
      label: 'Mi Casa Tropical 3D',
      sub: 'Residencia principal',
      eta: '2 min',
      run: () => onEnterHome('house', 'Casa Tropical Moderna'),
    },
    {
      label: 'Apartamento Chao Phraya',
      sub: 'Condo moderno',
      eta: '4 min',
      run: () => onEnterHome('condo', 'Apartamento · Residencial Chao Phraya'),
    },
    {
      label: 'Paseo Lumpini Park',
      sub: 'Parque y lago central',
      eta: '3 min',
      run: onEnterPark,
    },
    {
      label: 'Universidad Chulalongkorn',
      sub: 'Aulas y biblioteca',
      eta: '5 min',
      run: () => onJumpToBuilding('university'),
    },
    {
      label: 'Policía Real 191',
      sub: 'Comisaría central',
      eta: '3 min',
      run: () => onJumpToBuilding('police'),
    },
    {
      label: 'Hospital Ramathibodi',
      sub: 'Salud y urgencias',
      eta: '4 min',
      run: onOpenHospital,
    },
    {
      label: 'Mercado Yaowarat',
      sub: 'Comida callejera',
      eta: '6 min',
      run: () => onJumpToBuilding('market'),
    },
    {
      label: 'Templo Wat Arun',
      sub: 'Ribera del río',
      eta: '7 min',
      run: () => onJumpToBuilding('temple'),
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl bg-[#00B14F] p-3 text-white shadow">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
          <Car className="h-3.5 w-3.5" />
          <span>GrabExpress · {cityLabel}</span>
        </div>
        <div className="mt-1 text-sm font-bold">¿A dónde te llevamos hoy?</div>
        <p className="text-[10px] text-emerald-100">Viaje instantáneo dentro del mundo 3D</p>
      </div>

      <div className="space-y-1.5">
        {rides.map((r) => (
          <button
            key={r.label}
            type="button"
            onClick={() => {
              r.run();
              onClosePhone();
            }}
            className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-left ring-1 ring-slate-200/70 hover:bg-emerald-50"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Home className="h-4 w-4 shrink-0 text-[#00B14F]" />
              <div className="min-w-0">
                <div className="truncate text-[11px] font-bold text-slate-900">{r.label}</div>
                <div className="truncate text-[9.5px] text-slate-500">{r.sub}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#00B14F]">
              <span>{r.eta}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

interface CctvFeedDef {
  id: string;
  name: string;
  zone: string;
  skyTop: string;
  skyBottom: string;
  accent: string;
}

const CCTV_FEEDS: CctvFeedDef[] = [
  {
    id: 'cam_01',
    name: 'CAM-01 · Siam Square',
    zone: 'Avenida principal',
    skyTop: '#0F172A',
    skyBottom: '#1E3A5F',
    accent: '#38BDF8',
  },
  {
    id: 'cam_02',
    name: 'CAM-02 · Universidad Chula',
    zone: 'Plaza central',
    skyTop: '#1E1B4B',
    skyBottom: '#4C1D4B',
    accent: '#F472B6',
  },
  {
    id: 'cam_03',
    name: 'CAM-03 · Policía Real 191',
    zone: 'Acceso patrullas',
    skyTop: '#111827',
    skyBottom: '#3F1D2B',
    accent: '#FB7185',
  },
  {
    id: 'cam_04',
    name: 'CAM-04 · Paseo Lumpini',
    zone: 'Lago y sendero',
    skyTop: '#052E16',
    skyBottom: '#134E4A',
    accent: '#34D399',
  },
];

export const CctvPanel: React.FC<{
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  onCaptureToGallery: (dataUrl: string, label: string) => void;
}> = ({ liveWeather, thaiClock, onCaptureToGallery }) => {
  const [selected, setSelected] = useState(CCTV_FEEDS[0].id);
  const [zoomed, setZoomed] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % 60), 1000);
    return () => window.clearInterval(id);
  }, []);

  const feed = CCTV_FEEDS.find((c) => c.id === selected) ?? CCTV_FEEDS[0];
  const timeText = thaiClock?.formattedTime ?? nowTimeStr();
  const weatherText = liveWeather ? `${Math.round(liveWeather.temperatureC)}°C · ${liveWeather.conditionEs}` : 'Clima TH';

  const captureSnapshot = () => {
    // Prefer real 3D canvas if available so CCTV snapshots look crisp & authentic
    let dataUrl = '';
    try {
      const liveCanvas = document.querySelector<HTMLCanvasElement>('canvas[data-active3d="true"]');
      const out = document.createElement('canvas');
      out.width = 480;
      out.height = 300;
      const ctx = out.getContext('2d');
      if (ctx) {
        if (liveCanvas) {
          ctx.filter = 'grayscale(0.35) contrast(1.12) brightness(0.92)';
          ctx.drawImage(liveCanvas, 0, 0, out.width, out.height);
          ctx.filter = 'none';
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, out.height);
          g.addColorStop(0, feed.skyTop);
          g.addColorStop(1, feed.skyBottom);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, out.width, out.height);
        }
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fillRect(0, 0, out.width, 32);
        ctx.fillRect(0, out.height - 28, out.width, 28);
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(18, 16, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`REC · ${feed.name}`, 30, 21);
        ctx.font = '12px monospace';
        ctx.fillText(`${timeText} ICT · ${weatherText}`, 14, out.height - 10);
        dataUrl = out.toDataURL('image/jpeg', 0.65);
      }
    } catch {
      dataUrl = '';
    }
    if (dataUrl) {
      onCaptureToGallery(dataUrl, `CCTV ${feed.name}`);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    }
  };

  return (
    <div className="-m-3 flex min-h-full flex-col gap-2.5 bg-slate-950 p-3 text-slate-100">
      <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400">
        <span className="inline-flex items-center gap-1">
          <Shield className="h-3.5 w-3.5" />
          RED CCTV BANGKOK
        </span>
        <span>{timeText} ICT</span>
      </div>

      {/* Main camera monitor */}
      <div
        className="relative h-36 w-full overflow-hidden rounded-xl ring-1 ring-slate-700"
        style={{
          background: `linear-gradient(180deg, ${feed.skyTop} 0%, ${feed.skyBottom} 100%)`,
        }}
      >
        <div
          className={`absolute inset-0 flex flex-col justify-between p-2 transition-transform duration-300 ${
            zoomed ? 'scale-125' : 'scale-100'
          }`}
        >
          {/* Minimal architectural skyline silhouette */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-around px-3 opacity-35">
            <div className="h-10 w-6 rounded-t bg-black" />
            <div className="h-16 w-8 rounded-t bg-black" />
            <div className="h-12 w-7 rounded-t bg-black" />
            <div className="h-18 w-9 rounded-t bg-black" />
            <div className="h-9 w-6 rounded-t bg-black" />
          </div>
          {/* Subtle CCTV scanline overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 3px)',
            }}
          />

          <div className="relative flex items-center justify-between font-mono text-[9.5px]">
            <span className="inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-white">
              <span
                className="h-1.5 w-1.5 rounded-full bg-red-500"
                style={{ opacity: tick % 2 === 0 ? 1 : 0.35 }}
              />
              REC
            </span>
            <span className="rounded bg-black/55 px-1.5 py-0.5" style={{ color: feed.accent }}>
              {feed.name}
            </span>
          </div>

          <div className="relative flex items-center justify-between font-mono text-[9px] text-slate-200">
            <span className="rounded bg-black/55 px-1.5 py-0.5">{feed.zone}</span>
            <span className="rounded bg-black/55 px-1.5 py-0.5">{weatherText}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setZoomed((z) => !z)}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-800 py-2 text-[10px] font-bold text-slate-100 hover:bg-slate-700"
        >
          {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
          <span>{zoomed ? 'Alejar' : 'Zoom'}</span>
        </button>
        <button
          type="button"
          onClick={captureSnapshot}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-[10px] font-bold text-white hover:bg-emerald-500"
        >
          {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
          <span>{savedNotice ? 'Guardada' : 'Capturar'}</span>
        </button>
      </div>

      {/* 4 camera switcher */}
      <div className="grid grid-cols-2 gap-1.5">
        {CCTV_FEEDS.map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => setSelected(cam.id)}
            className={`flex items-center gap-1.5 rounded-xl px-2 py-2 text-left text-[9.5px] font-semibold ring-1 transition ${
              cam.id === feed.id
                ? 'bg-slate-800 text-white ring-emerald-400'
                : 'bg-slate-900 text-slate-400 ring-slate-800 hover:text-slate-200'
            }`}
          >
            <Video className="h-3 w-3 shrink-0" style={{ color: cam.accent }} />
            <span className="truncate">{cam.name.split(' · ')[1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const ThaiNewsPanel: React.FC<{
  cityId: ThailandCityId;
}> = ({ cityId }) => {
  const [feed, setFeed] = useState<CityLiveFeed>(() => getFallbackCityFeed(cityId));
  const [reading, setReading] = useState<InAppNewsArticle | null>(null);
  const [tab, setTab] = useState<'news' | 'city'>('news');
  const [loading, setLoading] = useState(false);
  const cityMeta = THAILAND_CITIES.find((c) => c.id === cityId) ?? THAILAND_CITIES[0];

  const loadFeed = (force = false) => {
    setLoading(true);
    fetchInAppCityNews(cityId, force)
      .then((res) => setFeed(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let alive = true;
    setFeed(getFallbackCityFeed(cityId));
    setLoading(true);
    fetchInAppCityNews(cityId)
      .then((res) => {
        if (alive) setFeed(res);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [cityId]);

  if (reading) {
    return (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => setReading(null)}
          className="text-[10.5px] font-bold text-rose-600"
        >
          ← Volver a titulares
        </button>
        <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <div className="text-[9px] font-bold uppercase tracking-wide text-rose-600">
            {reading.category} · {reading.source}
          </div>
          <h4 className="mt-1 text-xs font-bold leading-snug text-slate-900">{reading.title}</h4>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-700">{reading.summary}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-2.5 py-2 text-[9.5px] text-emerald-800">
          Leído dentro del juego · No saliste de Tailandia 3D.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-rose-600 p-3 text-white shadow">
        <div>
          <div className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase text-rose-100">
            <Newspaper className="h-3.5 w-3.5" />
            <span>Noticias en Vivo · TH</span>
          </div>
          <div className="text-xs font-bold">{cityMeta.nameEs}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold">
            {feed.isLive ? 'En vivo' : 'Local'}
          </span>
          <button
            type="button"
            onClick={() => loadFeed(true)}
            disabled={loading}
            aria-label="Actualizar noticias"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setTab('news')}
          className={`flex-1 rounded-xl py-1.5 text-[10px] font-bold ${
            tab === 'news' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Titulares ({feed.articles.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('city')}
          className={`flex-1 rounded-xl py-1.5 text-[10px] font-bold ${
            tab === 'city' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Sobre {cityMeta.nameEs}
        </button>
      </div>

      {tab === 'news' ? (
        <div className="space-y-1.5">
          {feed.articles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setReading(art)}
              className="w-full rounded-xl bg-slate-50 p-2.5 text-left ring-1 ring-slate-200/70 hover:bg-rose-50"
            >
              <div className="flex items-center justify-between gap-2 text-[8.5px] font-bold text-rose-600">
                <span className="truncate">{art.source}</span>
                <span className="shrink-0 text-slate-400">{art.publishedLabel}</span>
              </div>
              <div className="mt-0.5 text-[11px] font-bold leading-snug text-slate-900">
                {art.title}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[9.5px] text-slate-500">{art.summary}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <div className="text-xs font-bold text-slate-900">{feed.wikiTitle}</div>
          <p className="text-[11px] leading-relaxed text-slate-700">{feed.wikiSummary}</p>
          <div className="text-[9px] text-slate-400">Fuente: Wikipedia ES (en juego)</div>
        </div>
      )}
    </div>
  );
};
