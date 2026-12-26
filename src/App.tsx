import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ResourceDownloadPanel } from './components/ResourceDownloadPanel';
import { DockMenuAction, DockNotification, GlassNavDock } from './components/GlassNavDock';
import { HeaderBar } from './components/HeaderBar';
import type { LocalSheetKind } from './components/LocalThingsSheet';
import type { LightingMood } from './components/MiradorView';
import { OfflineToast } from './components/OfflineToast';
import { PWAUpdateNotice } from './components/PWAUpdateNotice';
import { SawasdeeOnlinePanel } from './components/SawasdeeOnlinePanel';
import { MultiplayerPanel } from './components/MultiplayerPanel';
import { useMultiplayerWorld } from './hooks/useMultiplayerWorld';
import type { WalkSpeedMode } from './components/SceneControlsHUD';
import { TravelTransitionOverlay } from './components/TravelTransitionOverlay';
import { RegionalCityId, THAILAND_CITIES, ThailandCityId } from './data/thailandCities';
import { getSocialClass } from './data/worldMeta';
import { useGameStore } from './hooks/useGameStore';
import { thaiAmbience } from './services/thaiAmbience';
import {
  fetchLiveThaiWeather,
  getFallbackWeather,
  getThailandClockInfo,
  LiveCityWeather,
  ThailandClockInfo,
} from './services/thaiWeather';
import { CityBuildingId, CityBuildingMeta, TabId } from './types/game';
import { prepareGameAvatars, subscribeAvatarPreparation, getAvatarPreparationProgress } from './three/realisticAvatarLoader';
import type { AvatarPreparationProgress } from './three/realisticAvatarLoader';

// Strictly mutually exclusive lazy-loaded 3D rooms (City, Park, Fairground, Home, and Store NEVER load together)
const CityScene3D = lazy(() =>
  import('./components/CityScene3D').then((m) => ({ default: m.CityScene3D }))
);
const ParkScene3D = lazy(() => import('./components/ParkScene3D'));
const FairgroundScene3D = lazy(() => import('./components/FairgroundScene3D'));
const HomeInteriorScene3D = lazy(() => import('./components/HomeInteriorScene3D'));
const StoreScene3D = lazy(() => import('./components/StoreScene3D'));
const RestaurantScene3D = lazy(() => import('./components/RestaurantScene3D'));
const UniversityCampusScene3D = lazy(() => import('./components/UniversityCampusScene3D'));
const RegionalCityScene3D = lazy(() => import('./components/RegionalCityScene3D'));

