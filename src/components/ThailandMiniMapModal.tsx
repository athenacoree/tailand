import React, { useEffect, useState } from 'react';
import {
  Building2,
  Compass,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Navigation,
  Store,
  Trees,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  BANGKOK_NEIGHBORHOOD_SUMMARIES,
  BangkokNeighborhoodMeta,
  getLoadedNeighborhood,
  loadNeighborhoodMiniMap,
  NeighborhoodId,
  NeighborhoodPlace,
  PLACE_CATEGORY_META,
} from '../data/bangkokNeighborhoods';
import { THAILAND_CITIES, ThailandCityMeta } from '../data/thailandCities';
import type { CityBuildingId } from '../types/game';

export type MiniMapTab = 'thailand' | 'bangkok';

interface ThailandMiniMapModalProps {
  initialTab?: MiniMapTab;
  onClose: () => void;
  onJumpToBuilding: (buildingId: CityBuildingId) => void;
  onEnterUniversity: () => void;
  onEnterPark: () => void;
  onEnterRestaurant: () => void;
  onEnterStore: () => void;
  onExploreCity: () => void;
}

const THAILAND_OUTLINE_PATH =
  'M 126 32 L 146 38 L 160 56 L 164 82 L 184 94 L 222 92 L 266 108 L 298 134 L 308 166 L 296 202 L 272 222 L 234 226 L 204 234 L 194 252 L 192 276 L 210 296 L 224 322 L 214 336 L 196 318 L 176 292 L 162 278 L 146 276 L 130 282 L 122 308 L 114 342 L 126 376 L 138 408 L 146 436 L 158 462 L 178 486 L 202 512 L 192 526 L 172 520 L 148 504 L 128 482 L 106 462 L 94 438 L 96 404 L 94 368 L 98 332 L 104 294 L 100 264 L 84 238 L 80 202 L 70 166 L 56 132 L 62 96 L 80 68 L 102 46 Z';

// Phuket island & Koh Samui subtle geographical shapes
const PHUKET_ISLAND_PATH = 'M 79 434 L 89 432 L 92 448 L 88 460 L 79 456 L 76 444 Z';
const SAMUI_ISLAND_PATH = 'M 152 406 C 158 402 164 408 160 415 C 154 418 148 412 152 406 Z';

