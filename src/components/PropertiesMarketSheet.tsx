import React, { useMemo, useState } from 'react';
import {
  Building2,
  Car,
  Check,
  Coins,
  DoorOpen,
  Hammer,
  Home,
  KeyRound,
  MapPin,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/catalog';
import { formatBaht } from '../hooks/useGameStore';
import { PURCHASABLE_LOTS } from '../three/buildStudioCatalog';

interface PropertiesMarketSheetProps {
  open: boolean;
  baht: number;
  ownedAssetIds: string[];
  ownedLots: string[];
  rentedLots: string[];
  rentedAssetIds: string[];
  onClose: () => void;
  onBuyAsset: (assetId: string) => void;
  onSellAsset: (assetId: string) => void;
  onToggleRentAsset: (assetId: string) => void;
  onBuyLot: (lotId: string, price: number) => void;
  onSellLot: (lotId: string, refund: number) => void;
  onToggleRentLot: (lotId: string) => void;
  onEnterHome: () => void;
  onOpenLotBuilder: (lotId: string) => void;
}

type MarketTab = 'mine' | 'houses' | 'lots' | 'vehicles';

export const PropertiesMarketSheet: React.FC<PropertiesMarketSheetProps> = ({
  open,
  baht,
  ownedAssetIds,
  ownedLots,
  rentedLots,
  rentedAssetIds,
  onClose,
  onBuyAsset,
  onSellAsset,
  onToggleRentAsset,
  onBuyLot,
  onSellLot,
  onToggleRentLot,
  onEnterHome,
  onOpenLotBuilder,
}) => {
  const [tab, setTab] = useState<MarketTab>('houses');

  const houses = useMemo(() => ASSETS.filter((a) => a.kind === 'property'), []);
  const vehicles = useMemo(() => ASSETS.filter((a) => a.kind === 'vehicle'), []);

  const totalDailyRent = useMemo(() => {
    const assetRent = rentedAssetIds.reduce((sum, id) => {
      const a = ASSETS.find((item) => item.id === id);
      if (!a) return sum;
      return sum + Math.max(450, Math.round(a.price * 0.04));
    }, 0);
    const lotRent = rentedLots.reduce((sum, id) => {
      const l = PURCHASABLE_LOTS.find((item) => item.id === id);
      if (!l) return sum;
      return sum + Math.max(380, Math.round(l.price * 0.035));
    }, 0);
    return assetRent + lotRent;
  }, [rentedAssetIds, rentedLots]);

  const ownedPortfolioValue = useMemo(() => {
    const aVal = ownedAssetIds.reduce((sum, id) => {
      const a = ASSETS.find((item) => item.id === id);
      return sum + (a?.price ?? 0);
    }, 0);
    const lVal = ownedLots.reduce((sum, id) => {
      const l = PURCHASABLE_LOTS.find((item) => item.id === id);
      return sum + (l?.price ?? 0);
    }, 0);
    return aVal + lVal;
  }, [ownedAssetIds, ownedLots]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[72] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-label="Propiedades, alquileres y ventas"
    >
      <div className="sheet-shell anim-sheet flex max-h-[90dvh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-900/8 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="bubble-pill-primary flex h-11 w-11 items-center justify-center rounded-2xl">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Propiedades y Mercado
              </h2>
              <p className="text-xs font-medium text-slate-600">
                Compra, vende, alquila por ingresos diarios o construye en 3D
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar propiedades"
            className="bubble-pill flex h-10 w-10 items-center justify-center rounded-full text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5 border-b border-slate-900/6 bg-white/45 px-5 py-3">
          <div className="rounded-2xl bg-white/85 px-3 py-2 ring-1 ring-slate-900/6">
            <div className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              <Coins className="h-3 w-3 text-[#C88A1E]" /> Disponible
            </div>
            <div className="font-mono-num mt-0.5 text-sm font-extrabold text-slate-900">
              {formatBaht(baht)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 px-3 py-2 ring-1 ring-slate-900/6">
            <div className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              <TrendingUp className="h-3 w-3 text-[#0B6E69]" /> Renta / día
            </div>
            <div className="font-mono-num mt-0.5 text-sm font-extrabold text-[#0B6E69]">
              +{formatBaht(totalDailyRent)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 px-3 py-2 ring-1 ring-slate-900/6">
            <div className="flex items-center gap-1 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              <Tag className="h-3 w-3 text-[#cb4a7c]" /> Patrimonio
            </div>
            <div className="font-mono-num mt-0.5 text-sm font-extrabold text-slate-900">
              {formatBaht(ownedPortfolioValue)}
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto px-5 pt-3 pb-2 no-scrollbar">
          {([
            { id: 'houses', label: 'Casas y Villas', icon: Home },
            { id: 'lots', label: 'Lotes Bangkok', icon: MapPin },
            { id: 'vehicles', label: 'Vehículos', icon: Car },
            { id: 'mine', label: `Mis Bienes (${ownedAssetIds.filter((id) => ASSETS.some((a) => a.id === id)).length + ownedLots.length})`, icon: KeyRound },
          ] as { id: MarketTab; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`tap-spring flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold whitespace-nowrap ${
                  active ? 'bubble-pill-primary' : 'bubble-pill text-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content Grid */}
        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-2">
          {(tab === 'houses' || tab === 'vehicles') && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(tab === 'houses' ? houses : vehicles).map((item) => {
                const owned = ownedAssetIds.includes(item.id);
                const rented = rentedAssetIds.includes(item.id);
                const resale = Math.round(item.price * 0.78);
                const rentDaily = Math.max(450, Math.round(item.price * 0.04));
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-[24px] bg-white/90 p-4 ring-1 ring-slate-900/6 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900">{item.name}</h3>
                        {owned && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                            <Check className="h-3 w-3" /> {rented ? 'Alquilada' : 'Tuya'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.locationHint} · {item.dailyBonusLabel}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10.5px] font-bold text-slate-600">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5">
                          Compra: <span className="font-mono-num text-slate-900">{formatBaht(item.price)}</span>
                        </span>
                        {item.kind === 'property' && (
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[#0B6E69]">
                            Renta: +{formatBaht(rentDaily)}/día
                          </span>
                        )}
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[#9A6810]">
                          Reventa: {formatBaht(resale)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {!owned ? (
                        <button
                          type="button"
                          onClick={() => onBuyAsset(item.id)}
                          disabled={baht < item.price}
                          className={`tap-spring flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold ${
                            baht >= item.price
                              ? 'bubble-pill-primary'
                              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" /> Comprar {formatBaht(item.price)}
                        </button>
                      ) : (
                        <>
                          {item.kind === 'property' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onEnterHome();
                                }}
                                className="bubble-pill-primary tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold"
                              >
                                <DoorOpen className="h-3.5 w-3.5" /> Entrar
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleRentAsset(item.id)}
                                className={`tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold ${
                                  rented ? 'bubble-pill-gold' : 'bubble-pill text-slate-800'
                                }`}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                {rented ? 'Dejar de alquilar' : 'Alquilar'}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onSellAsset(item.id)}
                            className="bubble-pill-rose tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold"
                          >
                            <Tag className="h-3.5 w-3.5" /> Vender {formatBaht(resale)}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'lots' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {PURCHASABLE_LOTS.map((lot) => {
                const owned = ownedLots.includes(lot.id);
                const rented = rentedLots.includes(lot.id);
                const resale = Math.round(lot.price * 0.8);
                const rentDaily = Math.max(380, Math.round(lot.price * 0.035));
                return (
                  <div
                    key={lot.id}
                    className="flex flex-col justify-between rounded-[24px] bg-white/90 p-4 ring-1 ring-slate-900/6 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">{lot.name}</h3>
                          <p className="text-[11px] font-semibold text-[#0B6E69]">{lot.district}</p>
                        </div>
                        {owned && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                            <Check className="h-3 w-3" /> {rented ? 'En renta' : 'Tuyo'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">
                        Parcela {lot.sizeLabel} lista para diseñar tu casa moderna, café o villa en el Constructor 3D.
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-800">
                          {formatBaht(lot.price)}
                        </span>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[#0B6E69]">
                          Renta +{formatBaht(rentDaily)}/día
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {!owned ? (
                        <button
                          type="button"
                          onClick={() => onBuyLot(lot.id, lot.price)}
                          disabled={baht < lot.price}
                          className={`tap-spring flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold ${
                            baht >= lot.price
                              ? 'bubble-pill-gold'
                              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <MapPin className="h-3.5 w-3.5" /> Comprar Lote
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLotBuilder(lot.id);
                            }}
                            className="bubble-pill-primary tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold"
                          >
                            <Hammer className="h-3.5 w-3.5" /> Construir
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleRentLot(lot.id)}
                            className={`tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold ${
                              rented ? 'bubble-pill-gold' : 'bubble-pill text-slate-800'
                            }`}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            {rented ? 'Alquilado' : 'Alquilar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSellLot(lot.id, resale)}
                            className="bubble-pill-rose tap-spring flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold"
                          >
                            Vender {formatBaht(resale)}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'mine' && (
            <div className="space-y-3">
              {ownedAssetIds.filter((id) => ASSETS.some((a) => a.id === id)).length === 0 &&
              ownedLots.length === 0 ? (
                <div className="rounded-[24px] bg-white/75 p-8 text-center">
                  <Home className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    Aún no has adquirido propiedades ni lotes
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Explora «Casas y Villas» o «Lotes Bangkok» para empezar a invertir y generar alquileres diarios.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {ownedAssetIds
                    .map((id) => ASSETS.find((a) => a.id === id))
                    .filter((a): a is NonNullable<typeof a> => Boolean(a))
                    .map((item) => {
                      const rented = rentedAssetIds.includes(item.id);
                      const resale = Math.round(item.price * 0.78);
                      return (
                        <div key={item.id} className="rounded-[24px] bg-white/90 p-4 ring-1 ring-slate-900/6">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-extrabold text-slate-900">{item.name}</h3>
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {rented ? 'En alquiler' : 'En propiedad'}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.kind === 'property' && (
                              <button
                                type="button"
                                onClick={() => onToggleRentAsset(item.id)}
                                className={`tap-spring h-8 rounded-full px-3 text-[11px] font-bold ${
                                  rented ? 'bubble-pill-gold' : 'bubble-pill'
                                }`}
                              >
                                {rented ? 'Pausar renta' : 'Poner en renta'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onSellAsset(item.id)}
                              className="bubble-pill-rose tap-spring h-8 rounded-full px-3 text-[11px] font-bold"
                            >
                              Vender {formatBaht(resale)}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {ownedLots
                    .map((id) => PURCHASABLE_LOTS.find((l) => l.id === id))
                    .filter((l): l is NonNullable<typeof l> => Boolean(l))
                    .map((lot) => {
                      const rented = rentedLots.includes(lot.id);
                      const resale = Math.round(lot.price * 0.8);
                      return (
                        <div key={lot.id} className="rounded-[24px] bg-white/90 p-4 ring-1 ring-slate-900/6">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-extrabold text-slate-900">{lot.name}</h3>
                              <p className="text-[11px] font-semibold text-[#0B6E69]">{lot.district}</p>
                            </div>
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#9A6810]">
                              {rented ? 'En renta' : 'Lote propio'}
                            </span>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenLotBuilder(lot.id);
                              }}
                              className="bubble-pill-primary tap-spring h-8 rounded-full px-3 text-[11px] font-bold"
                            >
                              Construir 3D
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleRentLot(lot.id)}
                              className={`tap-spring h-8 rounded-full px-3 text-[11px] font-bold ${
                                rented ? 'bubble-pill-gold' : 'bubble-pill'
                              }`}
                            >
                              {rented ? 'Pausar renta' : 'Alquilar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSellLot(lot.id, resale)}
                              className="bubble-pill-rose tap-spring h-8 rounded-full px-3 text-[11px] font-bold"
                            >
                              Vender {formatBaht(resale)}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