// Lazy-loaded UI views, modals & phone so only what you open downloads
const OverviewView = lazy(() =>
  import('./components/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const CityView = lazy(() =>
  import('./components/CityView').then((m) => ({ default: m.CityView }))
);
const CareerView = lazy(() =>
  import('./components/CareerView').then((m) => ({ default: m.CareerView }))
);
const WardrobeView = lazy(() =>
  import('./components/WardrobeView').then((m) => ({ default: m.WardrobeView }))
);
const FinanceCivicView = lazy(() =>
  import('./components/FinanceCivicView').then((m) => ({ default: m.FinanceCivicView }))
);
const SocialView = lazy(() =>
  import('./components/SocialView').then((m) => ({ default: m.SocialView }))
);
const LocalThingsSheet = lazy(() =>
  import('./components/LocalThingsSheet').then((m) => ({ default: m.LocalThingsSheet }))
);
const MiradorView = lazy(() =>
  import('./components/MiradorView').then((m) => ({ default: m.MiradorView }))
);
const SmartPhone18 = lazy(() =>
  import('./components/SmartPhone18').then((m) => ({ default: m.SmartPhone18 }))
);
const EventModal = lazy(() =>
  import('./components/ActivityModal').then((m) => ({ default: m.EventModal }))
);
const NewLifeModal = lazy(() =>
  import('./components/ActivityModal').then((m) => ({ default: m.NewLifeModal }))
);
const ThailandMap3DModal = lazy(() =>
  import('./components/ThailandMap3DModal').then((m) => ({ default: m.ThailandMap3DModal }))
);

type ActiveSheet =
  | null
  | 'overview'
  | 'temple'
  | 'market'
  | 'plaza'
  | 'districts'
  | 'jobs'
  | 'education'
  | 'wardrobe'
  | 'bank'
  | 'government'
  | 'hospital'
  | 'social'
  | LocalSheetKind;

export default function App() {
  const [avatarsReady, setAvatarsReady] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState<AvatarPreparationProgress>(getAvatarPreparationProgress());
  const [avatarLoadError, setAvatarLoadError] = useState<string | null>(null);
  const [avatarLoadStartedAt] = useState(() => Date.now());
  useEffect(() => {
    const unsubscribe = subscribeAvatarPreparation(setAvatarProgress);
    let alive = true;
    prepareGameAvatars().then(() => { if (alive) setAvatarsReady(true); }).catch((error: unknown) => { if (alive) setAvatarLoadError(error instanceof Error ? error.message : String(error)); });
    return () => { alive = false; unsubscribe(); };
  }, []);
  const {
    state,
    notice,
    remittanceReadyInSec,
    claimRemittance,
    workShift,
    eatFood,
    restAtHome,
    sleepAtHome,
    makeOffering,
    travelToRegion,
    selectJob,
    enrollDegree,
    studySession,
    takeShortCourse,
    buyBusiness,
    buyAsset,
    attemptHustle,
    interactContact,
    resolveEvent,
    advanceDay,
    updateAppearance,
    buyOrEquipOutfit,
    buyOrEquipAccessory,
    hospitalVisit,
    depositSavings,
    withdrawSavings,
    civicAction,
    performLocalActivity,
    performParkSpot,
    buyNeighborhoodHome,
    buyStoreItem,
    resetLife,
    exportSave,
    importSave,
    updateDockPrefs,
  } = useGameStore();

  // Always spawn inside the user's home on initial world load!
  const [activeScene, setActiveScene] = useState<'city' | 'regional' | 'park' | 'fairground' | 'home' | 'store' | 'restaurant' | 'university'>('home');
  const [activeCityId, setActiveCityId] = useState<ThailandCityId>('bangkok');
  const [homeState, setHomeState] = useState<{ kind: 'house' | 'condo'; title: string }>({
    kind: 'house',
    title: 'Casa Tropical Moderna',
  });
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [restaurantOpen, setRestaurantOpen] = useState(false);
  const [resourceDownloadsOpen, setResourceDownloadsOpen] = useState(false);
  const [focusBuildingId, setFocusBuildingId] = useState<CityBuildingId | null>(null);
  const [showNewLife, setShowNewLife] = useState(false);
  const [onlinePanelOpen, setOnlinePanelOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneLoaded, setPhoneLoaded] = useState(false);
  const [policeDispatchId, setPoliceDispatchId] = useState(0);
  const [policeDismissId, setPoliceDismissId] = useState(0);
  const [lastSeenLogCount, setLastSeenLogCount] = useState<number>(state.logs.length);
  const [lightingMood, setLightingMood] = useState<LightingMood>(() => getThailandClockInfo().dayPhase);
  const [rainEnabled, setRainEnabled] = useState(false);
  const [autoWeather, setAutoWeather] = useState(true);
  const [ambienceEnabled, setAmbienceEnabled] = useState(false);
  const [thaiClock, setThaiClock] = useState<ThailandClockInfo>(() => getThailandClockInfo());
  const [liveWeather, setLiveWeather] = useState<LiveCityWeather>(() => getFallbackWeather('bangkok'));
  const [speedMode, setSpeedMode] = useState<WalkSpeedMode>('fast');
  const [travelState, setTravelState] = useState<{
    from: ThailandCityId;
    to: ThailandCityId;
    mode: 'flight' | 'train';
  } | null>(null);
  const [miniMapState, setMiniMapState] = useState<{ open: boolean; tab: 'thailand' | 'city' }>({
    open: false,
    tab: 'thailand',
  });

  // Stay connected to the city community even inside a private home; hide city avatars indoors.
  const multiplayerWorldKey = 'city:' + activeCityId;
  const visibleInCity = activeScene === 'city' || activeScene === 'regional';
  const multiplayer = useMultiplayerWorld(multiplayerWorldKey, state.profile.name, state.appearance, visibleInCity);
  const visibleCityPlayers = multiplayer.players.filter(player => player.visibleInCity !== false);
  const openMiniMap = (tab: 'thailand' | 'bangkok' = 'thailand') =>
    setMiniMapState({ open: true, tab: tab === 'bangkok' ? 'city' : 'thailand' });

  // Live Thailand clock (Asia/Bangkok UTC+7) refreshed every 30s
  useEffect(() => {
    const updateClock = () => setThaiClock(getThailandClockInfo());
    const id = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Fetch free real-time Open-Meteo weather whenever active city changes
  useEffect(() => {
    let alive = true;
    setLiveWeather(getFallbackWeather(activeCityId));
    fetchLiveThaiWeather(activeCityId).then((w) => {
      if (!alive) return;
      setLiveWeather(w);
    });
    return () => {
      alive = false;
    };
  }, [activeCityId]);

  // Auto-sync 3D sky lighting & monsoon rain to real Thailand time & live weather when enabled
  useEffect(() => {
    if (!autoWeather) return;
    setLightingMood(thaiClock.dayPhase);
    setRainEnabled(liveWeather.isRaining);
  }, [autoWeather, thaiClock.dayPhase, liveWeather.isRaining]);

  // Optional zero-asset Web Audio tropical soundscape
  useEffect(() => {
    const isOutdoor = activeScene === 'city' || activeScene === 'regional' || activeScene === 'park' || activeScene === 'fairground';
    if (!ambienceEnabled || !isOutdoor) {
      thaiAmbience.stop();
      return;
    }
    const mode = rainEnabled ? 'rain' : activeCityId === 'phuket' ? 'sea' : 'breeze';
    thaiAmbience.start(mode);
    return () => {
      thaiAmbience.stop();
    };
  }, [ambienceEnabled, rainEnabled, activeCityId, activeScene]);

  const currentCityMeta = THAILAND_CITIES.find((c) => c.id === activeCityId) ?? THAILAND_CITIES[0];

  const handleTravelToCity = (targetCityId: ThailandCityId, mode: 'flight' | 'train') => {
    setMiniMapState((s) => ({ ...s, open: false }));
    setActiveSheet(null);
    if (targetCityId === activeCityId) {
      setActiveScene(targetCityId === 'bangkok' ? 'city' : 'regional');
      return;
    }
    setTravelState({ from: activeCityId, to: targetCityId, mode });
  };

  const finishTravel = () => {
    if (!travelState) return;
    const dest = travelState.to;
    setTravelState(null);
    setActiveCityId(dest);
    setActiveSheet(null);
    setActiveScene(dest === 'bangkok' ? 'city' : 'regional');
  };
  const socialClass = getSocialClass(
    state.baht,
    state.savingsBaht,
    state.ownedBusinessIds.length,
    state.ownedAssetIds.length,
    state.stats.reputation,
    state.completedDegrees.length
  );

  const enterParkRoom = () => {
    setActiveSheet(null);
    setActiveScene('park');
  };

  const enterFairgroundRoom = () => {
    setActiveSheet(null);
    setActiveScene('fairground');
  };

  const enterHomeRoom = (kind: 'house' | 'condo', title: string) => {
    setHomeState({ kind, title });
    setActiveSheet(null);
    setActiveScene('home');
  };

  const enterStoreRoom = () => {
    setActiveSheet(null);
    setActiveScene('store');
  };

  const enterUniversityRoom = () => {
    setActiveSheet(null);
    setActiveScene('university');
  };

  const exitParkRoom = () => {
    setActiveSheet(null);
    setActiveCityId('bangkok');
    setActiveScene('city');
  };

  const handleSelectBuilding = (building: CityBuildingMeta) => {
    setFocusBuildingId(building.id);
    if (building.actionTarget === 'enter_restaurant') {
      setActiveSheet(null);
      setActiveScene('restaurant');
      return;
    }
    if (building.actionTarget === 'enter_university') {
      enterUniversityRoom();
      return;
    }
    if (building.actionTarget === 'enter_park') {
      enterParkRoom();
      return;
    }
    setActiveSheet(building.actionTarget);
  };

  const handleNavigateTab = (tab: TabId) => {
    if (tab === 'world') setActiveSheet(null);
    else if (tab === 'home') setActiveSheet('overview');
    else if (tab === 'career') setActiveSheet('jobs');
    else if (tab === 'social') setActiveSheet('social');
  };

  const closeSheetToCity = () => {
    setActiveSheet(null);
  };

  const handleMenuAction = (action: DockMenuAction) => {
    if (action === 'resources') {
      setResourceDownloadsOpen(true);
      return;
    }
    if (action === 'nextDay') {
      advanceDay();
      return;
    }
    if (action === 'enter_park') {
      enterParkRoom();
      return;
    }
    if (action === 'enter_store') {
      enterStoreRoom();
      return;
    }
    if (action === 'enter_university') {
      enterUniversityRoom();
      return;
    }
    setActiveSheet(action);
  };

  const notifications = useMemo<DockNotification[]>(() => {
    const list: DockNotification[] = [];
    if (state.pendingEvent) {
      list.push({
        id: 'notif_pending_event',
        title: 'Decisión pendiente',
        subtitle: state.pendingEvent.title,
        tone: 'warning',
      });
    }
    if (remittanceReadyInSec === 0) {
      list.push({
        id: 'notif_remittance',
        title: 'Transferencia lista',
        subtitle: `Toca para recibir apoyo de ${state.profile.familySender}.`,
        tone: 'gold',
        onClick: claimRemittance,
      });
    }
    for (const log of state.logs.slice(0, 3)) {
      list.push({
        id: log.id,
        title: `Día ${log.day}${log.deltaLabel ? ` · ${log.deltaLabel}` : ''}`,
        subtitle: log.text,
        tone: log.tone === 'warning' ? 'warning' : log.tone === 'gold' ? 'gold' : 'positive',
        onClick: () => setActiveSheet('overview'),
      });
    }
    return list.slice(0, 3);
  }, [state.pendingEvent, state.logs, state.profile.familySender, remittanceReadyInSec, claimRemittance]);

  const unreadCount =
    (state.pendingEvent ? 1 : 0) +
    (remittanceReadyInSec === 0 ? 1 : 0) +
    Math.max(0, state.logs.length - lastSeenLogCount);

  const isLocalSheet =
    activeSheet === 'cafe' ||
    activeSheet === 'muaythai' ||
    activeSheet === 'spa' ||
    activeSheet === 'shrine' ||
    activeSheet === 'housing' ||
    activeSheet === 'police';

  const sheetTitle =
    activeSheet === 'overview'
      ? 'Tu Residencia y Perfil'
      : activeSheet === 'housing'
        ? 'Barrio Residencial · Casas y Villas'
        : activeSheet === 'cafe'
          ? 'Café Cha Yen & Matcha'
          : activeSheet === 'muaythai'
            ? 'Club Muay Thai'
            : activeSheet === 'spa'
              ? 'Spa & Masaje Nuad Thai'
              : activeSheet === 'shrine'
                ? 'Santuario San Phra Phum'
                : activeSheet === 'police'
                  ? 'Policía Turística y Seguridad'
                  : activeSheet === 'temple'
                    ? 'Templo Wat Arun'
                    : activeSheet === 'market'
                      ? 'Mercado Yaowarat y Distritos'
                      : activeSheet === 'plaza'
                        ? 'Mirador del Jardín'
                        : activeSheet === 'districts'
                          ? 'Distritos de la Ciudad'
                          : activeSheet === 'jobs'
                            ? 'Torre Siam · Profesiones y Negocios'
                            : activeSheet === 'education'
                              ? 'Universidad y Cursos'
                              : activeSheet === 'wardrobe'
                                ? 'Boutique Siam · Ropa y Accesorios'
                                : activeSheet === 'bank'
                                  ? 'Banco y Monedas (THB)'
                                  : activeSheet === 'government'
                                    ? 'Parlamento y Cultura'
                                    : activeSheet === 'hospital'
                                      ? 'Hospital Ramathibodi'
                                      : activeSheet === 'social'
                                        ? 'Vida Social y Amigos'
                                        : '';

  if (!avatarsReady && !avatarLoadError) {
    const percent = Math.max(0, Math.min(100, avatarProgress.percent));
    const remaining = avatarProgress.total > 0 && avatarProgress.loaded > 0
      ? Math.max(1, Math.ceil((avatarProgress.total - avatarProgress.loaded) / (avatarProgress.loaded / Math.max(1, (Date.now() - avatarLoadStartedAt) / 1000))))
      : null;
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#DCEFF2] p-6">
        <PWAUpdateNotice />
        <div className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 h-14 w-14 animate-pulse rounded-2xl bg-[#0B6E69] flex items-center justify-center text-2xl text-white">S</div>
          <h1 className="text-xl font-black text-slate-900">Preparando Sawasdee Life</h1>
          <p className="mt-2 text-sm text-slate-500">{avatarProgress.current}</p>
          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-[#0B6E69] transition-all duration-300" style={{ width: percent + '%' }} />
          </div>
          <div className="mt-2 flex justify-between text-xs font-bold text-slate-500"><span>{percent}%</span><span>{remaining ? `Aprox. ${Math.floor(remaining / 60)} min ${remaining % 60} s restantes` : 'Calculando tiempo restante…'}</span></div>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">Esta preparación inicial carga los modelos 3D para que los personajes reales aparezcan dentro del mundo. En próximas visitas el navegador puede reutilizar los archivos almacenados en caché.</p>
        </div>
      </div>
    );
  }
  if (avatarLoadError) {
    return <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#DCEFF2] p-6"><PWAUpdateNotice /><div className="max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl"><h1 className="text-lg font-bold text-slate-900">No se pudieron cargar los modelos</h1><p className="mt-2 text-sm text-slate-600">El juego no pudo descargar uno de los archivos 3D. Este es el error técnico:</p><pre className="mt-3 max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-100 p-3 text-left text-[11px] text-slate-700">{avatarLoadError}</pre><button className="mt-4 rounded-xl bg-[#0B6E69] px-5 py-3 text-sm font-bold text-white" onClick={() => { setAvatarLoadError(null); setAvatarProgress({ loaded: 0, total: 0, percent: 0, current: 'Reintentando…' }); prepareGameAvatars().then(() => setAvatarsReady(true)).catch((error: unknown) => setAvatarLoadError(error instanceof Error ? error.message : String(error))); }}>Reintentar</button></div></div>;
  }
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#DCEFF2]">
      <PWAUpdateNotice />
      {onlinePanelOpen && <SawasdeeOnlinePanel gameState={state} onImportSave={importSave} onClose={() => setOnlinePanelOpen(false)} />}
      <MultiplayerPanel
        open={multiplayerOpen || !!multiplayer.incomingCall || multiplayer.callState !== 'idle'}
        onClose={() => { if (multiplayer.incomingCall) multiplayer.rejectCall(); else if (multiplayer.callState !== 'idle') multiplayer.endCall(); setMultiplayerOpen(false); }}
        authenticated={!!multiplayer.session}
        currentUserId={multiplayer.session?.user.id}
        players={multiplayer.players}
        messages={multiplayer.messages}
        status={multiplayer.status}
        error={multiplayer.error}
        onSend={multiplayer.sendMessage}
        onOpenAccount={() => { setMultiplayerOpen(false); setOnlinePanelOpen(true); }}
        worldLabel={currentCityMeta.nameEs}
        onCallPlayer={multiplayer.startCall}
        callState={multiplayer.callState}
        callPeerName={multiplayer.callPeerName}
        incomingCall={multiplayer.incomingCall}
        remoteStream={multiplayer.remoteStream}
        onAcceptCall={multiplayer.acceptCall}
        onRejectCall={multiplayer.rejectCall}
        onEndCall={multiplayer.endCall}
      />
      {/* Strictly mutually exclusive 3D worlds: City, Park, Fairground, and Home NEVER load simultaneously */}
      <div className="fixed inset-0 z-0">
        {activeScene === 'city' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#DCEFF2] text-sm font-semibold text-[#0B6E69]">
                Cargando ciudad 3D…
              </div>
            }
          >
            <CityScene3D
              key="city-room"
              appearance={state.appearance}
              playerName={state.profile.name}
              lightingMood={lightingMood}
              rainEnabled={rainEnabled}
              liveWeather={liveWeather}
              thaiClock={thaiClock}
              speedMode={speedMode}
              onSelectBuilding={handleSelectBuilding}
              focusBuildingId={focusBuildingId}
              holdingPhone={phoneOpen}
              policeDispatchId={policeDispatchId}
              policeDismissId={policeDismissId}
              onOpenMiniMap={openMiniMap}
              remotePlayers={visibleCityPlayers}
              onPlayerPosition={multiplayer.publishPosition}
            />
          </Suspense>
        ) : activeScene === 'regional' && activeCityId !== 'bangkok' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#DCEFF2] text-sm font-semibold text-[#0B6E69]">
                Viajando a {currentCityMeta.nameEs} 3D…
              </div>
            }
          >
            <RegionalCityScene3D
              key={`regional-${activeCityId}`}
              cityId={activeCityId as RegionalCityId}
              appearance={state.appearance}
              playerName={state.profile.name}
              lightingMood={lightingMood}
              rainEnabled={rainEnabled}
              liveWeather={liveWeather}
              thaiClock={thaiClock}
              speedMode={speedMode}
              holdingPhone={phoneOpen}
              remotePlayers={visibleCityPlayers}
              onPlayerPosition={multiplayer.publishPosition}
              onOpenMiniMap={() => openMiniMap('thailand')}
              onBackToBangkok={() => handleTravelToCity('bangkok', 'flight')}
            />
          </Suspense>
        ) : activeScene === 'park' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#DDF3EC] text-sm font-semibold text-[#0B6E69]">
                Abriendo Paseo Lumpini 3D…
              </div>
            }
          >
            <ParkScene3D
              key="park-room"
              appearance={state.appearance}
              lightingMood={lightingMood}
              speedMode={speedMode}
              baht={state.baht}
              onPerformSpot={performParkSpot}
              onEnterFairground={enterFairgroundRoom}
              onExitPark={exitParkRoom}
              holdingPhone={phoneOpen}
              policeDispatchId={policeDispatchId}
              policeDismissId={policeDismissId}
            />
          </Suspense>
        ) : activeScene === 'fairground' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#DDF2F5] text-sm font-semibold text-[#0B6E69]">
                Abriendo Feria de Juegos 3D…
              </div>
            }
          >
            <FairgroundScene3D
              key="fairground-room"
              appearance={state.appearance}
              lightingMood={lightingMood}
              speedMode={speedMode}
              baht={state.baht}
              gameDay={state.day}
              onPerformSpot={performParkSpot}
              onBackToPark={enterParkRoom}
              holdingPhone={phoneOpen}
              policeDispatchId={policeDispatchId}
              policeDismissId={policeDismissId}
            />
          </Suspense>
        ) : activeScene === 'restaurant' ? (
          <Suspense fallback={<div className="flex h-full w-full items-center justify-center bg-[#F2E7D5] text-sm font-semibold text-[#8B452C]">Abriendo Krua Siam 3D…</div>}>
            <RestaurantScene3D
              key="restaurant-room"
              currentJobId={state.currentJobId}
              appearance={state.appearance}
              onCompleteWork={workShift}
              onExitToCity={exitParkRoom}
            />
          </Suspense>
        ) : activeScene === 'store' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#E2E8F0] text-sm font-semibold text-[#0B6E69]">
                Abriendo Tienda y Concesionario 3D…
              </div>
            }
          >
            <StoreScene3D
              key="store-room"
              appearance={state.appearance}
              baht={state.baht}
              currentJobId={state.currentJobId}
              ownedAssetIds={state.ownedAssetIds}
              speedMode={speedMode}
              holdingPhone={phoneOpen}
              onBuyItem={buyStoreItem}
              onCompleteWork={workShift}
              onGoHome={() => enterHomeRoom(homeState.kind, homeState.title)}
              onExitToCity={exitParkRoom}
            />
          </Suspense>
        ) : activeScene === 'university' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#FCE7F3] text-sm font-semibold text-[#DE5B8D]">
                Abriendo Universidad de Chulalongkorn 3D…
              </div>
            }
          >
            <UniversityCampusScene3D
              key="university-room"
              appearance={state.appearance}
              playerName={state.profile.name}
              lightingMood={lightingMood}
              speedMode={speedMode}
              holdingPhone={phoneOpen}
              onStudyAction={() => {
                if (state.studyingDegreeId) studySession();
                else takeShortCourse('crs_wai');
              }}
              onEatAction={() => eatFood('pad_thai')}
              onExitToCity={exitParkRoom}
            />
          </Suspense>
        ) : (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#F3EDE1] text-sm font-semibold text-[#0B6E69]">
                Entrando a tu residencia 3D…
              </div>
            }
          >
            <HomeInteriorScene3D
              key={`home-room-${homeState.kind}`}
              kind={homeState.kind}
              title={homeState.title}
              appearance={state.appearance}
              playerName={state.profile.name}
              ownedOutfitIds={state.ownedOutfitIds}
              baht={state.baht}
              speedMode={speedMode}
              holdingPhone={phoneOpen}
              onExitHome={exitParkRoom}
              onOpenStore={enterStoreRoom}
              onBuyOrEquipOutfit={buyOrEquipOutfit}
            />
          </Suspense>
        )}
      </div>

      {/* Restaurant opens as a compact city-style sheet, keeping the 3D city behind it. */}
      {restaurantOpen && activeScene === 'city' && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-slate-900/28 pt-14 sm:items-center sm:p-6 sm:pt-16"
          onClick={() => setRestaurantOpen(false)}
        >
          <div
            className="anim-sheet sheet-shell flex max-h-[calc(100dvh-76px)] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl sm:max-h-[calc(100dvh-110px)] sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-900/6 bg-white/90 px-5 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-900">Krua Siam · Restaurante</h2>
                <p className="text-xs text-slate-500">Bangkok · Vista 3D del local</p>
              </div>
              <button type="button" onClick={() => setRestaurantOpen(false)} aria-label="Cerrar restaurante" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900/5 text-slate-600 hover:bg-slate-900/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[min(72dvh,720px)] min-h-[420px] w-full">
              <Suspense fallback={<div className="flex h-full items-center justify-center bg-[#F2E7D5] text-sm font-semibold text-[#8B452C]">Abriendo Krua Siam 3D…</div>}>
                <RestaurantScene3D
                  key="restaurant-sheet"
                  currentJobId={state.currentJobId}
                  appearance={state.appearance}
                  onCompleteWork={workShift}
                  onExitToCity={() => setRestaurantOpen(false)}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* iOS-style floating bubble top HUD with 3-dot quick panel (Clima, Velocidad, Tienda, iPhone 18) */}
      <HeaderBar
        baht={state.baht}
        day={state.day}
        socialClassLabel={
          activeScene === 'home'
            ? homeState.kind === 'condo'
              ? 'Apartamento 3D'
              : 'Casa 3D'
            : activeScene === 'university'
              ? 'Chula Univ. 3D'
              : activeScene === 'store'
                ? 'Tienda y Autos'
                : activeScene === 'fairground'
                  ? 'Feria 3D'
                  : activeScene === 'park'
                    ? 'Parque 3D'
                    : activeScene === 'regional'
                      ? `${currentCityMeta.nameEs} 3D`
                      : socialClass.current.label
        }
        onAdvanceDay={advanceDay}
        overWebGL={!activeSheet}
        lightingMood={lightingMood}
        onChangeLightingMood={(m) => {
          setAutoWeather(false);
          setLightingMood(m);
        }}
        rainEnabled={rainEnabled}
        onToggleRain={() => {
          setAutoWeather(false);
          setRainEnabled((v) => !v);
        }}
        liveWeather={liveWeather}
        thaiClock={thaiClock}
        autoWeather={autoWeather}
        onToggleAutoWeather={() => setAutoWeather((v) => !v)}
        ambienceEnabled={ambienceEnabled}
        onToggleAmbience={() => setAmbienceEnabled((v) => !v)}
        cityLabel={currentCityMeta.nameEs}
        showLightingControls={activeScene !== 'home' && activeScene !== 'store'}
        speedMode={speedMode}
        onChangeSpeedMode={setSpeedMode}
        onOpenPhone={() => {
          setPhoneLoaded(true);
          setPhoneOpen(true);
        }}
        onOpenStore={enterStoreRoom}
        onOpenMiniMap={openMiniMap}
        phoneActive={phoneOpen}
        isHomeScene={activeScene === 'home'}
      />

      <OfflineToast />

      {resourceDownloadsOpen && (
        <ResourceDownloadPanel onClose={() => setResourceDownloadsOpen(false)} />
      )}

      {/* Transient feedback notice */}
      {notice && (
        <div
          role="status"
          className={`anim-toast fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold shadow-lg ring-1 ring-slate-900/8 whitespace-nowrap ${
            notice.tone === 'warning'
              ? 'text-rose-800'
              : notice.tone === 'gold'
                ? 'text-[#8C5B0A]'
                : notice.tone === 'positive'
                  ? 'text-[#0B6E69]'
                  : 'text-slate-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Sleek building / section sheet sliding over the 3D scene */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-slate-900/18 pt-14 sm:items-center sm:p-6 sm:pt-16"
          onClick={closeSheetToCity}
        >
          <div
            className="anim-sheet sheet-shell flex max-h-[calc(100dvh-76px)] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl sm:max-h-[calc(100dvh-110px)] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-900/6 bg-white/86 px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-900">{sheetTitle}</h2>
                <p className="text-xs text-slate-500">
                  {socialClass.current.label} · Toca fuera o la equis para volver al mapa 3D
                </p>
              </div>
              <button
                type="button"
                onClick={closeSheetToCity}
                aria-label="Volver al mapa 3D"
                className="tap-spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pt-5 pb-28 sm:px-6 sm:pb-24">
              <Suspense
                fallback={
                  <div className="flex min-h-[180px] items-center justify-center text-xs font-semibold text-[#0B6E69]">
                    Cargando sección…
                  </div>
                }
              >
              {activeSheet === 'overview' && (
                <div className="space-y-5">
                  <div className="surface-card flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4">
                    <div>
                      <div className="text-xs text-slate-500">Personalización en tiempo real</div>
                      <div className="text-sm font-semibold text-slate-900">
                        Cambia tu género, ropa y accesorios 3D en la Boutique Siam
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => enterHomeRoom('house', 'Casa Tropical Moderna')}
                        className="tap-spring min-h-[38px] rounded-xl bg-[#C88A1E] px-4 text-xs font-semibold text-white hover:bg-[#AE7617]"
                      >
                        Entrar a mi Casa 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSheet('wardrobe')}
                        className="tap-spring min-h-[38px] rounded-xl bg-[#0B6E69] px-4 text-xs font-semibold text-white hover:bg-[#095955]"
                      >
                        Abrir ropa y estilo
                      </button>
                    </div>
                  </div>
                  <OverviewView
                    state={state}
                    remittanceReadyInSec={remittanceReadyInSec}
                    onClaimRemittance={claimRemittance}
                    onWorkShift={workShift}
                    onQuickEat={() => eatFood('pad_thai')}
                    onQuickWai={() => makeOffering('off_wai')}
                    onNavigate={handleNavigateTab}
                    onOpenNewLife={() => setShowNewLife(true)}
                  />
                </div>
              )}

              {isLocalSheet && (
                <LocalThingsSheet
                  kind={activeSheet}
                  state={state}
                  onPerformActivity={performLocalActivity}
                  onBuyHome={buyNeighborhoodHome}
                  onEnterPark={enterParkRoom}
                  onEnterHome={enterHomeRoom}
                  onWorkShift={workShift}
                />
              )}

              {activeSheet === 'plaza' && (
                <MiradorView
                  state={state}
                  mood={lightingMood}
                  onChangeMood={setLightingMood}
                  onPerformActivity={performLocalActivity}
                  onOpenDistricts={() => setActiveSheet('districts')}
                  onEnterPark={enterParkRoom}
                />
              )}

              {(activeSheet === 'temple' || activeSheet === 'market' || activeSheet === 'districts') && (
                <CityView
                  key={activeSheet}
                  state={state}
                  initialSection={
                    activeSheet === 'temple'
                      ? 'temple'
                      : activeSheet === 'districts'
                        ? 'districts'
                        : 'food'
                  }
                  onTravel={travelToRegion}
                  onEat={eatFood}
                  onOffering={makeOffering}
                  onBuyAsset={buyAsset}
                />
              )}

              {(activeSheet === 'jobs' || activeSheet === 'education') && (
                <CareerView
                  key={activeSheet}
                  state={state}
                  initialTab={activeSheet === 'education' ? 'study' : 'jobs'}
                  onSelectJob={selectJob}
                  onWorkShift={workShift}
                  onEnrollDegree={enrollDegree}
                  onStudySession={studySession}
                  onTakeCourse={takeShortCourse}
                  onBuyBusiness={buyBusiness}
                />
              )}

              {activeSheet === 'wardrobe' && (
                <WardrobeView
                  state={state}
                  onUpdateAppearance={updateAppearance}
                  onBuyOrEquipOutfit={buyOrEquipOutfit}
                  onBuyOrEquipAccessory={buyOrEquipAccessory}
                />
              )}

              {(activeSheet === 'bank' ||
                activeSheet === 'government' ||
                activeSheet === 'hospital') && (
                <FinanceCivicView
                  key={activeSheet}
                  initialSection={activeSheet}
                  state={state}
                  onDeposit={depositSavings}
                  onWithdraw={withdrawSavings}
                  onCivicAction={civicAction}
                  onHospitalVisit={hospitalVisit}
                />
              )}

              {activeSheet === 'social' && (
                <SocialView
                  state={state}
                  onInteract={interactContact}
                  onAttemptHustle={attemptHustle}
                  onExportSave={exportSave}
                  onImportSave={importSave}
                />
              )}
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Titanium iPhone 18 Pro (opened cleanly from the top 3-dot iOS menu) */}
      {phoneLoaded && (
        <Suspense
          fallback={
            phoneOpen ? (
              <div className="nav-pill-glass fixed top-[68px] right-3 z-40 rounded-full px-4 py-2 text-xs font-semibold text-[#0B6E69]">
                Abriendo iPhone 18…
              </div>
            ) : null
          }
        >
          <SmartPhone18
            isOpen={phoneOpen}
            onToggleOpen={setPhoneOpen}
            state={state}
            activeScene={activeScene}
            cityId={activeCityId}
            cityLabel={currentCityMeta.nameEs}
            liveWeather={liveWeather}
            thaiClock={thaiClock}
            lightingMood={lightingMood}
            onChangeMood={setLightingMood}
            onDispatchPolice={() => {
              setActiveSheet(null);
              setPoliceDispatchId((n) => n + 1);
            }}
            onDismissPolice={() => setPoliceDismissId((n) => n + 1)}
            onJumpToBuilding={(id) => {
              setActiveCityId('bangkok');
              setActiveScene('city');
              setActiveSheet(null);
              setFocusBuildingId(id);
            }}
            onOpenBank={() => setActiveSheet('bank')}
            onOpenHospital={() => setActiveSheet('hospital')}
            onEnterPark={enterParkRoom}
            onEnterHome={enterHomeRoom}
            multiplayerPlayers={multiplayer.players}
            onCallOnlinePlayer={multiplayer.startCall}
            directMessages={multiplayer.directMessages}
            currentUserId={multiplayer.session?.user.id}
            onSendPrivateMessage={multiplayer.sendPrivateMessage}
          />
        </Suspense>
      )}

      {/* Single compact translucent bar with status, notifications & 3 floating bubbles menu */}
      <GlassNavDock
        onSelectMenuAction={handleMenuAction}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkNotificationsRead={() => setLastSeenLogCount(state.logs.length)}
        dockPosition={state.dockPrefs.position === 'left' || state.dockPrefs.position === 'right' ? 'left' : 'bottom'}
        onChangeDockPosition={(position) => updateDockPrefs({ position })}
        lifeNeeds={state.needs}
        day={state.day}
        onRest={restAtHome}
        onSleep={sleepAtHome}
        onOpenAccount={() => setOnlinePanelOpen(true)}
        onOpenMultiplayer={() => setMultiplayerOpen(true)}
        onlineCount={multiplayer.players.length + (multiplayer.session ? 1 : 0)}
        multiplayerConnected={multiplayer.status === 'connected'}
      />

      {state.pendingEvent && (
        <Suspense fallback={null}>
          <EventModal event={state.pendingEvent} onChoose={resolveEvent} />
        </Suspense>
      )}

      {showNewLife && (
        <Suspense fallback={null}>
          <NewLifeModal
            onClose={() => setShowNewLife(false)}
            onStart={(bgId, customName) => resetLife(bgId, customName)}
          />
        </Suspense>
      )}

      {miniMapState.open && (
        <Suspense
          fallback={
            <div className="nav-pill-glass fixed top-[68px] left-3 z-50 rounded-full px-4 py-2 text-xs font-semibold text-[#0B6E69]">
              Cargando mapa 3D de Tailandia…
            </div>
          }
        >
          <ThailandMap3DModal
            currentCityId={activeCityId}
            initialMode={miniMapState.tab}
            liveWeather={liveWeather}
            thaiClock={thaiClock}
            onClose={() => setMiniMapState((s) => ({ ...s, open: false }))}
            onTravelToCity={handleTravelToCity}
            onJumpToBangkokBuilding={(id) => {
              setActiveCityId('bangkok');
              setActiveScene('city');
              setActiveSheet(null);
              setFocusBuildingId(id);
              setMiniMapState((s) => ({ ...s, open: false }));
            }}
            onEnterUniversity={() => {
              setActiveCityId('bangkok');
              setMiniMapState((s) => ({ ...s, open: false }));
              enterUniversityRoom();
            }}
            onEnterPark={() => {
              setActiveCityId('bangkok');
              setMiniMapState((s) => ({ ...s, open: false }));
              enterParkRoom();
            }}
            onEnterRestaurant={() => {
              setActiveCityId('bangkok');
              setMiniMapState((s) => ({ ...s, open: false }));
              setActiveSheet(null);
              setActiveScene('restaurant');
            }}
            onEnterStore={() => {
              setMiniMapState((s) => ({ ...s, open: false }));
              enterStoreRoom();
            }}
          />
        </Suspense>
      )}

      {travelState && (
        <TravelTransitionOverlay
          fromCityId={travelState.from}
          toCityId={travelState.to}
          mode={travelState.mode}
          onComplete={finishTravel}
        />
      )}

    </div>
  );
}
