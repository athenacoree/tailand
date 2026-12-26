import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  ChevronLeft,
  Car,
  Check,
  Compass,
  CreditCard,
  FileText,
  Hash,
  MessageCircle,
  Moon,
  Music,
  Newspaper,
  Pause,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  Signal,
  Smartphone,
  Sparkles,
  Store,
  Sun,
  Sunset,
  Trash2,
  UserRound,
  Users,
  Video,
  Wifi,
  X,
} from 'lucide-react';
import phoneWallpaper from '../assets/images/phone_wallpaper_1798172556680.jpg';
import { EXPRESSION_CATALOG, HAND_POSE_CATALOG } from '../data/avatarCatalog';
import { ThailandCityId } from '../data/thailandCities';
import { formatBaht } from '../hooks/useGameStore';
import { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import { emitCameraModeEvent } from '../three/smartCamera';
import { AvatarExpressionId, CityBuildingId, GameState, HandPoseId } from '../types/game';
import { LightingMood } from './MiradorView';
import {
  APP_STORE_CATALOG,
  AppStorePanel,
  CctvPanel,
  DEFAULT_SOCIAL_THREADS,
  GrabRidePanel,
  InstallableAppId,
  SocialAppMessage,
  SocialChannelKey,
  SocialChatPanel,
  ThaiNewsPanel,
} from './PhoneAppExtras';
import { extractYouTubeId, YOUTUBE_PLAYLIST } from './YouTubeModal';
import type { WorldDirectMessage, WorldPlayer } from '../services/supabaseRealtime';

type PhoneAppId =
  | 'home'
  | 'phone'
  | 'messages'
  | 'contacts'
  | 'camera'
  | 'wallet'
  | 'map'
  | 'music'
  | 'youtube'
  | 'notes'
  | 'appstore'
  | 'line'
  | 'whatsapp'
  | 'discord'
  | 'grab'
  | 'cctv'
  | 'news_th'
  | 'players';

type CameraFilterId = 'normal' | 'warm' | 'neon' | 'vintage';

const CAMERA_FILTERS: Array<{ id: CameraFilterId; label: string; css: string }> = [
  { id: 'normal', label: 'Natural', css: 'none' },
  { id: 'warm', label: 'Siam', css: 'sepia(0.24) saturate(1.22) brightness(1.04)' },
  { id: 'neon', label: 'Neón', css: 'contrast(1.18) saturate(1.38) hue-rotate(-10deg)' },
  { id: 'vintage', label: 'Retro', css: 'sepia(0.45) contrast(0.95) brightness(0.98)' },
];

interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
}

interface PhonePhoto {
  id: string;
  caption: string;
  scene: string;
  mood: string;
  day: number;
  time: string;
  dataUrl?: string;
}

interface CallEntry {
  id: string;
  name: string;
  number: string;
  time: string;
  emergency?: boolean;
}

interface SmartPhone18Props {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  state: GameState;
  activeScene: 'city' | 'regional' | 'park' | 'fairground' | 'home' | 'store' | 'restaurant' | 'university';
  cityId?: ThailandCityId;
  cityLabel?: string;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  lightingMood: LightingMood;
  onChangeMood: (mood: LightingMood) => void;
  onDispatchPolice: (unit: 'royal' | 'tourist', reason: string) => void;
  onDismissPolice: () => void;
  onJumpToBuilding: (id: CityBuildingId) => void;
  onOpenBank: () => void;
  onOpenHospital: () => void;
  onEnterPark: () => void;
  onEnterHome: (kind: 'house' | 'condo', title: string) => void;
  multiplayerPlayers?: WorldPlayer[];
  onCallOnlinePlayer?: (player: WorldPlayer) => Promise<void>;
  directMessages?: WorldDirectMessage[];
  currentUserId?: string;
  onSendPrivateMessage?: (recipientId: string, body: string) => Promise<WorldDirectMessage>;
}

const PHONE_STORE_KEY = 'sw_iphone18_data_v1';
const PHONE_APPS_KEY = 'sw_iphone18_installed_apps_v1';
const PHONE_SOCIAL_KEY = 'sw_iphone18_social_v1';

interface DirectoryEntry {
  id: string;
  name: string;
  number: string;
  role: string;
  accent: string;
  emergency?: boolean;
  replies: string[];
}

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function playSoftTone(freq = 640, dur = 0.08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    window.setTimeout(() => ctx.close().catch(() => {}), dur * 1000 + 80);
  } catch {
    // Silent fallback when audio is blocked
  }
}

function loadPhoneStorage(): {
  chats: Record<string, ChatMessage[]>;
  photos: PhonePhoto[];
  calls: CallEntry[];
} {
  try {
    const raw = localStorage.getItem(PHONE_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        chats: parsed.chats ?? {},
        photos: Array.isArray(parsed.photos) ? parsed.photos : [],
        calls: Array.isArray(parsed.calls) ? parsed.calls : [],
      };
    }
  } catch {
    // default
  }
  return {
    chats: {
      police_191: [
        {
          id: 'p_init',
          sender: 'them',
          text: 'Central Policía Real 191 en línea. Escríbenos o llama si necesitas una patrulla.',
          time: '09:00',
        },
      ],
      c_friend: [
        {
          id: 'f_init',
          sender: 'them',
          text: '¡Sawasdee! ¿Vamos hoy al Paseo Lumpini o a cenar pad thai?',
          time: '09:12',
        },
      ],
    },
    photos: [],
    calls: [],
  };
}

