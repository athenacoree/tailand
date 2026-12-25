import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ArrowLeft,
  Compass,
  GraduationCap,
  Layers,
  MapPin,
  Plane,
  TrainFront,
  X,
} from 'lucide-react';
import {
  BANGKOK_NEIGHBORHOOD_SUMMARIES,
  BangkokNeighborhoodMeta,
  loadNeighborhoodMiniMap,
  NeighborhoodId,
  NeighborhoodPlace,
  PLACE_CATEGORY_META,
} from '../data/bangkokNeighborhoods';
import {
  REGIONAL_CITY_CONFIGS,
  RegionalCityId,
  THAILAND_CITIES,
  ThailandCityId,
} from '../data/thailandCities';
import {
  buildCityMiniMap3D,
  buildThailand3DReliefMap,
  Map3DSceneHandle,
} from '../three/thailandMap3DBuilder';
import type { LiveCityWeather, ThailandClockInfo } from '../services/thaiWeather';
import type { CityBuildingId } from '../types/game';

interface ThailandMap3DModalProps {
  currentCityId: ThailandCityId;
  initialMode?: 'thailand' | 'city';
  initialDistrictId?: NeighborhoodId | null;
  liveWeather?: LiveCityWeather;
  thaiClock?: ThailandClockInfo;
  onClose: () => void;
  onTravelToCity: (cityId: ThailandCityId, mode: 'flight' | 'train') => void;
  onJumpToBangkokBuilding: (buildingId: CityBuildingId) => void;
  onEnterUniversity: () => void;
  onEnterPark: () => void;
  onEnterRestaurant: () => void;
  onEnterStore: () => void;
}

