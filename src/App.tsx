import { lazy, Suspense, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ResourceDownloadPanel } from './components/ResourceDownloadPanel';
import { InzoiHudShell, type SimSpeed } from './components/InzoiHudShell';
import type { LocalSheetKind } from './components/LocalThingsSheet';
import type { LightingMood } from './components/MiradorView';
import { OfflineToast } from './components/OfflineToast';
import { PWAUpdateNotice } from './components/PWAUpdateNotice';
import { SawasdeeOnlinePanel } from './components/SawasdeeOnlinePanel';
import { MultiplayerPanel } from './components/MultiplayerPanel';
import { useMultiplayerWorld } from './hooks/useMultiplayerWorld';
import type { WalkSpeedMode } from './components/SceneControlsHUD';
import { TravelTransitionOverlay } from './components/TravelTransitionOverlay';
import { ASSETS } from './data/catalog';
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
import type { CompanionActionDef } from './three/companionAi';
import { PURCHASABLE_LOTS } from './three/buildStudioCatalog';
import { CityBuildingId, TabId } from './types/game';
import { prepareGameAvatars, subscribeAvatarPreparation } from './three/realisticAvatarLoader';
import { LoadingScreen } from './components/LoadingScreen';
import { CampaignStoryOverlay } from './components/CampaignStoryOverlay';