export const SmartPhone18: React.FC<SmartPhone18Props> = ({
  isOpen,
  onToggleOpen,
  state,
  activeScene,
  cityId = 'bangkok',
  cityLabel = 'Bangkok',
  liveWeather,
  thaiClock,
  lightingMood,
  onChangeMood,
  onDispatchPolice,
  onDismissPolice,
  onJumpToBuilding,
  onOpenBank,
  onOpenHospital,
  onEnterPark,
  onEnterHome,
  multiplayerPlayers = [],
  onCallOnlinePlayer,
  directMessages = [],
  currentUserId,
  onSendPrivateMessage,
}) => {
  const [app, setApp] = useState<PhoneAppId>('home');
  const [dial, setDial] = useState('');
  const [activeCall, setActiveCall] = useState<{
    entry: DirectoryEntry;
    seconds: number;
    status: string;
  } | null>(null);
  const [activeChatId, setActiveChatId] = useState<string>('police_191');
  const [draft, setDraft] = useState('');
  const [selectedOnlinePlayerId, setSelectedOnlinePlayerId] = useState('');
  const [onlineMessageDraft, setOnlineMessageDraft] = useState('');
  const [onlineMessageError, setOnlineMessageError] = useState('');
  const [musicOn, setMusicOn] = useState(false);
  const [policeAlertBanner, setPoliceAlertBanner] = useState<string | null>(null);
  const [policePresent, setPolicePresent] = useState(false);
  const [cameraAiming, setCameraAiming] = useState(false);
  const [cameraMode, setCameraMode] = useState<'rear' | 'selfie'>('rear');
  const [cameraFilter, setCameraFilter] = useState<CameraFilterId>('normal');
  const [selfieExpression, setSelfieExpression] = useState<AvatarExpressionId>('wink_left');
  const [selfieHandPose, setSelfieHandPose] = useState<HandPoseId>('peace');
  const [sharingPhotoId, setSharingPhotoId] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [installedApps, setInstalledApps] = useState<InstallableAppId[]>(() => {
    try {
      const raw = localStorage.getItem(PHONE_APPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // default
    }
    return ['line', 'news_th'];
  });
  const [socialThreads, setSocialThreads] = useState<Record<SocialChannelKey, SocialAppMessage[]>>(() => {
    try {
      const raw = localStorage.getItem(PHONE_SOCIAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_SOCIAL_THREADS, ...parsed };
        }
      }
    } catch {
      // default
    }
    return DEFAULT_SOCIAL_THREADS;
  });
  const [ytVideoId, setYtVideoId] = useState(() => {
    try {
      const saved = localStorage.getItem('sawasdee_last_tv_video_v2');
      if (saved && /^[A-Za-z0-9_-]{11}$/.test(saved)) return saved;
    } catch {
      // ignore
    }
    return YOUTUBE_PLAYLIST[0].videoId;
  });
  const [typingChannels, setTypingChannels] = useState<Record<string, boolean>>({});
  const [ytInput, setYtInput] = useState('');
  const [clock, setClock] = useState(nowTimeStr());
  const radioRef = useRef<{ ctx: AudioContext; timer: number } | null>(null);

  const initialStore = useMemo(() => loadPhoneStorage(), []);
  const [chats, setChats] = useState<Record<string, ChatMessage[]>>(initialStore.chats);
  const [photos, setPhotos] = useState<PhonePhoto[]>(initialStore.photos);
  const [calls, setCalls] = useState<CallEntry[]>(initialStore.calls);

  useEffect(() => {
    try {
      localStorage.setItem(PHONE_APPS_KEY, JSON.stringify(installedApps));
    } catch {
      // ignore
    }
  }, [installedApps]);

  useEffect(() => {
    try {
      localStorage.setItem(PHONE_SOCIAL_KEY, JSON.stringify(socialThreads));
    } catch {
      // ignore quota errors
    }
  }, [socialThreads]);

  useEffect(() => {
    const onTvSync = (e: Event) => {
      const nextId = (e as CustomEvent<string>).detail;
      if (typeof nextId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(nextId)) {
        setYtVideoId(nextId);
      }
    };
    window.addEventListener('sawasdee:tv-sync', onTvSync);
    return () => window.removeEventListener('sawasdee:tv-sync', onTvSync);
  }, []);

  useEffect(() => {
    emitCameraModeEvent({
      active: isOpen && cameraAiming,
      mode: cameraMode,
      expression: selfieExpression,
      handPose: selfieHandPose,
    });
    return () => {
      emitCameraModeEvent({ active: false, mode: 'rear' });
    };
  }, [isOpen, cameraAiming, cameraMode, selfieExpression, selfieHandPose]);

  const selectSyncedVideo = (id: string) => {
    setYtVideoId(id);
    try {
      localStorage.setItem('sawasdee_last_tv_video_v2', id);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('sawasdee:tv-sync', { detail: id }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(PHONE_STORE_KEY, JSON.stringify({ chats, photos, calls }));
    } catch {
      // ignore quota errors
    }
  }, [chats, photos, calls]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(nowTimeStr()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!activeCall) return;
    const id = window.setInterval(() => {
      setActiveCall((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeCall]);

  // Ambient offline synth radio loop (soft warm tropical lo-fi chords)
  useEffect(() => {
    if (!musicOn) {
      if (radioRef.current) {
        window.clearInterval(radioRef.current.timer);
        radioRef.current.ctx.close().catch(() => {});
        radioRef.current = null;
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const chords = [
        [261.6, 329.6, 392.0, 493.8],
        [220.0, 261.6, 329.6, 392.0],
        [174.6, 220.0, 261.6, 329.6],
        [196.0, 246.9, 293.6, 349.2],
      ];
      let step = 0;
      const playChord = () => {
        const notes = chords[step % chords.length];
        step++;
        notes.forEach((n) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = n;
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.015, ctx.currentTime + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 2.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 2.2);
        });
      };
      playChord();
      const timer = window.setInterval(playChord, 2300);
      radioRef.current = { ctx, timer };
    } catch {
      setMusicOn(false);
    }
    return () => {
      if (radioRef.current) {
        window.clearInterval(radioRef.current.timer);
        radioRef.current.ctx.close().catch(() => {});
        radioRef.current = null;
      }
    };
  }, [musicOn]);

  const directory = useMemo<DirectoryEntry[]>(() => {
    const base: DirectoryEntry[] = [
      {
        id: 'police_191',
        name: 'Policía Real',
        number: '191',
        role: 'Emergencias · Patrulla',
        accent: '#6E1D2A',
        emergency: true,
        replies: [
          'Recibido. Enviamos un oficial uniformado a tu ubicación ahora mismo.',
          'Unidad 191 en camino. Mantente visible en la avenida o plaza.',
          'Central confirmada: patrulla desplegada con baliza activa.',
        ],
      },
      {
        id: 'police_1155',
        name: 'Policía Turística',
        number: '1155',
        role: 'Asistencia 24/7',
        accent: '#1E293B',
        emergency: true,
        replies: [
          'Policía Turística 1155 en camino para asistirte en el mapa.',
          'Un oficial bilingüe ya se dirige hacia ti. ¿Todo bien?',
        ],
      },
      {
        id: 'hospital_1669',
        name: 'Hospital / Urgencias',
        number: '1669',
        role: 'Ambulancia y salud',
        accent: '#0284C7',
        emergency: true,
        replies: [
          'Equipo médico registrado. Puedes abrir el Hospital desde tu ciudad.',
          'Recomendamos descansar y revisar tu seguro médico hoy.',
        ],
      },
    ];
    state.contacts.forEach((c, idx) => {
      base.push({
        id: c.id,
        name: c.name,
        number: `08${idx + 1}-555-01${idx + 2}${idx}`,
        role: c.role === 'familia' ? 'Familia' : c.role === 'pareja' ? 'Pareja' : c.role === 'mentor' ? 'Mentor' : 'Amistad',
        accent: c.role === 'pareja' ? '#EC4899' : c.role === 'familia' ? '#D97706' : '#0B6E69',
        replies:
          c.role === 'familia'
            ? ['¡Qué alegría saber de ti! Cuídate mucho en la ciudad.', 'Te mandamos cariño y buena suerte esta semana.']
            : c.role === 'pareja'
              ? ['¡Me encantó tu mensaje! ¿Nos vemos en la Feria de Juegos?', 'Qué bonito día para caminar juntos junto al río.']
              : ['¡Perfecto! Te espero en el café o el Paseo Lumpini.', '¡Qué buen plan! Me encanta ese lugar.'],
      });
    });
    return base;
  }, [state.contacts]);

  const startCall = (target: DirectoryEntry) => {
    playSoftTone(587, 0.12);
    setCalls((prev) => [
      { id: `c_${Date.now()}`, name: target.name, number: target.number, time: nowTimeStr(), emergency: target.emergency },
      ...prev.slice(0, 14),
    ]);
    let status = 'Conectando…';
    if (target.id === 'police_191') {
      status = 'Patrulla 191 en camino';
      onDispatchPolice('royal', 'Llamada al 191');
      setPolicePresent(true);
      setPoliceAlertBanner('Oficial de Policía Real en camino a tu ubicación');
      window.setTimeout(() => setPoliceAlertBanner(null), 9000);
    } else if (target.id === 'police_1155') {
      status = 'Policía Turística en camino';
      onDispatchPolice('tourist', 'Llamada al 1155');
      setPolicePresent(true);
      setPoliceAlertBanner('Oficial de Policía Turística despachado hacia ti');
      window.setTimeout(() => setPoliceAlertBanner(null), 9000);
    } else {
      status = 'En llamada HD';
    }
    setActiveCall({ entry: target, seconds: 0, status });
  };

  const submitOnlinePrivateMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedOnlinePlayerId || !onlineMessageDraft.trim() || !onSendPrivateMessage) return;
    try {
      setOnlineMessageError('');
      await onSendPrivateMessage(selectedOnlinePlayerId, onlineMessageDraft);
      setOnlineMessageDraft('');
    } catch (cause) {
      setOnlineMessageError(cause instanceof Error ? cause.message : 'No se pudo enviar el mensaje.');
    }
  };

  const handleDismissPolice = () => {
    onDismissPolice();
    setPolicePresent(false);
    setPoliceAlertBanner(null);
  };

  const dialCustomNumber = () => {
    const clean = dial.replace(/\D/g, '');
    if (!clean) return;
    const found =
      directory.find((d) => d.number.replace(/\D/g, '') === clean) ??
      (clean === '911' ? directory[0] : null);
    if (found) {
      startCall(found);
    } else {
      startCall({
        id: 'unknown',
        name: `Número ${clean}`,
        number: clean,
        role: 'Línea local',
        accent: '#475569',
        replies: [],
      });
    }
    setDial('');
  };

  const sendMessage = (overrideText?: string) => {
    const body = (overrideText ?? draft).trim();
    if (!body) return;
    const contact = directory.find((d) => d.id === activeChatId) ?? directory[0];
    const t = nowTimeStr();
    const userMsg: ChatMessage = { id: `m_${Date.now()}`, sender: 'me', text: body, time: t };
    setChats((prev) => ({
      ...prev,
      [contact.id]: [...(prev[contact.id] ?? []), userMsg],
    }));
    setDraft('');
    playSoftTone(780, 0.06);

    const needsPolice =
      contact.id === 'police_191' ||
      contact.id === 'police_1155' ||
      /polic|ayuda|sos|emergencia|robo/i.test(body);

    window.setTimeout(() => {
      const replyPool = contact.replies.length > 0 ? contact.replies : ['¡Mensaje recibido!'];
      const replyText = replyPool[Math.floor(Math.random() * replyPool.length)];
      setChats((prev) => ({
        ...prev,
        [contact.id]: [
          ...(prev[contact.id] ?? []),
          { id: `r_${Date.now()}`, sender: 'them', text: replyText, time: nowTimeStr() },
        ],
      }));
      if (needsPolice && (contact.id === 'police_191' || contact.id === 'police_1155')) {
        onDispatchPolice(contact.id === 'police_1155' ? 'tourist' : 'royal', 'Mensaje SMS de emergencia');
        setPolicePresent(true);
        setPoliceAlertBanner('¡Patrulla despachada por mensaje!');
        window.setTimeout(() => setPoliceAlertBanner(null), 9000);
      }
    }, 650);
  };

  const sendSocialMessage = (channel: SocialChannelKey, text: string) => {
    playSoftTone(760, 0.05);
    const mine: SocialAppMessage = {
      id: `sm_${Date.now()}`,
      sender: 'me',
      author: 'Tú',
      text,
      time: nowTimeStr(),
    };
    setSocialThreads((prev) => ({
      ...prev,
      [channel]: [...(prev[channel] ?? []).slice(-24), mine],
    }));
    setTypingChannels((prev) => ({ ...prev, [channel]: true }));
    window.setTimeout(() => {
      const replyAuthor =
        channel === 'line:somchai'
          ? 'Somchai'
          : channel === 'line:ploy'
            ? 'Ploy'
            : channel === 'whatsapp:familia'
              ? 'Mamá'
              : channel === 'whatsapp:amigos'
                ? 'Grupo Bangkok'
                : channel === 'discord:chiang-mai'
                  ? 'Kanya_CM'
                  : channel === 'discord:juegos-th'
                    ? 'Tae_GG'
                    : 'Nok_BKK';
      const replies = [
        '¡Qué genial! Nos vemos en el centro.',
        '¡Me encanta! Mándame una foto cuando llegues.',
        'Sawasdee! Aquí el clima también está súper agradable.',
        '¡Buen plan! Avisame por aquí si vas a Chula o Lumpini.',
      ];
      setTypingChannels((prev) => ({ ...prev, [channel]: false }));
      setSocialThreads((prev) => ({
        ...prev,
        [channel]: [
          ...(prev[channel] ?? []).slice(-24),
          {
            id: `sr_${Date.now()}`,
            sender: 'them',
            author: replyAuthor,
            text: replies[Math.floor(Math.random() * replies.length)],
            time: nowTimeStr(),
          },
        ],
      }));
    }, 1050);
  };

  const sharePhotoToChannel = (photo: PhonePhoto, channel: SocialChannelKey) => {
    if (!photo.dataUrl) return;
    playSoftTone(860, 0.06);
    const msg: SocialAppMessage = {
      id: `sp_${Date.now()}`,
      sender: 'me',
      author: 'Tú',
      text: photo.caption,
      time: nowTimeStr(),
      photoDataUrl: photo.dataUrl,
      photoCaption: photo.caption,
    };
    setSocialThreads((prev) => ({
      ...prev,
      [channel]: [...(prev[channel] ?? []).slice(-24), msg],
    }));
    setSharingPhotoId(null);
    const targetApp: InstallableAppId = channel.startsWith('line:')
      ? 'line'
      : channel.startsWith('whatsapp:')
        ? 'whatsapp'
        : 'discord';
    if (!installedApps.includes(targetApp)) {
      setInstalledApps((prev) => [...prev, targetApp]);
    }
    setShareToast(`Foto enviada a ${targetApp.toUpperCase()}`);
    window.setTimeout(() => setShareToast(null), 2000);
  };

  const addGalleryDataUrl = (dataUrl: string, label: string) => {
    const moodLabel = lightingMood === 'night' ? 'Noche estrellada' : lightingMood === 'dusk' ? 'Atardecer' : 'Día soleado';
    const entry: PhonePhoto = {
      id: `ph_${Date.now()}`,
      caption: label,
      scene: label,
      mood: moodLabel,
      day: state.day,
      time: nowTimeStr(),
      dataUrl,
    };
    setPhotos((prev) => [entry, ...prev.slice(0, 7)]);
  };

  const snapPhoto = () => {
    playSoftTone(920, 0.07);
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 180);

    let dataUrl: string | undefined;
    try {
      const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-active3d="true"]');
      if (canvas) {
        const out = document.createElement('canvas');
        const maxW = 520;
        const scale = Math.min(1, maxW / Math.max(1, canvas.width));
        out.width = Math.max(240, Math.round(canvas.width * scale));
        out.height = Math.max(180, Math.round(canvas.height * scale));
        const ctx = out.getContext('2d');
        if (ctx) {
          const filterDef = CAMERA_FILTERS.find((f) => f.id === cameraFilter) ?? CAMERA_FILTERS[0];
          ctx.filter = filterDef.css;
          // 3D camera already moved directly in front of the avatar's face in Selfie mode
          ctx.drawImage(canvas, 0, 0, out.width, out.height);
          ctx.filter = 'none';
          if (cameraMode === 'selfie') {
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(10, out.height - 26, 152, 18);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(`SELFIE · ${cityLabel}`, 16, out.height - 13);
          }
          dataUrl = out.toDataURL('image/jpeg', 0.72);
        } else {
          dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
      }
    } catch {
      dataUrl = undefined;
    }

    const sceneLabel =
      activeScene === 'home'
        ? 'Mi Residencia 3D'
        : activeScene === 'university'
          ? 'Chulalongkorn Univ. 3D'
          : activeScene === 'store'
            ? 'Tienda y Autos 3D'
            : activeScene === 'fairground'
              ? 'Feria de Juegos'
              : activeScene === 'park'
                ? 'Paseo Lumpini'
                : activeScene === 'regional'
                  ? cityLabel
                  : 'Bangkok · Pathum Wan';
    const moodLabel = lightingMood === 'night' ? 'Noche estrellada' : lightingMood === 'dusk' ? 'Atardecer' : 'Día soleado';
    const prefix = cameraMode === 'selfie' ? 'Selfie en ' : 'Foto en ';
    const entry: PhonePhoto = {
      id: `ph_${Date.now()}`,
      caption: `${prefix}${sceneLabel}`,
      scene: cameraMode === 'selfie' ? `Selfie · ${sceneLabel}` : sceneLabel,
      mood: moodLabel,
      day: state.day,
      time: nowTimeStr(),
      dataUrl,
    };
    setPhotos((prev) => [entry, ...prev.slice(0, 7)]);
  };

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (!isOpen) {
    return null;
  }

  // LIVE TRANSPARENT AIMING CAMERA VIEWFINDER OVER THE 3D WORLD
  if (cameraAiming) {
    const activeFilter = CAMERA_FILTERS.find((f) => f.id === cameraFilter) ?? CAMERA_FILTERS[0];
    return (
      <div className="pointer-events-none fixed inset-0 z-40">
        {shutterFlash && <div className="fixed inset-0 bg-white/85 transition-opacity" />}

        {/* Subtle tint guide when filter active */}
        {activeFilter.id !== 'normal' && (
          <div
            className="fixed inset-0"
            style={{
              backgroundColor:
                activeFilter.id === 'warm'
                  ? 'rgba(245, 158, 11, 0.08)'
                  : activeFilter.id === 'neon'
                    ? 'rgba(236, 72, 153, 0.09)'
                    : 'rgba(120, 90, 50, 0.14)',
            }}
          />
        )}

        {/* Viewfinder corner brackets so player can drag/aim freely underneath */}
        <div
          className={`fixed transition-all ${
            cameraMode === 'selfie' ? 'inset-x-10 inset-y-20 sm:inset-x-48 sm:inset-y-16' : 'inset-6 sm:inset-10'
          }`}
        >
          <span className="absolute top-0 left-0 h-10 w-10 rounded-tl-xl border-t-2 border-l-2 border-white/90" />
          <span className="absolute top-0 right-0 h-10 w-10 rounded-tr-xl border-t-2 border-r-2 border-white/90" />
          <span className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-xl border-b-2 border-l-2 border-white/90" />
          <span className="absolute bottom-0 right-0 h-10 w-10 rounded-br-xl border-b-2 border-r-2 border-white/90" />
          {cameraMode === 'selfie' ? (
            <div className="absolute top-1/2 left-1/2 h-36 w-28 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-amber-300/80" />
          ) : (
            <div className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70" />
          )}
        </div>

        {/* Top hint + mode toggle + exit */}
        <div className="pointer-events-auto fixed top-16 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/60 px-3.5 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/25">
          <span>
            {cameraMode === 'selfie' ? 'Modo Selfie' : 'Cámara 3D'} · {photos.length}/8
          </span>
          <button
            type="button"
            onClick={() => setCameraMode((m) => (m === 'selfie' ? 'rear' : 'selfie'))}
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-slate-900"
          >
            <RefreshCw className="h-3 w-3" />
            <span>{cameraMode === 'selfie' ? 'Trasera' : 'Selfie'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCameraAiming(false)}
            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/20 hover:bg-white/35"
            aria-label="Cerrar cámara"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Selfie live wink / expression & kawaii hand pose pills */}
        {cameraMode === 'selfie' && (
          <div className="pointer-events-auto fixed bottom-48 left-1/2 flex max-w-[94vw] -translate-x-1/2 flex-col items-center gap-1.5">
            <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-black/55 px-2.5 py-1 ring-1 ring-white/20">
              {EXPRESSION_CATALOG.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  title={ex.label}
                  onClick={() => setSelfieExpression(ex.id)}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm transition-transform ${
                    selfieExpression === ex.id ? 'scale-110 bg-amber-400 shadow' : 'bg-white/10 hover:bg-white/25'
                  }`}
                >
                  {ex.emoji}
                </button>
              ))}
            </div>
            <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-black/55 px-2.5 py-1 ring-1 ring-white/20">
              {HAND_POSE_CATALOG.map((hp) => (
                <button
                  key={hp.id}
                  type="button"
                  title={hp.label}
                  onClick={() => setSelfieHandPose(hp.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    selfieHandPose === hp.id ? 'bg-[#10B981] text-white' : 'bg-white/10 text-white/85 hover:bg-white/25'
                  }`}
                >
                  <span>{hp.emoji}</span>
                  <span>{hp.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter pills */}
        <div className="pointer-events-auto fixed bottom-36 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 ring-1 ring-white/20">
          {CAMERA_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCameraFilter(f.id)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                cameraFilter === f.id ? 'bg-white text-slate-900' : 'text-white/80 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Bottom camera shutter bar */}
        <div className="pointer-events-auto fixed bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full bg-black/55 px-5 py-2.5 ring-1 ring-white/25">
          <button
            type="button"
            onClick={() => {
              setCameraAiming(false);
              setApp('camera');
            }}
            className="h-10 w-10 overflow-hidden rounded-xl bg-slate-800 ring-1 ring-white/40"
            aria-label="Ver galería"
          >
            {photos[0]?.dataUrl ? (
              <img src={photos[0].dataUrl} alt="Última foto" className="h-full w-full object-cover" />
            ) : (
              <Camera className="mx-auto h-4 w-4 text-white/80" />
            )}
          </button>

          <button
            type="button"
            onClick={snapPhoto}
            aria-label="Capturar foto"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-xl ring-4 ring-white/45 active:scale-95"
          >
            <span className="h-11 w-11 rounded-full border-2 border-slate-900/20" />
          </button>

          <button
            type="button"
            onClick={() => setCameraAiming(false)}
            className="rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25"
          >
            Listo
          </button>
        </div>
      </div>
    );
  }

  const activeContact = directory.find((d) => d.id === activeChatId) ?? directory[0];
  const thread = chats[activeContact.id] ?? [];

  return (
    <div className="fixed right-3 bottom-20 z-40 sm:right-5 sm:bottom-6">
      {/* Ultra-slim Titanium iPhone 18 Pro Hardware Frame */}
      <div className="relative h-[585px] w-[294px] rounded-[46px] bg-gradient-to-b from-[#D5D1C8] via-[#8E8A82] to-[#57544F] p-[4px] shadow-[0_28px_70px_rgba(9,19,28,0.45)] ring-1 ring-white/40">
        {/* Side titanium buttons */}
        <span className="absolute -left-[2.5px] top-24 h-7 w-[2.5px] rounded-l bg-[#75716A]" />
        <span className="absolute -left-[2.5px] top-36 h-11 w-[2.5px] rounded-l bg-[#75716A]" />
        <span className="absolute -right-[2.5px] top-32 h-14 w-[2.5px] rounded-r bg-[#75716A]" />

        {/* Screen surface */}
        <div
          className="relative flex h-full w-full flex-col overflow-hidden rounded-[42px] bg-cover bg-center text-white"
          style={{ backgroundImage: `url(${phoneWallpaper})` }}
        >
          {/* Status bar + Dynamic Island */}
          <div className="relative z-20 flex shrink-0 items-center justify-between px-6 pt-3 pb-1.5 text-[11px] font-semibold drop-shadow-sm">
            <span>{clock}</span>

            {/* Animated Dynamic Island */}
            <div
              className={`flex h-[24px] items-center justify-center gap-1.5 rounded-full bg-black px-3 text-[9.5px] text-white transition-all duration-300 ${
                activeCall ? 'min-w-[116px]' : musicOn ? 'min-w-[92px]' : 'w-[86px]'
              }`}
            >
              {activeCall ? (
                <>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  <span className="font-mono-num">{formatTimer(activeCall.seconds)}</span>
                </>
              ) : musicOn ? (
                <>
                  <Music className="h-2.5 w-2.5 text-cyan-300" />
                  <span>Lo-Fi Siam</span>
                </>
              ) : (
                <span className="h-2 w-2 rounded-full bg-[#1C2A3B] ring-1 ring-slate-700" />
              )}
            </div>

            <div className="flex items-center gap-1">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <BatteryCharging className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Police dispatch banner */}
          {(policeAlertBanner || policePresent) && (
            <div className="mx-3 mt-1 flex items-center justify-between gap-2 rounded-2xl bg-[#6E1D2A] px-3 py-1.5 text-[10px] font-semibold text-white shadow-lg">
              <span className="truncate">{policeAlertBanner ?? 'Oficial en tu ubicación'}</span>
              <button
                type="button"
                onClick={handleDismissPolice}
                className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[9.5px] font-bold hover:bg-white/30"
              >
                Retirar
              </button>
            </div>
          )}

          {/* Close phone button */}
          <button
            type="button"
            onClick={() => onToggleOpen(false)}
            aria-label="Guardar teléfono"
            className="absolute top-11 right-3 z-30 flex h-6 w-6 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          {/* LIVE CALL SCREEN OVERLAY */}
          {activeCall ? (
            <div className="flex flex-1 flex-col items-center justify-between bg-slate-950/90 px-6 py-10 text-center">
              <div>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold shadow-xl" style={{ backgroundColor: activeCall.entry.accent }}>
                  {activeCall.entry.emergency ? <ShieldAlert className="h-9 w-9" /> : activeCall.entry.name.slice(0, 1)}
                </div>
                <h3 className="mt-4 text-xl font-bold">{activeCall.entry.name}</h3>
                <p className="mt-0.5 text-xs text-slate-300">{activeCall.entry.number} · {activeCall.status}</p>
                <div className="mt-2 font-mono-num text-sm font-semibold text-emerald-300">
                  {formatTimer(activeCall.seconds)}
                </div>
              </div>

              <div className="w-full space-y-3">
                {activeCall.entry.emergency && (
                  <div className="space-y-2 rounded-2xl bg-white/10 p-3 text-[11px] leading-snug text-slate-100">
                    <p>El oficial uniformado ya aparece en tu mapa 3D y se retirará automáticamente.</p>
                    <button
                      type="button"
                      onClick={handleDismissPolice}
                      className="w-full rounded-xl bg-white/20 py-1.5 text-[10.5px] font-bold hover:bg-white/30"
                    >
                      Retirar oficial ahora
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSoftTone(410, 0.08);
                    setActiveCall(null);
                  }}
                  className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg hover:bg-rose-500"
                  aria-label="Colgar llamada"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
              </div>
            </div>
          ) : app === 'home' ? (
            /* HOME SCREEN */
            <div className="flex flex-1 flex-col justify-between px-4 pt-6 pb-4">
              {/* Top hero clock + quick emergency widget */}
              <div className="space-y-3">
                <div className="text-center drop-shadow">
                  <div className="text-5xl font-extralight tracking-tight">{clock}</div>
                  <div className="mt-0.5 text-xs font-medium text-white/90">
                    Día {state.day} ·{' '}
                    {activeScene === 'home'
                      ? 'Mi Casa 3D'
                      : activeScene === 'university'
                        ? 'Chulalongkorn Univ.'
                        : activeScene === 'store'
                          ? 'Tienda y Autos'
                          : activeScene === 'park'
                            ? 'Paseo Lumpini'
                            : activeScene === 'fairground'
                              ? 'Feria 3D'
                              : activeScene === 'regional'
                                ? cityLabel
                                : 'Bangkok · Siam'}
                  </div>
                </div>

                {/* Quick 191 Royal Police Emergency Widget */}
                <button
                  type="button"
                  onClick={() => startCall(directory[0])}
                  className="flex w-full items-center justify-between rounded-2xl bg-[#6E1D2A]/92 px-3.5 py-2.5 text-left shadow-lg ring-1 ring-white/25 hover:bg-[#822434]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-[#6E1D2A]">
                      <ShieldAlert className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-xs font-bold leading-tight">Policía Real · 191</div>
                      <div className="text-[10px] text-amber-100">Toca para llamar una patrulla</div>
                    </div>
                  </div>
                  <PhoneCall className="h-4 w-4 text-amber-200" />
                </button>
              </div>

              {/* App Grid (Core + App Store + Installed Thai/Global Apps) */}
              <div className="grid grid-cols-4 gap-2.5 py-2">
                {[
                  { id: 'appstore', label: 'Apps', bg: 'bg-gradient-to-br from-sky-500 to-indigo-600', icon: Store },
                  { id: 'youtube', label: 'YouTube', bg: 'bg-red-600', icon: Play },
                  { id: 'camera', label: 'Selfie', bg: 'bg-slate-800', icon: Camera },
                  { id: 'contacts', label: 'Contactos', bg: 'bg-amber-500', icon: UserRound },
                  { id: 'players', label: 'Jugadores', bg: 'bg-[#0B6E69]', icon: Users },
                  { id: 'wallet', label: 'PromptPay', bg: 'bg-[#0B6E69]', icon: CreditCard },
                  { id: 'map', label: 'Mapa', bg: 'bg-sky-600', icon: Compass },
                  { id: 'music', label: 'Radio', bg: 'bg-rose-500', icon: Music },
                  { id: 'notes', label: 'Notas', bg: 'bg-yellow-500', icon: FileText },
                  ...APP_STORE_CATALOG.filter((a) => installedApps.includes(a.id)).map((a) => ({
                    id: a.id,
                    label: a.id === 'news_th' ? 'Noticias' : a.id === 'cctv' ? 'CCTV' : a.name,
                    bg: a.bg,
                    icon:
                      a.id === 'line'
                        ? MessageCircle
                        : a.id === 'whatsapp'
                          ? PhoneCall
                          : a.id === 'discord'
                            ? Hash
                            : a.id === 'grab'
                              ? Car
                              : a.id === 'cctv'
                                ? Video
                                : Newspaper,
                  })),
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setApp(item.id as PhoneAppId)}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className={`flex h-11 w-11 items-center justify-center rounded-[13px] ${item.bg} shadow-md ring-1 ring-white/25`}>
                        <Icon className="h-5 w-5 text-white" />
                      </span>
                      <span className="max-w-full truncate text-[9px] font-medium drop-shadow">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Glass Dock at Bottom */}
              <div className="flex items-center justify-around rounded-[26px] bg-white/22 px-3 py-2.5 ring-1 ring-white/30">
                <button
                  type="button"
                  onClick={() => setApp('phone')}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 shadow"
                  aria-label="Teléfono"
                >
                  <Phone className="h-5 w-5 text-white" />
                </button>
                <button
                  type="button"
                  onClick={() => setApp('messages')}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500 shadow"
                  aria-label="Mensajes"
                >
                  <MessageCircle className="h-5 w-5 text-white" />
                </button>
                <button
                  type="button"
                  onClick={() => setApp('camera')}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 shadow"
                  aria-label="Cámara"
                >
                  <Camera className="h-5 w-5 text-white" />
                </button>
                <button
                  type="button"
                  onClick={() => setApp('wallet')}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B6E69] shadow"
                  aria-label="PromptPay"
                >
                  <CreditCard className="h-5 w-5 text-white" />
                </button>
              </div>
            </div>
          ) : (
            /* INSIDE AN APP */
            <div className="flex flex-1 flex-col overflow-hidden bg-white text-slate-900">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setApp('home')}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0B6E69]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Inicio</span>
                </button>
                <span className="text-xs font-bold">
                  {app === 'phone'
                    ? 'Teléfono'
                    : app === 'messages'
                      ? 'Mensajes'
                      : app === 'contacts'
                        ? 'Contactos'
                        : app === 'camera'
                          ? 'Selfie & Galería'
                          : app === 'wallet'
                            ? 'PromptPay'
                            : app === 'map'
                              ? 'Mapa & Cielo'
                              : app === 'music'
                                ? 'Radio Tropical'
                                : app === 'youtube'
                                  ? 'YouTube'
                                  : app === 'appstore'
                                    ? 'Tienda de Apps'
                                    : app === 'line'
                                      ? 'LINE Thailand'
                                      : app === 'whatsapp'
                                        ? 'WhatsApp'
                                        : app === 'discord'
                                          ? 'Discord'
                                          : app === 'players'
                                            ? 'Jugadores online'
                                          : app === 'grab'
                                            ? 'GrabExpress'
                                            : app === 'cctv'
                                              ? 'Cámaras CCTV'
                                              : app === 'news_th'
                                                ? 'Noticias TH'
                                                : 'Notas del Día'}
                </span>
                <span className="w-10" />
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                {app === 'players' && (
                  <div className="flex h-full flex-col gap-3">
                    <div className="rounded-2xl bg-[#0B6E69]/8 p-3">
                      <p className="text-xs font-bold text-slate-800">Jugadores en tu mundo</p>
                      <p className="mt-1 text-[10px] leading-5 text-slate-500">Envía mensajes privados o inicia una llamada de audio. Las llamadas requieren permiso del micrófono y que ambos jugadores acepten participar.</p>
                    </div>
                    <div className="space-y-1.5">
                      {multiplayerPlayers.length === 0 ? (
                        <div className="rounded-2xl bg-slate-50 p-4 text-center text-[11px] text-slate-500">No hay otros jugadores conectados en esta zona.</div>
                      ) : multiplayerPlayers.map(player => (
                        <div key={player.userId} className={selectedOnlinePlayerId === player.userId ? 'flex items-center justify-between gap-2 rounded-2xl border border-teal-300 bg-teal-50 p-2.5' : 'flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm'}>
                          <button type="button" onClick={() => setSelectedOnlinePlayerId(player.userId)} className="min-w-0 flex-1 text-left"><p className="truncate text-xs font-bold text-slate-800">{player.name}</p><p className="text-[9px] text-emerald-700">En línea · {player.worldKey.replace('city:', '')}</p></button>
                          <button type="button" onClick={() => { void onCallOnlinePlayer?.(player).catch(() => {}); }} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0B6E69] px-2.5 py-1.5 text-[10px] font-bold text-white"><PhoneCall className="h-3 w-3" /> Llamar</button>
                        </div>
                      ))}
                    </div>
                    {selectedOnlinePlayerId && (
                      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-100 bg-slate-50 p-2">
                        <p className="mb-2 text-[10px] font-bold text-slate-700">Chat privado con {multiplayerPlayers.find(p => p.userId === selectedOnlinePlayerId)?.name ?? 'jugador'}</p>
                        <div className="min-h-20 flex-1 space-y-1.5 overflow-y-auto">
                          {directMessages.filter(m => (m.sender_id === currentUserId && m.recipient_id === selectedOnlinePlayerId) || (m.sender_id === selectedOnlinePlayerId && m.recipient_id === currentUserId)).map(m => (
                            <div key={m.id} className={m.sender_id === currentUserId ? 'ml-5 rounded-xl bg-[#0B6E69] p-2 text-[10px] text-white' : 'mr-5 rounded-xl bg-white p-2 text-[10px] text-slate-700'}>
                              <p>{m.body}</p><p className="mt-0.5 text-right text-[8px] opacity-70">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                          ))}
                        </div>
                        <form onSubmit={submitOnlinePrivateMessage} className="mt-2 flex gap-1.5">
                          <input value={onlineMessageDraft} onChange={e => setOnlineMessageDraft(e.target.value)} maxLength={1000} placeholder="Mensaje privado…" className="min-w-0 flex-1 rounded-full bg-white px-3 py-2 text-[10px] outline-none" />
                          <button type="submit" disabled={!onlineMessageDraft.trim()} className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B6E69] text-white disabled:opacity-40"><Send className="h-3.5 w-3.5" /></button>
                        </form>
                        {onlineMessageError && <p className="mt-1 text-[9px] text-rose-600">{onlineMessageError}</p>}
                      </div>
                    )}
                  </div>
                )}

                {app === 'phone' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => startCall(directory[0])}
                        className="rounded-xl bg-[#6E1D2A] py-2 text-[11px] font-bold text-white"
                      >
                        Policía 191
                      </button>
                      <button
                        type="button"
                        onClick={() => startCall(directory[1])}
                        className="rounded-xl bg-slate-900 py-2 text-[11px] font-bold text-amber-300"
                      >
                        Turística 1155
                      </button>
                    </div>

                    <div className="flex h-11 items-center justify-center rounded-xl bg-slate-100 font-mono-num text-xl font-bold tracking-widest text-slate-900">
                      {dial || 'Marca…'}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            playSoftTone(520 + Number(k || 1) * 45, 0.05);
                            setDial((d) => (d.length < 12 ? d + k : d));
                          }}
                          className="h-11 rounded-full bg-slate-100 text-base font-semibold text-slate-900 hover:bg-slate-200"
                        >
                          {k}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={dialCustomNumber}
                        className="flex h-12 w-24 items-center justify-center gap-1 rounded-full bg-emerald-500 text-xs font-bold text-white shadow"
                      >
                        <PhoneCall className="h-4 w-4" />
                        <span>Llamar</span>
                      </button>
                      {dial && (
                        <button
                          type="button"
                          onClick={() => setDial((d) => d.slice(0, -1))}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-700"
                          aria-label="Borrar dígito"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {calls.length > 0 && (
                      <div className="space-y-1 border-t border-slate-200 pt-2">
                        <div className="text-[10px] font-semibold uppercase text-slate-500">Recientes</div>
                        {calls.slice(0, 4).map((cl) => (
                          <div key={cl.id} className="flex items-center justify-between text-[11px]">
                            <span className={cl.emergency ? 'font-semibold text-[#6E1D2A]' : 'text-slate-800'}>
                              {cl.name} ({cl.number})
                            </span>
                            <span className="text-slate-400">{cl.time}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {app === 'messages' && (
                  <div className="flex h-full flex-col gap-2">
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {directory.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setActiveChatId(d.id)}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            activeContact.id === d.id
                              ? 'bg-[#0B6E69] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {d.id === 'police_191' ? '191 Policía' : d.name.split(' ')[0]}
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 space-y-2 overflow-y-auto rounded-2xl bg-slate-50 p-2.5">
                      {thread.length === 0 && (
                        <div className="py-8 text-center text-[11px] text-slate-400">
                          Escribe el primer mensaje para {activeContact.name}
                        </div>
                      )}
                      {thread.map((m) => (
                        <div
                          key={m.id}
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-[11px] leading-snug ${
                            m.sender === 'me'
                              ? 'ml-auto bg-[#0B6E69] text-white'
                              : 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                          }`}
                        >
                          <div>{m.text}</div>
                          <div className={`mt-0.5 text-[9px] ${m.sender === 'me' ? 'text-white/70' : 'text-slate-400'}`}>
                            {m.time}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-1 overflow-x-auto">
                      {(activeContact.emergency
                        ? ['Necesito patrulla aquí', 'Todo bajo control', '¿Dónde están?']
                        : ['¡Hola! ¿Cómo estás?', '¿Nos vemos hoy?', '¡Qué lindo día!']
                      ).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[9.5px] font-medium text-slate-700 hover:bg-slate-200"
                        >
                          {q}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendMessage();
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Escribir mensaje…"
                        className="flex-1 rounded-full bg-slate-100 px-3 py-2 text-[11px] outline-none ring-1 ring-transparent focus:ring-[#0B6E69]"
                      />
                      <button
                        type="submit"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B6E69] text-white"
                        aria-label="Enviar"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                )}

                {app === 'contacts' && (
                  <div className="space-y-2">
                    {directory.map((d) => (
                      <div key={d.id} className="flex items-center justify-between rounded-2xl bg-slate-50 p-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: d.accent }}
                          >
                            {d.emergency ? <ShieldAlert className="h-4 w-4" /> : d.name[0]}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">{d.name}</div>
                            <div className="text-[10px] text-slate-500">
                              {d.number} · {d.role}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChatId(d.id);
                              setApp('messages');
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-100 text-sky-700"
                            aria-label="Enviar mensaje"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startCall(d)}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
                            aria-label="Llamar"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {app === 'camera' && (
                  <div className="space-y-2.5">
                    {shareToast && (
                      <div className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[10.5px] font-bold text-white shadow">
                        <Check className="h-3.5 w-3.5" />
                        <span>{shareToast}</span>
                      </div>
                    )}
                    <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-900 px-3 py-4 text-center text-white shadow-inner">
                      <Sparkles className="h-6 w-6 text-amber-300" />
                      <div className="mt-1 text-xs font-bold">Cámara & Modo Selfie</div>
                      <p className="mt-0.5 text-[9.5px] text-slate-300">
                        Filtros Siam y Neón · Comparte directo en LINE, WhatsApp o Discord.
                      </p>
                      <div className="mt-2.5 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCameraMode('selfie');
                            setCameraAiming(true);
                          }}
                          className="rounded-full bg-amber-400 px-3 py-1.5 text-[10.5px] font-bold text-slate-900"
                        >
                          Selfie
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCameraMode('rear');
                            setCameraAiming(true);
                          }}
                          className="rounded-full bg-white px-3 py-1.5 text-[10.5px] font-bold text-slate-900"
                        >
                          Foto 3D
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500">
                      <span>Galería ({photos.length}/8)</span>
                      {photos.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPhotos([])}
                          className="text-[10px] text-rose-600"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                    {photos.length === 0 && (
                      <div className="rounded-xl bg-slate-50 py-6 text-center text-[10px] text-slate-400">
                        Aún no tienes fotos. ¡Toma tu primer selfie!
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {photos.map((ph) => (
                        <div key={ph.id} className="overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/70">
                          {ph.dataUrl ? (
                            <img
                              src={ph.dataUrl}
                              alt={ph.caption}
                              className="h-20 w-full object-cover"
                            />
                          ) : (
                            <div
                              className="h-20 w-full bg-cover bg-center"
                              style={{ backgroundImage: `url(${phoneWallpaper})` }}
                            />
                          )}
                          <div className="space-y-1 p-1.5">
                            <div className="truncate text-[9.5px] font-semibold">{ph.scene}</div>
                            <div className="flex items-center justify-between">
                              <span className="text-[8.5px] text-slate-500">{ph.time}</span>
                              {ph.dataUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSharingPhotoId((cur) => (cur === ph.id ? null : ph.id))
                                  }
                                  className="inline-flex items-center gap-0.5 rounded-full bg-[#0B6E69] px-1.5 py-0.5 text-[8.5px] font-bold text-white"
                                >
                                  <Share2 className="h-2.5 w-2.5" />
                                  <span>Enviar</span>
                                </button>
                              )}
                            </div>
                            {sharingPhotoId === ph.id && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => sharePhotoToChannel(ph, 'line:ploy')}
                                  className="rounded bg-[#06C755] px-1.5 py-0.5 text-[8.5px] font-bold text-white"
                                >
                                  LINE
                                </button>
                                <button
                                  type="button"
                                  onClick={() => sharePhotoToChannel(ph, 'whatsapp:amigos')}
                                  className="rounded bg-[#25D366] px-1.5 py-0.5 text-[8.5px] font-bold text-white"
                                >
                                  WhatsApp
                                </button>
                                <button
                                  type="button"
                                  onClick={() => sharePhotoToChannel(ph, 'discord:general-bangkok')}
                                  className="rounded bg-[#5865F2] px-1.5 py-0.5 text-[8.5px] font-bold text-white"
                                >
                                  Discord
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {app === 'appstore' && (
                  <AppStorePanel
                    installedApps={installedApps}
                    onInstall={(id) =>
                      setInstalledApps((prev) => (prev.includes(id) ? prev : [...prev, id]))
                    }
                    onUninstall={(id) => setInstalledApps((prev) => prev.filter((x) => x !== id))}
                    onOpenApp={(id) => setApp(id)}
                  />
                )}

                {(app === 'line' || app === 'whatsapp' || app === 'discord') && (
                  <SocialChatPanel
                    platform={app}
                    threads={socialThreads}
                    typingChannels={typingChannels}
                    onSendMessage={sendSocialMessage}
                    onOpenCameraGallery={() => setApp('camera')}
                    latestPhoto={photos[0]}
                    onShareLatestPhoto={(ch) => {
                      if (photos[0]) sharePhotoToChannel(photos[0], ch);
                    }}
                  />
                )}

                {app === 'grab' && (
                  <GrabRidePanel
                    cityLabel={cityLabel}
                    onJumpToBuilding={onJumpToBuilding}
                    onEnterHome={onEnterHome}
                    onEnterPark={onEnterPark}
                    onOpenHospital={onOpenHospital}
                    onClosePhone={() => onToggleOpen(false)}
                  />
                )}

                {app === 'cctv' && (
                  <CctvPanel
                    liveWeather={liveWeather}
                    thaiClock={thaiClock}
                    onCaptureToGallery={addGalleryDataUrl}
                  />
                )}

                {app === 'news_th' && <ThaiNewsPanel cityId={cityId} />}

                {app === 'youtube' && (
                  <div className="space-y-2.5">
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow">
                      <iframe
                        key={ytVideoId}
                        src={`https://www.youtube-nocookie.com/embed/${ytVideoId}?rel=0&modestbranding=1&enablejsapi=1`}
                        title="YouTube iPhone 18"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const id = extractYouTubeId(ytInput);
                        if (id) {
                          selectSyncedVideo(id);
                          setYtInput('');
                        }
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        value={ytInput}
                        onChange={(e) => setYtInput(e.target.value)}
                        placeholder="Pega enlace de YouTube…"
                        className="min-w-0 flex-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[10.5px] outline-none ring-1 ring-slate-200 focus:ring-red-500"
                      />
                      <button
                        type="submit"
                        className="shrink-0 rounded-xl bg-red-600 px-3 text-[10.5px] font-bold text-white"
                      >
                        Ver
                      </button>
                    </form>
                    <div className="space-y-1.5">
                      {YOUTUBE_PLAYLIST.map((vid) => (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => selectSyncedVideo(vid.videoId)}
                          className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[10.5px] ${
                            ytVideoId === vid.videoId
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          }`}
                        >
                          <Play className="h-3 w-3 shrink-0" />
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{vid.title}</div>
                            <div className="truncate text-[9px] opacity-80">{vid.artist}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {app === 'wallet' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-gradient-to-br from-[#0B6E69] to-[#0E3F42] p-4 text-white shadow-md">
                      <div className="text-[10px] uppercase tracking-wider text-teal-100">PromptPay Digital</div>
                      <div className="mt-2 font-mono-num text-2xl font-bold">{formatBaht(state.baht)}</div>
                      <div className="mt-1 text-[10.5px] text-teal-100">
                        Ahorros: {formatBaht(state.savingsBaht)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOpen(false);
                        onOpenBank();
                      }}
                      className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white"
                    >
                      Ir al Banco 3D
                    </button>
                  </div>
                )}

                {app === 'map' && (
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1.5 text-[10.5px] font-semibold text-slate-500">Hora del cielo</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'day', label: 'Día', icon: Sun },
                          { id: 'dusk', label: 'Tarde', icon: Sunset },
                          { id: 'night', label: 'Noche', icon: Moon },
                        ].map((m) => {
                          const Icon = m.icon;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => onChangeMood(m.id as LightingMood)}
                              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold ${
                                lightingMood === m.id ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                              <span>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10.5px] font-semibold text-slate-500">Destinos rápidos GPS</div>
                      <button
                        type="button"
                        onClick={() => {
                          onEnterHome('house', 'Casa Tropical Moderna');
                          onToggleOpen(false);
                        }}
                        className="w-full rounded-xl bg-amber-600 py-2 text-xs font-semibold text-white"
                      >
                        Entrar a Mi Casa 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onEnterHome('condo', 'Apartamento · Residencial Chao Phraya');
                          onToggleOpen(false);
                        }}
                        className="w-full rounded-xl bg-slate-800 py-2 text-xs font-semibold text-white"
                      >
                        Entrar al Apartamento 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToBuilding('police');
                          onToggleOpen(false);
                        }}
                        className="w-full rounded-xl bg-[#6E1D2A] py-2 text-xs font-semibold text-white"
                      >
                        Estación de Policía 191
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onEnterPark();
                          onToggleOpen(false);
                        }}
                        className="w-full rounded-xl bg-[#0B6E69] py-2 text-xs font-semibold text-white"
                      >
                        Ir a Paseo Lumpini 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenHospital();
                          onToggleOpen(false);
                        }}
                        className="w-full rounded-xl bg-sky-600 py-2 text-xs font-semibold text-white"
                      >
                        Hospital Ramathibodi
                      </button>
                    </div>
                  </div>
                )}

                {app === 'music' && (
                  <div className="flex flex-col items-center justify-center gap-4 py-6 text-center">
                    <div
                      className="flex h-28 w-28 items-center justify-center rounded-3xl bg-cover bg-center shadow-lg"
                      style={{ backgroundImage: `url(${phoneWallpaper})` }}
                    >
                      <Music className="h-10 w-10 text-white drop-shadow" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Brisa Tropical Lo-Fi</div>
                      <div className="text-[11px] text-slate-500">Radio offline integrada</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMusicOn((v) => !v)}
                      className="flex h-12 w-36 items-center justify-center gap-2 rounded-full bg-[#0B6E69] text-xs font-bold text-white shadow"
                    >
                      {musicOn ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{musicOn ? 'Pausar' : 'Reproducir'}</span>
                    </button>
                  </div>
                )}

                {app === 'notes' && (
                  <div className="space-y-2">
                    {state.logs.slice(0, 8).map((l) => (
                      <div key={l.id} className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-slate-800 ring-1 ring-amber-200/70">
                        <div className="text-[9.5px] font-bold text-amber-800">Día {l.day}</div>
                        <p className="mt-0.5 leading-snug">{l.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom iPhone Home Indicator Bar */}
          <div className="flex shrink-0 justify-center bg-transparent py-2">
            <button
              type="button"
              onClick={() => setApp('home')}
              aria-label="Inicio"
              className="h-1 w-24 rounded-full bg-white/75"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
