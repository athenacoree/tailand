import React, { useState } from 'react';
import { ASSETS, STREET_FOODS, TEMPLE_OFFERINGS } from '../data/catalog';
import { getRegionById, REGIONS } from '../data/regions';
import { formatBaht } from '../hooks/useGameStore';
import { GameState, RegionId } from '../types/game';

interface CityViewProps {
  state: GameState;
  initialSection?: 'districts' | 'food' | 'temple' | 'assets';
  onTravel: (regionId: RegionId) => void;
  onEat: (foodId: string) => void;
  onOffering: (offeringId: string) => void;
  onBuyAsset: (assetId: string) => void;
}

type CitySection = 'districts' | 'food' | 'temple' | 'assets';

export const CityView: React.FC<CityViewProps> = ({
  state,
  initialSection = 'districts',
  onTravel,
  onEat,
  onOffering,
  onBuyAsset,
}) => {
  const [section, setSection] = useState<CitySection>(initialSection);
  const currentRegion = getRegionById(state.currentRegion);
  const scooterOwned = state.ownedAssetIds.includes('veh_scooter');
  const suvOwned = state.ownedAssetIds.includes('veh_suv');
  const discount = suvOwned ? 0.5 : scooterOwned ? 0.72 : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Ciudad y cultura
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Actualmente en {currentRegion.name} · {currentRegion.landmark}
          </p>
        </div>

        {/* Interactive segmented filter control */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl bg-white/65 p-1 ring-1 ring-slate-900/5">
          {[
            { id: 'districts', label: 'Distritos' },
            { id: 'food', label: 'Comida' },
            { id: 'temple', label: 'Templos' },
            { id: 'assets', label: 'Bienes' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as CitySection)}
              className={`tap-spring min-h-[38px] rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap ${
                section === tab.id
                  ? 'bg-[#0B6E69] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'districts' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {REGIONS.map((reg) => {
            const isHere = reg.id === state.currentRegion;
            const travelCost = Math.round(reg.travelCostFromCapital * discount);
            return (
              <article
                key={reg.id}
                className="surface-card flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative h-36 w-full bg-gradient-to-br from-[#0B6E69] to-[#1D3557]">
                  <img
                    src={reg.imageUrl}
                    alt={reg.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                    <div>
                      <h3 className="text-base font-semibold">{reg.name}</h3>
                      <p className="text-xs text-white/80">{reg.zoneLabel}</p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-white/95">
                      {reg.airportCode}
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-xs leading-relaxed text-slate-600">{reg.description}</p>
                    <div className="mt-3 text-xs text-slate-500">
                      Ingresos ×{reg.incomeMultiplier.toFixed(2)} · Costo ×{reg.costMultiplier.toFixed(2)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isHere}
                    onClick={() => onTravel(reg.id)}
                    className={`tap-spring mt-4 h-11 w-full rounded-2xl text-xs font-semibold ${
                      isHere
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-[#0B6E69] text-white hover:bg-[#095955]'
                    }`}
                  >
                    {isHere ? 'Ubicación actual' : `Trasladarse · ${formatBaht(travelCost)}`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {section === 'food' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STREET_FOODS.map((food) => {
            const price = Math.max(25, Math.round(food.price * currentRegion.costMultiplier));
            return (
              <div
                key={food.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="text-xs text-slate-500">{food.origin}</div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{food.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{food.note}</p>
                  <div className="font-mono-num mt-3 text-xs text-[#0B6E69]">
                    +{food.energy} energía · +{food.sanuk} ánimo · +{food.health} salud
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEat(food.id)}
                  className="tap-spring mt-4 h-11 w-full rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#095955]"
                >
                  Pedir · {formatBaht(price)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {section === 'temple' && (
        <div className="grid gap-4 md:grid-cols-3">
          {TEMPLE_OFFERINGS.map((off) => (
            <div
              key={off.id}
              className="surface-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900">{off.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {off.description}
                </p>
                <div className="font-mono-num mt-3 text-xs font-medium text-[#A87012]">
                  +{off.karma} karma · +{off.sanuk} ánimo · +{off.reputation} reputación
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOffering(off.id)}
                className="tap-spring mt-5 h-11 w-full rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#095955]"
              >
                {off.cost === 0 ? 'Realizar gratis' : `Ofrecer · ${formatBaht(off.cost)}`}
              </button>
            </div>
          ))}
        </div>
      )}

      {section === 'assets' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ASSETS.map((asset) => {
            const owned = state.ownedAssetIds.includes(asset.id);
            return (
              <div
                key={asset.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {asset.kind === 'vehicle' ? 'Transporte' : 'Propiedad'} · {asset.locationHint}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{asset.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600">{asset.dailyBonusLabel}</p>
                  <div className="font-mono-num mt-3 text-xs font-semibold text-slate-900">
                    +{asset.reputationGain} reputación
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned}
                  onClick={() => onBuyAsset(asset.id)}
                  className={`tap-spring mt-4 h-11 w-full rounded-2xl text-xs font-semibold ${
                    owned
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-[#0B6E69] text-white hover:bg-[#095955]'
                  }`}
                >
                  {owned ? 'En tu propiedad' : `Adquirir · ${formatBaht(asset.price)}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