// Strictly mutually exclusive lazy-loaded 3D rooms (City, Park, Fairground, Home, and Store NEVER load together)
const InzoiBangkokWorld3D = lazy(() =>
  import('./components/InzoiBangkokWorld3D').then((m) => ({ default: m.InzoiBangkokWorld3D }))
);
const ParkScene3D = lazy(() => import('./components/ParkScene3D'));
const FairgroundScene3D = lazy(() => import('./components/FairgroundScene3D'));
const DollhouseHomeScene3D = lazy(() =>
  import('./components/DollhouseHomeScene3D').then((m) => ({ default: m.DollhouseHomeScene3D }))
);
const StoreScene3D = lazy(() => import('./components/StoreScene3D'));
const RestaurantScene3D = lazy(() => import('./components/RestaurantScene3D'));
const UniversityCampusScene3D = lazy(() => import('./components/UniversityCampusScene3D'));
const RegionalCityScene3D = lazy(() => import('./components/RegionalCityScene3D'));
const BuildStudio3D = lazy(() =>
  import('./components/BuildStudio3D').then((m) => ({ default: m.BuildStudio3D }))
);
const InzoiCharacterStudio = lazy(() =>
  import('./components/InzoiCharacterStudio').then((m) => ({ default: m.InzoiCharacterStudio }))
);
const PropertiesMarketSheet = lazy(() =>
  import('./components/PropertiesMarketSheet').then((m) => ({ default: m.PropertiesMarketSheet }))
);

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
  // Render immediately with the lightweight avatar; GLB models upgrade in place once ready.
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
    sellAsset,
    adjustBaht,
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
  } = useGameStore();

  // Splash loading screen state backed by real avatar GLB preload progress
  const [showSplash, setShowSplash] = useState(true);
  const [campaignActive, setCampaignActive] = useState(false);
  const [campaignBeat, setCampaignBeat] = useState(0);
  const [campaignLine, setCampaignLine] = useState('');
  const [campaignChoiceOpen, setCampaignChoiceOpen] = useState(false);

  const persistCampaignProgress = (
    beat: number,
    line: string,
    extra: Record<string, unknown> = {}
  ) => {
    try {
      const previous = JSON.parse(localStorage.getItem('sawasdee.underworld.chapter1.v1') || '{}');
      localStorage.setItem('sawasdee.underworld.chapter1.v1', JSON.stringify({
        ...previous,
        chapter: 1,
        beat,
        line,
        updatedAt: new Date().toISOString(),
        ...extra,
      }));
    } catch {}
  };
  const [avatarLoadPct, setAvatarLoadPct] = useState(0);

  useEffect(() => {
    const unsub = subscribeAvatarPreparation((p) => setAvatarLoadPct(p.percent));
    const gender = state.appearance.gender === 'female' ? 'female' : 'male';
    void prepareGameAvatars(gender).catch((error: unknown) =>
      console.warn('[Sawasdee] Avatar 3D no disponible temporalmente.', error)
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Spawn directly in Bangkok city map so the avatar, streets, and landmarks are visible right away.
  const [activeScene, setActiveScene] = useState<'city' | 'regional' | 'park' | 'fairground' | 'home' | 'store' | 'restaurant' | 'university' | 'builder'>('city');
  const [studioMode, setStudioMode] = useState<'closed' | 'ingame' | 'onboarding'>('closed');
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(1);
  const [moodLabel, setMoodLabel] = useState('Tranquilo');
  const [moodColor, setMoodColor] = useState('#22c55e');
  const [companionTrust, setCompanionTrust] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem('sawasdee.companionTrust.v1'));
      return Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 18;
    } catch {
      return 18;
    }
  });
  const [activeLotId, setActiveLotId] = useState('lot_villa_moderna');
  const [ownedLotIds, setOwnedLotIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sawasdee.ownedLots.v1');
      return raw ? JSON.parse(raw) : ['lot_villa_moderna'];
    } catch {
      return ['lot_villa_moderna'];
    }
  });
  const [rentedLotIds, setRentedLotIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sawasdee.rentedLots.v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [rentedAssetIds, setRentedAssetIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sawasdee.rentedAssets.v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const persistList = (key: string, next: string[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };

  const handleBuyLot = (lotId: string, price: number): boolean => {
    if (ownedLotIds.includes(lotId)) return true;
    if (state.baht < price) return false;
    const lotName = PURCHASABLE_LOTS.find((l) => l.id === lotId)?.name ?? 'Terreno';
    adjustBaht(-price, `Compraste el terreno «${lotName}».`, 'gold', { reputation: 8, sanuk: 10 });
    const next = [...ownedLotIds, lotId];
    setOwnedLotIds(next);
    persistList('sawasdee.ownedLots.v1', next);
    return true;
  };

  const handleSellLot = (lotId: string, refund: number) => {
    if (!ownedLotIds.includes(lotId)) return;
    const lotName = PURCHASABLE_LOTS.find((l) => l.id === lotId)?.name ?? 'Terreno';
    adjustBaht(refund, `Vendiste tu terreno «${lotName}».`, 'positive', { reputation: -2 });
    const nextOwned = ownedLotIds.filter((id) => id !== lotId);
    const nextRented = rentedLotIds.filter((id) => id !== lotId);
    setOwnedLotIds(nextOwned);
    setRentedLotIds(nextRented);
    persistList('sawasdee.ownedLots.v1', nextOwned);
    persistList('sawasdee.rentedLots.v1', nextRented);
  };

  const handleToggleRentLot = (lotId: string) => {
    const next = rentedLotIds.includes(lotId)
      ? rentedLotIds.filter((id) => id !== lotId)
      : [...rentedLotIds, lotId];
    setRentedLotIds(next);
    persistList('sawasdee.rentedLots.v1', next);
  };

  const handleToggleRentAsset = (assetId: string) => {
    const next = rentedAssetIds.includes(assetId)
      ? rentedAssetIds.filter((id) => id !== assetId)
      : [...rentedAssetIds, assetId];
    setRentedAssetIds(next);
    persistList('sawasdee.rentedAssets.v1', next);
  };

  const handleSellAsset = (assetId: string) => {
    sellAsset(assetId);
    if (rentedAssetIds.includes(assetId)) {
      const next = rentedAssetIds.filter((id) => id !== assetId);
      setRentedAssetIds(next);
      persistList('sawasdee.rentedAssets.v1', next);
    }
  };

  const handleAdvanceDayWithRent = () => {
    const lotRent = rentedLotIds.reduce((sum, id) => {
      const l = PURCHASABLE_LOTS.find((item) => item.id === id);
      return sum + (l ? Math.max(380, Math.round(l.price * 0.035)) : 0);
    }, 0);
    const assetRent = rentedAssetIds.reduce((sum, id) => {
      const a = ASSETS.find((item) => item.id === id);
      return sum + (a && state.ownedAssetIds.includes(id) ? Math.max(450, Math.round(a.price * 0.04)) : 0);
    }, 0);
    const totalRent = lotRent + assetRent;
    advanceDay();
    if (totalRent > 0) {
      adjustBaht(totalRent, `Ingresos diarios por alquileres de tus propiedades y lotes.`, 'gold');
    }
  };

  const handleCompanionAction = (action: CompanionActionDef, partnerName: string) => {
    const nextTrust = Math.max(0, Math.min(100, companionTrust + action.trustDelta));
    setCompanionTrust(nextTrust);
    try {
      localStorage.setItem('sawasdee.companionTrust.v1', String(nextTrust));
    } catch {}
    const cost = action.costBaht ? -action.costBaht : 0;
    const tone = action.id === 'betray' ? 'warning' : action.id === 'marry' || action.id === 'intimacy' ? 'gold' : 'positive';
    const summary =
      action.id === 'marry'
        ? `Ceremonia wai de boda junto a ${partnerName}.`
        : action.id === 'betray'
          ? `Traicionaste la confianza de ${partnerName}.`
          : action.id === 'apologize'
            ? `Pediste perdón con un wai sincero a ${partnerName}.`
            : `${action.label} con ${partnerName}.`;
    adjustBaht(cost, summary, tone, { sanuk: action.sanukDelta });
    setMoodLabel(action.moodResult);
    setMoodColor(
      action.id === 'betray'
        ? '#f43f5e'
        : action.id === 'kiss' || action.id === 'intimacy' || action.id === 'marry'
          ? '#ec4899'
          : '#22c55e'
    );
  };

  const handlePickpocketOutcome = (caught: boolean, amount: number) => {
    if (caught) {
      adjustBaht(200, 'Atrapaste al ladrón y la policía recuperó tu dinero (+200 ฿).', 'positive', {
        reputation: 6,
        sanuk: 10,
      });
      setMoodLabel('Valiente');
      setMoodColor('#0ea5e9');
    } else {
      adjustBaht(-amount, `Un ladrón huyó con ${amount} ฿ por el callejón.`, 'warning', {
        sanuk: -10,
      });
      setMoodLabel('Asustado');
      setMoodColor('#f59e0b');
    }
  };
  const [activeCityId, setActiveCityId] = useState<ThailandCityId>('bangkok');
  const [homeState, setHomeState] = useState<{ kind: 'house' | 'condo'; title: string }>({
    kind: 'house',
    title: 'Casa Tropical Moderna',
  });
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [resourceDownloadsOpen, setResourceDownloadsOpen] = useState(false);
  const [focusBuildingId, setFocusBuildingId] = useState<CityBuildingId | null>(null);
  const [showNewLife, setShowNewLife] = useState(false);
  const [onlinePanelOpen, setOnlinePanelOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneLoaded, setPhoneLoaded] = useState(false);
  const [policeDispatchId, setPoliceDispatchId] = useState(0);
  const [policeDismissId, setPoliceDismissId] = useState(0);
  const [lightingMood, setLightingMood] = useState<LightingMood>(() => getThailandClockInfo().dayPhase);
  const [rainEnabled, setRainEnabled] = useState(false);
  const [autoWeather, setAutoWeather] = useState(true);
  const [ambienceEnabled, setAmbienceEnabled] = useState(false);
  const [thaiClock, setThaiClock] = useState<ThailandClockInfo>(() => getThailandClockInfo());
  const [liveWeather, setLiveWeather] = useState<LiveCityWeather>(() => getFallbackWeather('bangkok'));
  const speedMode: WalkSpeedMode = simSpeed === 0 ? 'calm' : simSpeed >= 3 ? 'run' : 'fast';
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

  const handleNavigateTab = (tab: TabId) => {
    if (tab === 'world') setActiveSheet(null);
    else if (tab === 'home') setActiveSheet('overview');
    else if (tab === 'career') setActiveSheet('jobs');
    else if (tab === 'social') setActiveSheet('social');
  };

  const closeSheetToCity = () => {
    setActiveSheet(null);
  };

  // Redirect any legacy wardrobe sheet trigger straight into the single new Character Studio.
  useEffect(() => {
    if (activeSheet === 'wardrobe') {
      setActiveSheet(null);
      setStudioMode('ingame');
    }
  }, [activeSheet]);

  // Keep unused focusBuildingId synced cleanly if user taps a building from the MiniMap / Phone.
  useEffect(() => {
    if (!focusBuildingId) return;
    if (focusBuildingId === 'university') enterUniversityRoom();
    else if (focusBuildingId === 'park') enterParkRoom();
    else if (focusBuildingId === 'restaurant') {
      setActiveSheet(null);
      setActiveScene('restaurant');
    }
  }, [focusBuildingId]);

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

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#DCEFF2]">
      {showSplash && (
        <LoadingScreen
          avatarPercent={avatarLoadPct}
          onFinish={() => setShowSplash(false)}
          onCampaign={() => {
            const opening = 'La lluvia cae sobre Bangkok. Han, tu antiguo socio, te llama: «Nos tendieron una trampa. El dinero del encargo desapareció y todos creen que fui yo. Mali espera por Soi 13. Encuéntrala; ella sabe algo».';
            let saved: { beat?: number; line?: string; outcome?: string; crewTrust?: number } | null = null;
            try {
              saved = JSON.parse(localStorage.getItem('sawasdee.underworld.chapter1.v1') || 'null');
            } catch {}
            const resumeBeat = saved && Number.isInteger(saved.beat) ? Math.max(1, Math.min(5, saved.beat as number)) : 1;
            const resumeLine = saved?.line || (saved?.outcome === 'honor'
              ? 'Han: «Cumpliste tu palabra. No olvidaremos eso. Pero todavía tenemos que descubrir quién nos tendió la trampa».'
              : saved?.outcome === 'betray'
                ? 'Mali: «Elegiste quedarte con el dinero. Ahora cada uno tendrá que decidir si vuelve a confiar en ti».'
                : opening);
            setShowSplash(false);
            setCampaignActive(true);
            setCampaignBeat(resumeBeat);
            setCampaignLine(resumeLine);
            setCampaignChoiceOpen(resumeBeat === 4 && !saved?.outcome);
            try {
              localStorage.setItem('sawasdee.gameEntryChoice.v1', JSON.stringify({
                mode: 'campaign', archetype: 'underworld', startedAt: new Date().toISOString(), chapter: 1, mission: 1,
              }));
              if (!saved) persistCampaignProgress(1, opening);
            } catch {}
          }}
        />
      )}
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
            <InzoiBangkokWorld3D
              key="city-room"
              appearance={state.appearance}
              playerName={state.profile.name}
              baht={state.baht}
              lightingMood={lightingMood}
              rainEnabled={rainEnabled}
              simSpeed={simSpeed}
              companionTrust={companionTrust}
              onCompanionAction={handleCompanionAction}
              onPickpocketOutcome={handlePickpocketOutcome}
              onTapPlayer={() => setStudioMode('ingame')}
              onEnterHome={() => enterHomeRoom('house', 'Casa Tropical Moderna')}
              onEnterUniversity={enterUniversityRoom}
              onEnterStore={enterStoreRoom}
              onEnterRestaurant={() => {
                setActiveSheet(null);
                setActiveScene('restaurant');
              }}
              onWantedOutcome={(outcome, fine) => {
                if (outcome === 'arrest') {
                  adjustBaht(-fine, `Multa policial en Bangkok (-${fine} ฿).`, 'warning', { karma: -8, reputation: -6 });
                  setMoodLabel('Arrestado');
                  setMoodColor('#ef4444');
                } else {
                  adjustBaht(0, '¡Escapaste de una persecución policial en Bangkok!', 'gold', { sanuk: 10 });
                  setMoodLabel('Adrenalina');
                  setMoodColor('#f59e0b');
                }
              }}
              onNpcSpend={(amount, note) => {
                adjustBaht(-amount, note, 'positive', { karma: 4, reputation: 3, sanuk: 6 });
              }}
              onOpenMiniMap={() => openMiniMap('bangkok')}
              onMoodChange={(label, color) => {
                setMoodLabel(label);
                setMoodColor(color);
              }}
              onPlayerPosition={(x, z, rotation) => {
                multiplayer.publishPosition(x, z, rotation);
                if (!campaignActive || campaignChoiceOpen) return;
                const near = (px: number, pz: number, radius = 8) => Math.hypot(x - px, z - pz) <= radius;
                if (campaignBeat === 1 && near(4, -12, 9)) {
                  const line = 'Mali: «Niran no desapareció por casualidad. La noche del encargo recibió una llamada antes que nadie. No sé quién lo llamó, pero guardó una nota para ti. Kiet puede explicar el resto».';
                  setCampaignBeat(2);
                  setCampaignLine(line);
                  persistCampaignProgress(2, line);
                } else if (campaignBeat === 2 && near(34, 20, 10)) {
                  const line = 'Kiet: «Han cree que fui yo. Pero aquella noche todos tomamos decisiones y nadie contó la historia completa. Niran intentó detenerlo todo. Si quieres respuestas, habla con Han en Soi 19».';
                  setCampaignBeat(3);
                  setCampaignLine(line);
                  persistCampaignProgress(3, line);
                } else if (campaignBeat === 3 && near(88, 4, 10)) {
                  const line = 'Han: «Ya escuchaste a Mali y a Kiet. No voy a decidir por ti. Queda una parte del dinero y el equipo espera que cumplas lo prometido. ¿Qué clase de líder vas a ser?»';
                  setCampaignBeat(4);
                  setCampaignLine(line);
                  setCampaignChoiceOpen(true);
                  persistCampaignProgress(4, line);
                }
              }}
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
              baht={state.baht}
              hunger={state.needs.hunger}
              onPayAndEat={(totalCost, hungerRelief, energyGain, sanukGain, summary) => {
                adjustBaht(
                  -totalCost,
                  `Comiste en Krua Siam & Café: ${summary}.`,
                  'positive',
                  { energy: energyGain, sanuk: sanukGain },
                  { hunger: -hungerRelief }
                );
                setMoodLabel('Satisfecho');
                setMoodColor('#22c55e');
              }}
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
        ) : activeScene === 'builder' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[#DCEEF2] text-sm font-semibold text-[#0B6E69]">
                Abriendo Estudio de Construcción 3D…
              </div>
            }
          >
            <BuildStudio3D
              lotId={activeLotId}
              baht={state.baht}
              ownedLotIds={ownedLotIds}
              onBuyLot={handleBuyLot}
              onSelectLot={setActiveLotId}
              onExit={() => setActiveScene('city')}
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
            <DollhouseHomeScene3D
              key={`home-room-${homeState.kind}`}
              appearance={state.appearance}
              playerName={state.profile.name}
              lightingMood={lightingMood}
              onExitHome={exitParkRoom}
              onOpenStudio={() => setStudioMode('ingame')}
              onOpenBuilder={() => setActiveScene('builder')}
            />
          </Suspense>
        )}
      </div>

      {/* Full-Screen inZOI-style Character Studio (opened on tap-avatar, wardrobe, header, or new life) */}
      {studioMode !== 'closed' && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#d4beaa] text-sm font-bold text-slate-900">
              Abriendo Estudio 3D de Personaje…
            </div>
          }
        >
          <InzoiCharacterStudio
            appearance={state.appearance}
            baht={state.baht}
            ownedOutfitIds={state.ownedOutfitIds}
            ownedAccessoryIds={state.ownedAccessoryIds}
            displayName={state.profile.name}
            mode={studioMode}
            onSaveAppearance={(next) => updateAppearance(next)}
            onBuyOrEquipOutfit={buyOrEquipOutfit}
            onBuyOrEquipAccessory={buyOrEquipAccessory}
            onClose={() => setStudioMode('closed')}
          />
        </Suspense>
      )}

      {/* Properties, Rent & Resale Market */}
      <Suspense fallback={null}>
        <PropertiesMarketSheet
          open={propertiesOpen}
          baht={state.baht}
          ownedAssetIds={state.ownedAssetIds}
          ownedLots={ownedLotIds}
          rentedLots={rentedLotIds}
          rentedAssetIds={rentedAssetIds}
          onClose={() => setPropertiesOpen(false)}
          onBuyAsset={buyAsset}
          onSellAsset={handleSellAsset}
          onToggleRentAsset={handleToggleRentAsset}
          onBuyLot={handleBuyLot}
          onSellLot={handleSellLot}
          onToggleRentLot={handleToggleRentLot}
          onEnterHome={() => enterHomeRoom('house', 'Casa Tropical Moderna')}
          onOpenLotBuilder={(lotId) => {
            setActiveLotId(lotId);
            setActiveScene('builder');
          }}
        />
      </Suspense>

      {/* Unified minimal inZOI HUD with live character portrait, speed bar, & subtle portrait hint */}
      {studioMode === 'closed' && activeScene !== 'builder' && (
        <InzoiHudShell
          appearance={state.appearance}
          playerName={state.profile.name}
          moodLabel={moodLabel}
          moodColor={moodColor}
          baht={state.baht}
          day={state.day}
          cityLabel={
            activeScene === 'home'
              ? 'Mi Casa (Sin Techo)'
              : activeScene === 'university'
                ? 'Universidad Chula'
                : activeScene === 'store'
                  ? 'Tienda y Autos'
                  : activeScene === 'fairground'
                    ? 'Feria 3D'
                    : activeScene === 'park'
                      ? 'Parque Lumpini'
                      : activeScene === 'restaurant'
                        ? 'Krua Siam'
                        : activeScene === 'regional'
                          ? currentCityMeta.nameEs
                          : 'Bangkok · Siam'
          }
          isHomeScene={activeScene === 'home'}
          lightingMood={lightingMood}
          rainEnabled={rainEnabled}
          ambienceEnabled={ambienceEnabled}
          liveWeather={liveWeather}
          thaiClock={thaiClock}
          simSpeed={simSpeed}
          lifeNeeds={state.needs}
          onChangeSimSpeed={setSimSpeed}
          onAdvanceDay={handleAdvanceDayWithRent}
          onChangeLightingMood={(m) => {
            setAutoWeather(false);
            setLightingMood(m);
          }}
          onToggleRain={() => {
            setAutoWeather(false);
            setRainEnabled((v) => !v);
          }}
          onToggleAmbience={() => setAmbienceEnabled((v) => !v)}
          onOpenMiniMap={() => openMiniMap('bangkok')}
          onOpenStudio={() => setStudioMode('ingame')}
          onOpenHome={() => enterHomeRoom('house', 'Casa Tropical Moderna')}
          onExitHome={exitParkRoom}
          onOpenPhone={() => {
            setPhoneLoaded(true);
            setPhoneOpen(true);
          }}
          onOpenStore={enterStoreRoom}
          onOpenProperties={() => setPropertiesOpen(true)}
          onOpenBuilder={() => setActiveScene('builder')}
          onOpenSocial={() => setActiveSheet('social')}
          onOpenAccount={() => setOnlinePanelOpen(true)}
          onOpenMultiplayer={() => setMultiplayerOpen(true)}
          onOpenUniversity={enterUniversityRoom}
          onOpenPark={enterParkRoom}
          onOpenResources={() => setResourceDownloadsOpen(true)}
          onRest={restAtHome}
          onSleep={sleepAtHome}
        />
      )}

      {campaignActive && campaignLine && (
        <CampaignStoryOverlay
          line={campaignLine}
          choiceOpen={campaignChoiceOpen}
          onChoice={(choice) => {
            const crewTrust = choice === 'honor' ? 75 : 12;
            const line = choice === 'honor'
              ? 'Han guarda silencio unos segundos. Mali asiente y Kiet deja el dinero sobre la mesa. «Cumpliste tu palabra. Seguimos juntos, pero primero encontraremos quién nos traicionó». La confianza del grupo ha crecido.'
              : 'Han aparta la mirada. Mali se marcha sin despedirse y Kiet deja su parte sobre la mesa. «El dinero es tuyo. La confianza no». El grupo se divide y tendrás que afrontar las consecuencias.';
            setCampaignChoiceOpen(false);
            setCampaignBeat(5);
            setCampaignLine(line);
            persistCampaignProgress(5, line, { outcome: choice, crewTrust, completedAt: new Date().toISOString() });
          }}
          onDismiss={() => {
            setCampaignLine('');
            persistCampaignProgress(campaignBeat, '');
          }}
        />
      )}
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
                  onTriggerCinematic={() => {
                    setActiveSheet(null);
                    setActiveScene('city');
                  }}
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
            activeScene={activeScene === 'builder' ? 'city' : activeScene}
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



      {state.pendingEvent && (
        <Suspense fallback={null}>
          <EventModal event={state.pendingEvent} onChoose={resolveEvent} />
        </Suspense>
      )}

      {showNewLife && (
        <Suspense fallback={null}>
          <NewLifeModal
            onClose={() => setShowNewLife(false)}
            onStart={(bgId, customName) => {
              resetLife(bgId, customName);
              setShowNewLife(false);
              setStudioMode('onboarding');
            }}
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