export const ThailandMiniMapModal: React.FC<ThailandMiniMapModalProps> = ({
  initialTab = 'thailand',
  onClose,
  onJumpToBuilding,
  onEnterUniversity,
  onEnterPark,
  onEnterRestaurant,
  onEnterStore,
  onExploreCity,
}) => {
  const [tab, setTab] = useState<MiniMapTab>(initialTab);
  const [selectedCityId, setSelectedCityId] = useState<ThailandCityMeta['id']>('bangkok');
  const [selectedDistrictId, setSelectedDistrictId] = useState<NeighborhoodId>('pathum_wan');
  const [districtData, setDistrictData] = useState<BangkokNeighborhoodMeta | null>(() =>
    getLoadedNeighborhood('pathum_wan')
  );
  const [districtLoading, setDistrictLoading] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<NeighborhoodPlace | null>(null);

  const selectedCity =
    THAILAND_CITIES.find((c) => c.id === selectedCityId) ?? THAILAND_CITIES[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (tab !== 'bangkok') return;
    let active = true;
    const cached = getLoadedNeighborhood(selectedDistrictId);
    if (cached) {
      setDistrictData(cached);
      setDistrictLoading(false);
      setSelectedPlace(cached.places[0] ?? null);
      return;
    }
    setDistrictLoading(true);
    setSelectedPlace(null);
    loadNeighborhoodMiniMap(selectedDistrictId).then((loaded) => {
      if (!active) return;
      setDistrictData(loaded);
      setDistrictLoading(false);
      setSelectedPlace(loaded.places[0] ?? null);
    });
    return () => {
      active = false;
    };
  }, [tab, selectedDistrictId]);

  const handleOpenPlaceAction = (place: NeighborhoodPlace) => {
    onClose();
    if (place.sceneTarget === 'university') {
      onEnterUniversity();
      return;
    }
    if (place.sceneTarget === 'park') {
      onEnterPark();
      return;
    }
    if (place.sceneTarget === 'restaurant') {
      onEnterRestaurant();
      return;
    }
    if (place.sceneTarget === 'store') {
      onEnterStore();
      return;
    }
    if (place.buildingId) {
      onJumpToBuilding(place.buildingId);
      return;
    }
    onExploreCity();
  };

  const hasAction = (place: NeighborhoodPlace) =>
    Boolean(place.sceneTarget || place.buildingId);

  const getActionLabel = (place: NeighborhoodPlace) => {
    if (place.sceneTarget === 'university') return 'Entrar a Chula 3D';
    if (place.sceneTarget === 'park') return 'Entrar a Lumpini 3D';
    if (place.sceneTarget === 'restaurant') return 'Entrar a Krua Siam';
    if (place.sceneTarget === 'store') return 'Ir a Tienda y Autos';
    if (place.buildingId) return 'Ir al lugar en 3D';
    return 'Explorar en Bangkok';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-2 pb-16 sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Mini mapa de Tailandia y barrios de Bangkok"
        className="anim-sheet flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl ring-1 ring-slate-900/8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-[#F8FAFB] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#0B6E69] text-white shadow-sm">
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                {tab === 'thailand' ? 'Mapa de Tailandia' : 'Barrios de Bangkok'}
              </h2>
              <p className="truncate text-[11px] text-slate-500">
                {tab === 'thailand'
                  ? 'ประเทศไทย · Solo las ciudades disponibles aparecen en color'
                  : 'กรุงเทพฯ · Mini mapas reales que cargan por barrio'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mini mapa"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-slate-700 hover:bg-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="shrink-0 border-b border-slate-200/70 bg-white px-4 py-2 sm:px-5">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('thailand')}
              className={`tap-spring flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                tab === 'thailand'
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/80'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Tailandia ({THAILAND_CITIES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bangkok')}
              className={`tap-spring flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                tab === 'bangkok'
                  ? 'bg-[#0B6E69] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/80'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Barrios de Bangkok</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-[#F4F8F9] p-3 sm:p-4">
          {tab === 'thailand' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[240px_1fr]">
              {/* Thailand Interactive Dot SVG Map */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-[#E6F4F7] p-2.5 shadow-xs">
                <div className="mb-1 flex w-full items-center justify-between px-1 text-[10px] font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0B6E69] ring-2 ring-white" />
                    Disponible
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8] ring-2 ring-white" />
                    Próximamente
                  </span>
                </div>

                <svg
                  viewBox="0 0 360 560"
                  className="h-[290px] w-full max-w-[230px] sm:h-[360px]"
                  role="img"
                  aria-label="Mapa de Tailandia con puntos por ciudad"
                >
                  {/* Subtle ocean grid */}
                  <defs>
                    <pattern id="seaGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                      <path
                        d="M 36 0 L 0 0 0 36"
                        fill="none"
                        stroke="#CBE6EC"
                        strokeWidth="0.8"
                      />
                    </pattern>
                  </defs>
                  <rect width="360" height="560" rx="18" fill="url(#seaGrid)" />

                  {/* Sea labels */}
                  <text
                    x="222"
                    y="386"
                    fontSize="10"
                    fontWeight="600"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    Golfo de
                  </text>
                  <text
                    x="222"
                    y="399"
                    fontSize="10"
                    fontWeight="600"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    Tailandia
                  </text>
                  <text
                    x="48"
                    y="404"
                    fontSize="9"
                    fontWeight="600"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    Mar de
                  </text>
                  <text
                    x="48"
                    y="416"
                    fontSize="9"
                    fontWeight="600"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    Andamán
                  </text>

                  {/* Thailand Landmass */}
                  <path
                    d={THAILAND_OUTLINE_PATH}
                    fill="#F8FAF5"
                    stroke="#64748B"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d={PHUKET_ISLAND_PATH}
                    fill="#F8FAF5"
                    stroke="#64748B"
                    strokeWidth="1.6"
                  />
                  <path
                    d={SAMUI_ISLAND_PATH}
                    fill="#F8FAF5"
                    stroke="#64748B"
                    strokeWidth="1.2"
                  />

                  {/* Subtle region dividers */}
                  <path
                    d="M 80 156 L 166 156 M 166 156 L 204 228 M 104 294 L 162 294"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />

                  {/* Region labels */}
                  <text x="122" y="136" fontSize="9" fontWeight="700" fill="#94A3B8" textAnchor="middle">
                    NORTE
                  </text>
                  <text x="234" y="142" fontSize="9" fontWeight="700" fill="#94A3B8" textAnchor="middle">
                    ISAN
                  </text>

                  {/* One dot per real city: ONLY active city gets a distinct color (#0B6E69) */}
                  {THAILAND_CITIES.map((city) => {
                    const isActive = city.status === 'active';
                    const isSelected = city.id === selectedCityId;
                    const dotColor = isActive ? '#0B6E69' : '#94A3B8';
                    const labelOnLeft = city.id === 'ayutthaya' || city.id === 'phuket';
                    const labelX = labelOnLeft ? city.mapPos.x - 13 : city.mapPos.x + 13;
                    const labelAnchor = labelOnLeft ? 'end' : 'start';
                    const labelY =
                      city.id === 'krabi'
                        ? city.mapPos.y + 15
                        : city.id === 'bangkok'
                          ? city.mapPos.y + 4
                          : city.mapPos.y + 3;

                    return (
                      <g
                        key={city.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${city.nameEs} (${isActive ? 'Disponible' : 'Próximamente'})`}
                        className="cursor-pointer focus:outline-none"
                        onClick={() => setSelectedCityId(city.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedCityId(city.id);
                          }
                        }}
                      >
                        {/* Active halo only for available cities */}
                        {isActive && (
                          <circle
                            cx={city.mapPos.x}
                            cy={city.mapPos.y}
                            r={16}
                            fill="#0B6E69"
                            fillOpacity="0.18"
                          />
                        )}
                        {isSelected && (
                          <circle
                            cx={city.mapPos.x}
                            cy={city.mapPos.y}
                            r={isActive ? 12 : 10}
                            fill="none"
                            stroke={isActive ? '#0B6E69' : '#475569'}
                            strokeWidth="2"
                          />
                        )}
                        {/* Invisible larger touch target */}
                        <circle cx={city.mapPos.x} cy={city.mapPos.y} r="16" fill="transparent" />
                        {/* The city dot itself */}
                        <circle
                          cx={city.mapPos.x}
                          cy={city.mapPos.y}
                          r={isActive ? 8 : 5.5}
                          fill={dotColor}
                          stroke="#FFFFFF"
                          strokeWidth="2.2"
                        />
                        <text
                          x={city.id === 'krabi' ? city.mapPos.x + 2 : labelX}
                          y={labelY}
                          fontSize={isActive ? '12' : '9.5'}
                          fontWeight={isActive || isSelected ? '800' : '600'}
                          fill={isActive ? '#0F172A' : '#475569'}
                          textAnchor={city.id === 'krabi' ? 'start' : labelAnchor}
                        >
                          {city.nameEs}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Selected City Details Panel */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="text-base font-bold text-slate-900">
                          {selectedCity.nameEs}
                        </h3>
                        <span className="text-xs font-semibold text-slate-500">
                          {selectedCity.thaiName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                        {selectedCity.districtFocus} · {selectedCity.regionLabel}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                        selectedCity.status === 'active'
                          ? 'bg-[#0B6E69] text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {selectedCity.status === 'active' ? 'Disponible' : 'Próximamente'}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {selectedCity.summary}
                  </p>

                  <div className="mt-3 text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                    Lugares reales ({selectedCity.coordinates})
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedCity.keyLandmarks.map((lm) => (
                      <span
                        key={lm}
                        className="rounded-lg bg-slate-100 px-2 py-1 text-[10.5px] font-medium text-slate-700"
                      >
                        {lm}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {selectedCity.status === 'active' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setTab('bangkok')}
                        className="tap-spring flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#095955]"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        <span>Ver mini mapas de barrios y calles</span>
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onExploreCity();
                          }}
                          className="tap-spring flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-[11px] font-bold text-white hover:bg-slate-800"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          <span>Ir a Bangkok 3D</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEnterUniversity();
                          }}
                          className="tap-spring flex items-center justify-center gap-1.5 rounded-xl bg-[#DE5B8D] py-2 text-[11px] font-bold text-white hover:bg-[#C64576]"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          <span>Chula Univ. 3D</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-[11px] font-medium text-slate-600">
                      Esta ciudad está en preparación. Por ahora su punto permanece en gris mientras exploras Bangkok.
                    </div>
                  )}

                  {/* Quick dot list for easy thumb selection on small phones */}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {THAILAND_CITIES.map((c) => {
                      const active = c.status === 'active';
                      const sel = c.id === selectedCityId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCityId(c.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            sel
                              ? active
                                ? 'bg-[#0B6E69] text-white'
                                : 'bg-slate-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              active ? (sel ? 'bg-white' : 'bg-[#0B6E69]') : 'bg-slate-400'
                            }`}
                          />
                          <span>{c.nameEs}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Tab 2: Bangkok Neighborhood Lazy-Loaded Mini-Maps */
            <div className="space-y-3">
              {/* District Selector Strip */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {BANGKOK_NEIGHBORHOOD_SUMMARIES.map((nb) => {
                  const active = nb.id === selectedDistrictId;
                  return (
                    <button
                      key={nb.id}
                      type="button"
                      onClick={() => setSelectedDistrictId(nb.id)}
                      className={`tap-spring shrink-0 rounded-2xl border px-3 py-1.5 text-left transition-colors ${
                        active
                          ? 'border-[#0B6E69] bg-[#0B6E69] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-[11px] font-bold whitespace-nowrap">{nb.nameEs}</div>
                      <div
                        className={`text-[9.5px] whitespace-nowrap ${
                          active ? 'text-white/80' : 'text-slate-500'
                        }`}
                      >
                        {nb.thaiName}
                      </div>
                    </button>
                  );
                })}
              </div>

              {districtLoading || !districtData ? (
                <div className="flex h-[270px] flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-[#0B6E69]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Cargando mini mapa del barrio…</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.15fr_0.85fr]">
                  {/* Street & Place SVG Mini-Map */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#EFF5F2] p-2 shadow-xs">
                    <div className="mb-1.5 flex items-center justify-between px-1">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {districtData.nameEs}{' '}
                          <span className="font-medium text-slate-500">
                            · {districtData.thaiName}
                          </span>
                        </div>
                        <div className="truncate text-[9.5px] font-medium text-slate-500">
                          {districtData.transitLabel}
                        </div>
                      </div>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold text-white"
                        style={{ backgroundColor: districtData.accentHex }}
                      >
                        {districtData.places.length} lugares
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 360 250"
                      className="h-[235px] w-full rounded-xl bg-[#F4F6F0]"
                      role="img"
                      aria-label={`Mini mapa de calles de ${districtData.nameEs}`}
                    >
                      {/* Shaded campus/park/water zones */}
                      {districtData.zones.map((z) => (
                        <g key={z.id}>
                          <rect
                            x={z.x}
                            y={z.y}
                            width={z.w}
                            height={z.h}
                            rx={z.rx ?? 8}
                            fill={z.fill}
                            stroke={z.stroke}
                            strokeWidth="1.2"
                          />
                          <text
                            x={z.x + z.w / 2}
                            y={z.y + z.h / 2 + 3}
                            fontSize="8.2"
                            fontWeight="700"
                            fill="#334155"
                            textAnchor="middle"
                            fillOpacity="0.78"
                          >
                            {z.label}
                          </text>
                        </g>
                      ))}

                      {/* Real street segments */}
                      {districtData.streets.map((s) => (
                        <g key={s.id}>
                          <line
                            x1={s.x1}
                            y1={s.y1}
                            x2={s.x2}
                            y2={s.y2}
                            stroke={
                              s.kind === 'rail'
                                ? '#0B6E69'
                                : s.kind === 'main'
                                  ? '#FFFFFF'
                                  : '#E2E8F0'
                            }
                            strokeWidth={s.kind === 'rail' ? 2.4 : s.kind === 'main' ? 10 : 6}
                            strokeDasharray={s.kind === 'rail' ? '5 4' : undefined}
                            strokeLinecap="round"
                          />
                          {s.kind === 'main' && (
                            <line
                              x1={s.x1}
                              y1={s.y1}
                              x2={s.x2}
                              y2={s.y2}
                              stroke="#CBD5E1"
                              strokeWidth="1"
                              strokeDasharray="6 6"
                            />
                          )}
                          {s.labelX !== undefined && s.labelY !== undefined && (
                            <text
                              x={s.labelX}
                              y={s.labelY}
                              fontSize="7.6"
                              fontWeight="700"
                              fill="#475569"
                              textAnchor="middle"
                              transform={
                                s.labelRotate
                                  ? `rotate(${s.labelRotate} ${s.labelX} ${s.labelY})`
                                  : undefined
                              }
                            >
                              {s.name}
                            </text>
                          )}
                        </g>
                      ))}

                      {/* Interactive place pins */}
                      {districtData.places.map((pl) => {
                        const cat = PLACE_CATEGORY_META[pl.category];
                        const isSel = selectedPlace?.id === pl.id;
                        return (
                          <g
                            key={pl.id}
                            role="button"
                            tabIndex={0}
                            aria-label={pl.name}
                            className="cursor-pointer focus:outline-none"
                            onClick={() => setSelectedPlace(pl)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedPlace(pl);
                              }
                            }}
                          >
                            <circle cx={pl.x} cy={pl.y} r="13" fill="transparent" />
                            {isSel && (
                              <circle
                                cx={pl.x}
                                cy={pl.y}
                                r="11"
                                fill={cat.color}
                                fillOpacity="0.22"
                                stroke={cat.color}
                                strokeWidth="1.8"
                              />
                            )}
                            <circle
                              cx={pl.x}
                              cy={pl.y}
                              r={isSel ? 7 : 5.5}
                              fill={cat.color}
                              stroke="#FFFFFF"
                              strokeWidth="1.8"
                            />
                          </g>
                        );
                      })}
                    </svg>

                    <p className="mt-1.5 px-1 text-[10.5px] leading-snug text-slate-600">
                      {districtData.summary}
                    </p>
                  </div>

                  {/* Selected Place Detail + Directory List */}
                  <div className="flex flex-col gap-2">
                    {selectedPlace && (
                      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span
                              className="inline-block rounded-full px-2 py-0.5 text-[9.5px] font-bold text-white"
                              style={{
                                backgroundColor:
                                  PLACE_CATEGORY_META[selectedPlace.category].color,
                              }}
                            >
                              {PLACE_CATEGORY_META[selectedPlace.category].label}
                            </span>
                            <h4 className="mt-1 text-sm font-bold leading-tight text-slate-900">
                              {selectedPlace.name}
                            </h4>
                            <p className="text-[10.5px] font-medium text-slate-500">
                              {selectedPlace.thaiName} · {selectedPlace.street}
                            </p>
                          </div>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                          {selectedPlace.note}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenPlaceAction(selectedPlace)}
                          className="tap-spring mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] py-2 text-[11px] font-bold text-white hover:bg-[#095955]"
                        >
                          {selectedPlace.sceneTarget === 'university' ? (
                            <GraduationCap className="h-3.5 w-3.5" />
                          ) : selectedPlace.sceneTarget === 'park' ? (
                            <Trees className="h-3.5 w-3.5" />
                          ) : selectedPlace.sceneTarget === 'restaurant' ? (
                            <UtensilsCrossed className="h-3.5 w-3.5" />
                          ) : selectedPlace.sceneTarget === 'store' ? (
                            <Store className="h-3.5 w-3.5" />
                          ) : (
                            <Building2 className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {hasAction(selectedPlace)
                              ? getActionLabel(selectedPlace)
                              : 'Ver en Bangkok 3D'}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Compact scrollable directory of places in this neighborhood */}
                    <div className="max-h-[168px] space-y-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                      {districtData.places.map((pl) => {
                        const cat = PLACE_CATEGORY_META[pl.category];
                        const isSel = selectedPlace?.id === pl.id;
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => setSelectedPlace(pl)}
                            className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors ${
                              isSel ? 'bg-slate-100 ring-1 ring-slate-300' : 'hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-bold text-slate-900">
                                {pl.name}
                              </span>
                              <span className="block truncate text-[9.5px] text-slate-500">
                                {pl.street}
                              </span>
                            </span>
                            <span className="shrink-0 text-[9px] font-semibold text-slate-400">
                              {cat.short}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