export const ThailandMap3DModal: React.FC<ThailandMap3DModalProps> = ({
  currentCityId,
  initialMode = 'thailand',
  initialDistrictId = null,
  liveWeather,
  thaiClock,
  onClose,
  onTravelToCity,
  onJumpToBangkokBuilding,
  onEnterUniversity,
  onEnterPark,
  onEnterRestaurant,
  onEnterStore,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeHandleRef = useRef<Map3DSceneHandle | null>(null);
  const [viewMode, setViewMode] = useState<'thailand' | 'city'>(initialMode);
  const [selectedCityId, setSelectedCityId] = useState<ThailandCityId>(currentCityId);
  const [selectedDistrictId, setSelectedDistrictId] = useState<NeighborhoodId | null>(initialDistrictId);
  const [districtData, setDistrictData] = useState<BangkokNeighborhoodMeta | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<NeighborhoodPlace | null>(null);
  const [selectedRegionalNote, setSelectedRegionalNote] = useState<string | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const selectedCity = THAILAND_CITIES.find((c) => c.id === selectedCityId) ?? THAILAND_CITIES[0];
  const isAvailable = selectedCity.status === 'active';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (viewMode !== 'city' || selectedCityId !== 'bangkok' || !selectedDistrictId) {
      setDistrictData(null);
      setSelectedPlace(null);
      return;
    }
    let alive = true;
    loadNeighborhoodMiniMap(selectedDistrictId).then((loaded) => {
      if (!alive) return;
      setDistrictData(loaded);
      setSelectedPlace(loaded.places[0] ?? null);
    });
    return () => {
      alive = false;
    };
  }, [viewMode, selectedCityId, selectedDistrictId]);

  // Mount & rebuild the single 3D canvas cleanly inside the modal box
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, Math.max(200, container.clientHeight));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(viewMode === 'thailand' ? '#136078' : '#1E5B70');
    scene.fog = new THREE.Fog(scene.background.getHex(), 36, 86);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(200, container.clientHeight),
      0.5,
      140
    );
    if (viewMode === 'thailand') {
      camera.position.set(1.5, 22, 26);
    } else {
      camera.position.set(0, 14.5, 18.5);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, viewMode === 'thailand' ? 0.5 : 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#6B8F8E', 1.15);
    const sun = new THREE.DirectionalLight('#FFF5E0', 1.75);
    sun.position.set(14, 24, 16);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(hemi, sun);

    const built =
      viewMode === 'thailand'
        ? buildThailand3DReliefMap(selectedCityId)
        : buildCityMiniMap3D(selectedCityId, districtData);
    activeHandleRef.current = built;
    scene.add(built.group);

    // Subtle pointer raycast for tapping 3D pins/buildings right inside the box!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(built.hitPins, true);
      if (hits.length === 0) return;
      const data = hits[0].object.userData;
      if (viewMode === 'thailand' && data.cityId) {
        const cid = data.cityId as ThailandCityId;
        setSelectedCityId(cid);
        setSelectedRegionalNote(null);
        const meta = THAILAND_CITIES.find((c) => c.id === cid);
        if (meta && meta.status === 'active') {
          setViewMode('city');
          setSelectedDistrictId(null);
        }
      } else if (viewMode === 'city') {
        if (data.placeId && districtData) {
          const found = districtData.places.find((p) => p.id === data.placeId);
          if (found) setSelectedPlace(found);
        } else if (data.buildingId) {
          onClose();
          onJumpToBangkokBuilding(data.buildingId as CityBuildingId);
        } else if (data.regionalBuildingId && selectedCityId in REGIONAL_CITY_CONFIGS) {
          const cfg = REGIONAL_CITY_CONFIGS[selectedCityId as RegionalCityId];
          const b = cfg.buildings.find((item) => item.id === data.regionalBuildingId);
          if (b) setSelectedRegionalNote(`${b.name} (${b.thaiName}): ${b.note}`);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(100, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let alive = true;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      built.animate(elapsed, delta);
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }
    tick();

    return () => {
      alive = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      built.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      activeHandleRef.current = null;
    };
  }, [viewMode, selectedCityId, districtData, onClose, onJumpToBangkokBuilding]);

  const handleOpenPlace = (pl: NeighborhoodPlace) => {
    onClose();
    if (pl.sceneTarget === 'university') onEnterUniversity();
    else if (pl.sceneTarget === 'park') onEnterPark();
    else if (pl.sceneTarget === 'restaurant') onEnterRestaurant();
    else if (pl.sceneTarget === 'store') onEnterStore();
    else if (pl.buildingId) onJumpToBangkokBuilding(pl.buildingId);
    else if (currentCityId !== 'bangkok') onTravelToCity('bangkok', 'flight');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/60 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      {/* Floating standalone map card — ONLY the crisp 3D map with sleek translucent pills */}
      <div
        role="dialog"
        aria-label="Mapa 3D interactivo de Tailandia"
        className="anim-sheet relative flex h-[min(86dvh,700px)] w-full max-w-4xl flex-col overflow-hidden rounded-[32px] shadow-[0_32px_90px_rgba(0,0,0,0.55)] ring-1 ring-white/25"
        style={{ background: '#136078' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full-bleed 3D Map Canvas */}
        <div className="relative h-full w-full flex-1">
          {webglFailed ? (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm font-semibold text-white">
              Tu navegador no pudo abrir el visor 3D del mapa. Usa los botones de abajo para viajar.
            </div>
          ) : (
            <div ref={mountRef} className="h-full w-full touch-none" />
          )}

          {/* Floating top bar (minimal translucent pills over the map) */}
          <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex min-w-0 items-center gap-2">
              {viewMode === 'city' ? (
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('thailand');
                    setSelectedDistrictId(null);
                    setSelectedRegionalNote(null);
                  }}
                  className="tap-spring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[11px] font-bold text-slate-900 shadow-lg"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Tailandia</span>
                </button>
              ) : (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-950/65 px-3.5 text-[11px] font-bold text-white ring-1 ring-white/20">
                  <Compass className="h-3.5 w-3.5 text-teal-300" />
                  <span>Tailandia 3D</span>
                </span>
              )}

              {liveWeather && thaiClock && (
                <span className="hidden items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1.5 text-[10.5px] font-semibold text-white ring-1 ring-white/20 sm:inline-flex">
                  <span>{liveWeather.temperatureC}°C</span>
                  <span className="text-white/40">·</span>
                  <span>{thaiClock.formattedTime} TH</span>
                </span>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full bg-slate-950/60 px-3 py-1.5 text-[10px] font-bold text-white ring-1 ring-white/15 sm:flex">
                {viewMode === 'thailand' ? (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Activa
                    </span>
                    <span className="inline-flex items-center gap-1 text-white/70">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      Próxima
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-teal-300" />
                    {selectedCity.nameEs} · {selectedCity.airportCode}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar mapa 3D"
                className="tap-spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-lg hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Sleek Floating Bottom Action Overlay */}
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-col gap-2">
          {/* Quick City Dots Strip */}
          <div className="pointer-events-auto no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {THAILAND_CITIES.map((city) => {
              const active = city.status === 'active';
              const selected = city.id === selectedCityId;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    setSelectedCityId(city.id);
                    setSelectedDistrictId(null);
                    setSelectedRegionalNote(null);
                    if (active) setViewMode('city');
                    else setViewMode('thailand');
                  }}
                  className={`tap-spring inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold whitespace-nowrap shadow-md transition-colors ${
                    selected
                      ? active
                        ? 'bg-[#0B6E69] text-white ring-1 ring-white/50'
                        : 'bg-slate-800 text-white'
                      : 'bg-white/95 text-slate-800 hover:bg-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: active
                        ? selected
                          ? '#FFFFFF'
                          : city.id === 'bangkok'
                            ? '#0B6E69'
                            : city.accentHex
                        : '#94A3B8',
                    }}
                  />
                  <span>{city.nameEs}</span>
                </button>
              );
            })}
          </div>

          {/* Bangkok 3D Neighborhood switcher inside the floating overlay */}
          {viewMode === 'city' && selectedCityId === 'bangkok' && (
            <div className="pointer-events-auto space-y-1.5 rounded-2xl bg-white/95 p-2.5 shadow-xl">
              <div className="flex items-center justify-between px-0.5">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-700">
                  <Layers className="h-3.5 w-3.5 text-[#0B6E69]" />
                  <span>Barrios reales en 3D</span>
                </span>
                {selectedDistrictId && (
                  <button
                    type="button"
                    onClick={() => setSelectedDistrictId(null)}
                    className="text-[10px] font-bold text-[#0B6E69]"
                  >
                    Ver todo Bangkok
                  </button>
                )}
              </div>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                {BANGKOK_NEIGHBORHOOD_SUMMARIES.map((nb) => {
                  const act = selectedDistrictId === nb.id;
                  return (
                    <button
                      key={nb.id}
                      type="button"
                      onClick={() => setSelectedDistrictId(nb.id)}
                      className={`tap-spring shrink-0 rounded-xl px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${
                        act
                          ? 'bg-[#0B6E69] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {nb.nameEs}
                    </button>
                  );
                })}
              </div>
              {selectedPlace && (
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <div className="min-w-0">
                    <span
                      className="inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                      style={{ backgroundColor: PLACE_CATEGORY_META[selectedPlace.category].color }}
                    >
                      {PLACE_CATEGORY_META[selectedPlace.category].label}
                    </span>
                    <div className="truncate text-xs font-bold text-slate-900">{selectedPlace.name}</div>
                    <div className="truncate text-[10px] text-slate-500">{selectedPlace.note}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenPlace(selectedPlace)}
                    className="tap-spring shrink-0 rounded-xl bg-[#0B6E69] px-3 py-1.5 text-[10.5px] font-bold text-white"
                  >
                    Ir
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Selected regional building info note */}
          {selectedRegionalNote && (
            <div className="pointer-events-auto rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-[11px] font-medium text-amber-900 shadow-lg">
              {selectedRegionalNote}
            </div>
          )}

          {/* Selected City Action Pill */}
          <div className="pointer-events-auto rounded-2xl bg-white/95 p-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2">
                  <h3 className="text-sm font-bold text-slate-900">{selectedCity.nameEs}</h3>
                  <span className="text-xs font-medium text-slate-500">{selectedCity.thaiName}</span>
                </div>
                <p className="text-[10.5px] font-semibold text-slate-500">
                  {selectedCity.districtFocus} · {selectedCity.coordinates}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  isAvailable ? 'bg-[#0B6E69] text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {currentCityId === selectedCity.id
                  ? 'Estás aquí'
                  : isAvailable
                    ? 'Disponible'
                    : 'Próximamente'}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-600">{selectedCity.summary}</p>

            {isAvailable ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {currentCityId !== selectedCity.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTravelToCity(selectedCity.id, 'flight');
                      }}
                      className="tap-spring inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#095955]"
                    >
                      <Plane className="h-3.5 w-3.5" />
                      <span>
                        Vuelo ({selectedCity.airportCode} · {selectedCity.flightMinutes || 45} min)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTravelToCity(selectedCity.id, 'train');
                      }}
                      className="tap-spring inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white hover:bg-slate-800"
                    >
                      <TrainFront className="h-3.5 w-3.5" />
                      <span>Tren ({selectedCity.distanceKmFromBkk || 82} km)</span>
                    </button>
                  </>
                ) : selectedCity.id === 'bangkok' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewMode('city')}
                      className="tap-spring inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] px-3 py-2 text-[11px] font-bold text-white"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Ver maqueta 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEnterUniversity();
                      }}
                      className="tap-spring inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#DE5B8D] px-3 py-2 text-[11px] font-bold text-white"
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>Chula Univ. 3D</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="tap-spring w-full rounded-xl bg-[#0B6E69] py-2 text-[11px] font-bold text-white"
                  >
                    Seguir explorando {selectedCity.nameEs}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-2.5 rounded-xl bg-slate-100 px-3 py-2 text-center text-[10.5px] font-medium text-slate-600">
                Próximamente disponible en 3D. Puedes visitar ahora Bangkok, Chiang Mai, Ayutthaya, Phuket y Khon Kaen.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThailandMap3DModal;
