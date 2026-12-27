import { useCallback, useEffect, useState } from 'react';
import { getValidSession, gameRest, signUpWithPassword, signInWithPassword } from '../services/supabaseAuth';
import { saveGameToCloud } from '../services/supabaseSync';
import { COURIER_JOBS, DUTY_FREE_ITEMS, getAirportByCode } from '../data/airports';
import {
  ASSETS,
  BUSINESSES,
  DEGREES,
  HUSTLE_OPTIONS,
  JOBS,
  STREET_FOODS,
  TEMPLE_OFFERINGS,
} from '../data/catalog';
import { getSeasonForMonth, pickRandomEvent } from '../data/events';
import {
  FAMILY_SENDERS,
  FIRST_NAMES,
  LAST_NAMES,
  randomPick,
  STARTING_BACKGROUNDS,
  STREET_ADDRESSES,
} from '../data/names';
import { LocalActivityItem } from '../data/localCatalog';
import { getRegionById } from '../data/regions';
import { StoreCatalogItem } from '../data/storeCatalog';
import { ACCESSORIES, OUTFITS, SHORT_COURSES } from '../data/worldMeta';
import {
  CharacterAppearance,
  ContactPerson,
  DockPreferences,
  DutyFreeItem,
  FairgroundSpotMeta,
  FlightRoute,
  GameState,
  LifeEventChoice,
  LogEntry,
  ParkSpotMeta,
  RegionId,
  Stats,
} from '../types/game';

const STORAGE_KEY = 'sw_life_state_v1';
const SCHEMA_VERSION = 1;

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function formatBaht(value: number): string {
  return `${Math.round(value).toLocaleString('es-ES')} ฿`;
}

function applyStatDelta(stats: Stats, delta: Partial<Stats>): Stats {
  return {
    health: clamp(stats.health + (delta.health ?? 0)),
    energy: clamp(stats.energy + (delta.energy ?? 0)),
    sanuk: clamp(stats.sanuk + (delta.sanuk ?? 0)),
    karma: clamp(stats.karma + (delta.karma ?? 0)),
    reputation: clamp(stats.reputation + (delta.reputation ?? 0)),
  };
}

function createInitialContacts(senderName: string, senderCity: string): ContactPerson[] {
  return [
    {
      id: 'c_family',
      name: senderName,
      role: 'familia',
      city: senderCity,
      affinity: 82,
      note: 'Envía apoyo periódico por transferencia familiar.',
      sendsRemittance: true,
    },
    {
      id: 'c_friend',
      name: 'Kanya Wattana',
      role: 'amistad',
      city: 'Bangkok',
      affinity: 54,
      note: 'Conoce los mejores puestos nocturnos y mercados.',
    },
    {
      id: 'c_partner',
      name: 'Arthit Srisuk',
      role: 'pareja',
      city: 'Chiang Mai',
      affinity: 42,
      note: 'Fotógrafo de viajes con espíritu tranquilo.',
    },
    {
      id: 'c_mentor',
      name: 'Suda Chaiyaporn',
      role: 'mentor',
      city: 'Suvarnabhumi',
      affinity: 38,
      note: 'Coordina operaciones turísticas y vuelos regionales.',
    },
  ];
}

export function createNewGame(
  backgroundId?: string,
  customName?: string,
  prevDockPrefs?: DockPreferences
): GameState {
  const bg =
    STARTING_BACKGROUNDS.find((b) => b.id === backgroundId) ??
    randomPick(STARTING_BACKGROUNDS);
  const fullName =
    customName && customName.trim().length >= 2
      ? customName.trim()
      : `${randomPick(FIRST_NAMES)} ${randomPick(LAST_NAMES)}`;
  const region = getRegionById(bg.startingRegion);
  const address = randomPick(STREET_ADDRESSES[region.id]);
  const sender = randomPick(FAMILY_SENDERS);
  const now = Date.now();

  const initialLog: LogEntry = {
    id: makeId('log'),
    day: 1,
    text: `Comienzas tu vida en ${region.name} (${address}) como parte de «${bg.title}».`,
    deltaLabel: formatBaht(bg.startingBaht),
    tone: 'gold',
  };

  return {
    version: SCHEMA_VERSION,
    createdAt: now,
    day: 1,
    monthIndex: 3,
    hour: 9,
    baht: bg.startingBaht,
    savingsBaht: 2500,
    stats: { ...bg.stats },
    needs: { hunger: 22, sleep: 18, fatigue: 8, motivation: 72 },
    profile: {
      name: fullName,
      age: 21 + Math.floor(Math.random() * 8),
      hometown: region.id,
      address,
      backgroundTitle: bg.title,
      passportStamps: [region.airportCode],
      hasWorkPermit: false,
      hasHealthInsurance: false,
      familySender: sender.name,
      familySenderCity: sender.city,
    },
    appearance: {
      gender: Math.random() < 0.5 ? 'female' : 'male',
      skinColor: '#DFAC82',
      hairColor: '#1E212B',
      outfitId: bg.id === 'island_dreamer' ? 'out_island' : 'out_casual',
      accessoryId: 'acc_none',
    },
    ownedOutfitIds: ['out_casual', ...(bg.id === 'island_dreamer' ? ['out_island'] : [])],
    ownedAccessoryIds: ['acc_none'],
    completedCourseIds: [],
    currentRegion: region.id,
    currentAirport: region.airportCode,
    currentJobId: bg.startingJobId,
    studyingDegreeId: null,
    studyProgressDays: 0,
    completedDegrees: [],
    ownedBusinessIds: [],
    ownedAssetIds: [],
    inventoryIds: [],
    contacts: createInitialContacts(sender.name, sender.city),
    partnerId: null,
    adoptedCount: 0,
    lastRemittanceAt: now - 35_000,
    remittanceAmount: bg.remittanceAmount,
    remittanceIntervalSec: 45,
    legalCooldownDays: 0,
    daysWorkedToday: 0,
    ateToday: 0,
    pendingEvent: null,
    activeFlight: null,
    lastCourierDay: 0,
    logs: [initialLog],
    dockPrefs: prevDockPrefs ?? {
      position: 'bottom',
      tabOrder: ['world', 'home', 'career', 'social'],
      quickActionId: 'eat',
      compactLabels: true,
    },
  };
}

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createNewGame();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.baht !== 'number' || !parsed.profile) {
      return createNewGame();
    }
    const DEFAULT_TAB_ORDER: GameState['dockPrefs']['tabOrder'] = [
      'world',
      'home',
      'career',
      'social',
    ];
    const validSet = new Set<string>(DEFAULT_TAB_ORDER);
    const mappedOrder = Array.isArray(parsed.dockPrefs?.tabOrder)
      ? parsed.dockPrefs.tabOrder
          .map((t) => ((t as string) === 'city' ? 'world' : (t as string)))
          .filter((t) => validSet.has(t))
      : [];
    const validOrder: GameState['dockPrefs']['tabOrder'] =
      mappedOrder.length === 4
        ? (mappedOrder as GameState['dockPrefs']['tabOrder'])
        : DEFAULT_TAB_ORDER;

    return {
      ...parsed,
      savingsBaht: typeof parsed.savingsBaht === 'number' ? parsed.savingsBaht : 0,
      needs: {
        hunger: clamp(parsed.needs?.hunger ?? 22),
        sleep: clamp(parsed.needs?.sleep ?? 18),
        fatigue: clamp(parsed.needs?.fatigue ?? 8),
        motivation: clamp(parsed.needs?.motivation ?? 72),
      },
      profile: {
        ...parsed.profile,
        hasHealthInsurance: parsed.profile.hasHealthInsurance ?? false,
      },
      appearance: parsed.appearance ?? {
        gender: 'neutral',
        skinColor: '#DFAC82',
        hairColor: '#1E212B',
        outfitId: 'out_casual',
        accessoryId: 'acc_none',
      },
      ownedOutfitIds: Array.isArray(parsed.ownedOutfitIds) ? parsed.ownedOutfitIds : ['out_casual'],
      ownedAccessoryIds: Array.isArray(parsed.ownedAccessoryIds)
        ? parsed.ownedAccessoryIds
        : ['acc_none'],
      completedCourseIds: Array.isArray(parsed.completedCourseIds)
        ? parsed.completedCourseIds
        : [],
      dockPrefs: {
        position: parsed.dockPrefs?.position ?? 'bottom',
        tabOrder: validOrder,
        quickActionId:
          (parsed.dockPrefs?.quickActionId as string) === 'flight'
            ? 'eat'
            : (parsed.dockPrefs?.quickActionId ?? 'eat'),
        compactLabels: parsed.dockPrefs?.compactLabels ?? true,
      },
    };
  } catch {
    return createNewGame();
  }
}

export interface FeedbackNotice {
  id: string;
  text: string;
  tone: 'neutral' | 'positive' | 'warning' | 'gold';
}

export function useGameStore() {
  const [state, setState] = useState<GameState>(() => loadState());
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Instant local persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues gracefully
    }
  }, [state]);

  // Lightweight 1s ticker only for remittance countdown & active flight arrival
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const flash = useCallback((text: string, tone: FeedbackNotice['tone'] = 'neutral') => {
    setNotice({ id: makeId('ntc'), text, tone });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const appendLog = (
    logs: LogEntry[],
    day: number,
    text: string,
    deltaLabel?: string,
    tone: LogEntry['tone'] = 'neutral'
  ): LogEntry[] => {
    return [{ id: makeId('log'), day, text, deltaLabel, tone }, ...logs].slice(0, 28);
  };

  // Auto-complete flight when timer finishes
  useEffect(() => {
    if (!state.activeFlight) return;
    const elapsed = nowMs - state.activeFlight.startedAt;
    if (elapsed < state.activeFlight.durationMs) return;

    const flight = state.activeFlight;
    const destAirport = getAirportByCode(flight.route.to);

    setState((prev) => {
      if (!prev.activeFlight) return prev;
      const stamps = prev.profile.passportStamps.includes(destAirport.code)
        ? prev.profile.passportStamps
        : [...prev.profile.passportStamps, destAirport.code];
      const nextRegion = destAirport.regionId ?? prev.currentRegion;
      const nextAirport = destAirport.isDomestic ? destAirport.code : prev.currentAirport;

      return {
        ...prev,
        activeFlight: null,
        currentRegion: nextRegion,
        currentAirport: nextAirport,
        hour: Math.min(23, prev.hour + (flight.route.isInternational ? 4 : 2)),
        stats: applyStatDelta(prev.stats, {
          sanuk: flight.route.sanukGain,
          reputation: flight.route.reputationGain,
          energy: -flight.route.energyCost,
        }),
        profile: {
          ...prev.profile,
          passportStamps: stamps,
        },
        logs: appendLog(
          prev.logs,
          prev.day,
          `Aterrizaste en ${destAirport.name} (${destAirport.code}) · vuelo ${flight.route.flightCode}.`,
          `+${flight.route.reputationGain} rep`,
          'positive'
        ),
      };
    });
    flash(`Bienvenido a ${destAirport.name} (${destAirport.code})`, 'positive');
  }, [nowMs, state.activeFlight, flash]);

  const remittanceReadyInSec = Math.max(
    0,
    Math.ceil(
      (state.lastRemittanceAt + state.remittanceIntervalSec * 1000 - nowMs) / 1000
    )
  );

  const claimRemittance = useCallback(() => {
    if (remittanceReadyInSec > 0) {
      flash(`Próxima transferencia disponible en ${remittanceReadyInSec} s`, 'neutral');
      return;
    }
    setState((prev) => {
      const bonus = Math.round(prev.remittanceAmount * (0.9 + Math.random() * 0.25));
      return {
        ...prev,
        baht: prev.baht + bonus,
        lastRemittanceAt: Date.now(),
        stats: applyStatDelta(prev.stats, { sanuk: 5 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `${prev.profile.familySender} te envió una transferencia desde ${prev.profile.familySenderCity}.`,
          `+${formatBaht(bonus)}`,
          'gold'
        ),
      };
    });
    flash('Transferencia familiar acreditada', 'gold');
  }, [remittanceReadyInSec, flash]);

  const workShift = useCallback(() => {
    if (state.legalCooldownDays > 0) {
      flash(`Tienes restricción laboral por ${state.legalCooldownDays} día(s).`, 'warning');
      return;
    }
    const job = JOBS.find((j) => j.id === state.currentJobId);
    if (!job) {
      flash('Elige un empleo primero en la sección Carrera.', 'warning');
      return;
    }
    if (state.stats.energy < job.energyCost) {
      flash('Necesitas comer o descansar para recuperar energía.', 'warning');
      return;
    }
    const region = getRegionById(state.currentRegion);
    const pay = Math.round(job.dailyPay * region.incomeMultiplier);

    setState((prev) => ({
      ...prev,
      baht: prev.baht + pay,
      hour: Math.min(23, prev.hour + 3),
      daysWorkedToday: prev.daysWorkedToday + 1,
      needs: {
        ...prev.needs,
        hunger: clamp(prev.needs.hunger + 12),
        sleep: clamp(prev.needs.sleep + 8),
        fatigue: clamp(prev.needs.fatigue + 18),
        motivation: clamp(prev.needs.motivation - 5),
      },
      stats: applyStatDelta(prev.stats, {
        energy: -job.energyCost,
        sanuk: job.sanukDelta,
        reputation: job.reputationGain,
      }),
      logs: appendLog(
        prev.logs,
        prev.day,
        `Completaste tu turno como ${job.title} en ${region.name}.`,
        `+${formatBaht(pay)}`,
        'positive'
      ),
    }));
    flash(`+${formatBaht(pay)} recibidos por tu turno`, 'positive');
  }, [state.currentJobId, state.currentRegion, state.legalCooldownDays, state.stats.energy, flash]);

  const eatFood = useCallback(
    (foodId: string) => {
      const food = STREET_FOODS.find((f) => f.id === foodId);
      if (!food) return;
      const region = getRegionById(state.currentRegion);
      const price = Math.max(25, Math.round(food.price * region.costMultiplier));
      if (state.baht < price) {
        flash('Saldo insuficiente para este plato.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - price,
        ateToday: prev.ateToday + 1,
        hour: Math.min(23, prev.hour + 1),
        needs: {
          ...prev.needs,
          hunger: clamp(prev.needs.hunger - 34),
          motivation: clamp(prev.needs.motivation + 3),
        },
        stats: applyStatDelta(prev.stats, {
          energy: food.energy,
          health: food.health,
          sanuk: food.sanuk,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Disfrutaste ${food.name} en ${region.name}.`,
          `-${formatBaht(price)}`,
          'neutral'
        ),
      }));
      flash(`${food.name} · +${food.energy} energía`, 'positive');
    },
    [state.baht, state.currentRegion, flash]
  );

  const makeOffering = useCallback(
    (offeringId: string) => {
      const off = TEMPLE_OFFERINGS.find((o) => o.id === offeringId);
      if (!off) return;
      if (state.baht < off.cost) {
        flash('Saldo insuficiente para esta ofrenda.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - off.cost,
        hour: Math.min(23, prev.hour + 1),
        stats: applyStatDelta(prev.stats, {
          karma: off.karma,
          sanuk: off.sanuk,
          reputation: off.reputation,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Visitaste el templo: ${off.name}.`,
          `+${off.karma} karma`,
          'gold'
        ),
      }));
      flash(`+${off.karma} karma · paz mental renovada`, 'gold');
    },
    [state.baht, flash]
  );

  const travelToRegion = useCallback(
    (regionId: RegionId) => {
      if (regionId === state.currentRegion) return;
      const target = getRegionById(regionId);
      const scooterOwned = state.ownedAssetIds.includes('veh_scooter');
      const suvOwned = state.ownedAssetIds.includes('veh_suv');
      const discount = suvOwned ? 0.5 : scooterOwned ? 0.72 : 1;
      const cost = Math.round(target.travelCostFromCapital * discount);

      if (state.baht < cost) {
        flash(`Necesitas ${formatBaht(cost)} para viajar a ${target.name}.`, 'warning');
        return;
      }

      setState((prev) => ({
        ...prev,
        baht: prev.baht - cost,
        currentRegion: regionId,
        currentAirport: target.airportCode,
        hour: Math.min(23, prev.hour + 2),
        stats: applyStatDelta(prev.stats, {
          sanuk: 8,
          energy: -6,
        }),
        profile: {
          ...prev.profile,
          passportStamps: prev.profile.passportStamps.includes(target.airportCode)
            ? prev.profile.passportStamps
            : [...prev.profile.passportStamps, target.airportCode],
        },
        logs: appendLog(
          prev.logs,
          prev.day,
          `Te trasladaste a ${target.name} (${target.zoneLabel}).`,
          `-${formatBaht(cost)}`,
          'neutral'
        ),
      }));
      flash(`Ahora estás en ${target.name}`, 'positive');
    },
    [state.currentRegion, state.baht, state.ownedAssetIds, flash]
  );

  const startFlight = useCallback(
    (route: FlightRoute) => {
      if (state.activeFlight) {
        flash('Ya tienes un vuelo en curso.', 'neutral');
        return;
      }
      if (state.baht < route.price) {
        flash(`Saldo insuficiente. El billete cuesta ${formatBaht(route.price)}.`, 'warning');
        return;
      }
      if (state.stats.energy < route.energyCost) {
        flash('Descansa antes de embarcar.', 'warning');
        return;
      }

      const row = 6 + Math.floor(Math.random() * 24);
      const seatLetter = ['A', 'C', 'D', 'F'][Math.floor(Math.random() * 4)];
      const seat = `${row}${seatLetter}`;
      const boardingCode = `${route.flightCode.replace(/\s+/g, '')}-${String(Math.floor(100 + Math.random() * 899))}`;

      setState((prev) => ({
        ...prev,
        baht: prev.baht - route.price,
        activeFlight: {
          route,
          startedAt: Date.now(),
          durationMs: route.durationSec * 1000,
          seat,
          boardingCode,
        },
        logs: appendLog(
          prev.logs,
          prev.day,
          `Embarcaste en el vuelo ${route.flightCode} (${route.from} → ${route.to}).`,
          `-${formatBaht(route.price)}`,
          'neutral'
        ),
      }));
      flash(`Embarque confirmado · Puerta ${route.gate}`, 'gold');
    },
    [state.activeFlight, state.baht, state.stats.energy, flash]
  );

  const buyDutyFree = useCallback(
    (item: DutyFreeItem) => {
      if (state.baht < item.price) {
        flash('Saldo insuficiente para esta compra.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - item.price,
        inventoryIds: [...prev.inventoryIds, item.id],
        stats: applyStatDelta(prev.stats, {
          sanuk: item.sanuk,
          karma: item.karma,
          reputation: item.reputation,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Compraste en Duty Free: ${item.name}.`,
          `-${formatBaht(item.price)}`,
          'gold'
        ),
      }));
      flash(`${item.name} añadido a tu equipaje`, 'positive');
    },
    [state.baht, flash]
  );

  const resellDutyFree = useCallback(
    (itemId: string) => {
      const idx = state.inventoryIds.indexOf(itemId);
      const item = DUTY_FREE_ITEMS.find((i) => i.id === itemId);
      if (idx === -1 || !item) return;

      setState((prev) => {
        const nextInv = [...prev.inventoryIds];
        const removeAt = nextInv.indexOf(itemId);
        if (removeAt !== -1) nextInv.splice(removeAt, 1);
        return {
          ...prev,
          baht: prev.baht + item.resellValue,
          inventoryIds: nextInv,
          logs: appendLog(
            prev.logs,
            prev.day,
            `Vendiste ${item.name} a un coleccionista local.`,
            `+${formatBaht(item.resellValue)}`,
            'positive'
          ),
        };
      });
      flash(`Vendido por ${formatBaht(item.resellValue)}`, 'positive');
    },
    [state.inventoryIds, flash]
  );

  const runCourier = useCallback(
    (courierId: string) => {
      const job = COURIER_JOBS.find((c) => c.id === courierId);
      if (!job) return;
      if (state.lastCourierDay === state.day) {
        flash('Ya completaste un envío exprés hoy. Intenta mañana.', 'neutral');
        return;
      }
      if (state.stats.reputation < job.minReputation) {
        flash(`Requiere al menos ${job.minReputation} de reputación.`, 'warning');
        return;
      }
      if (state.baht < job.cost) {
        flash(`Necesitas ${formatBaht(job.cost)} para tasas de embarque.`, 'warning');
        return;
      }
      if (state.stats.energy < job.energyCost) {
        flash('Necesitas descansar antes de este envío.', 'warning');
        return;
      }
      const net = job.payout - job.cost;
      setState((prev) => ({
        ...prev,
        baht: prev.baht + net,
        lastCourierDay: prev.day,
        stats: applyStatDelta(prev.stats, {
          energy: -job.energyCost,
          reputation: 6,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Envío aéreo completado (${job.routeFrom} → ${job.routeTo}): ${job.cargo}.`,
          `+${formatBaht(net)}`,
          'positive'
        ),
      }));
      flash(`Ganancia neta de ${formatBaht(net)}`, 'positive');
    },
    [state.lastCourierDay, state.day, state.stats.reputation, state.stats.energy, state.baht, flash]
  );

  const buyWorkPermit = useCallback(() => {
    const permitCost = 6500;
    if (state.profile.hasWorkPermit) return;
    if (state.baht < permitCost) {
      flash(`Necesitas ${formatBaht(permitCost)} para tramitar el permiso.`, 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      baht: prev.baht - permitCost,
      profile: { ...prev.profile, hasWorkPermit: true },
      stats: applyStatDelta(prev.stats, { reputation: 10 }),
      logs: appendLog(
        prev.logs,
        prev.day,
        'Tramitaste tu permiso oficial de trabajo e inmigración en mostrador.',
        `-${formatBaht(permitCost)}`,
        'gold'
      ),
    }));
    flash('Permiso laboral aprobado', 'gold');
  }, [state.profile.hasWorkPermit, state.baht, flash]);

  const selectJob = useCallback(
    (jobId: string) => {
      const job = JOBS.find((j) => j.id === jobId);
      if (!job) return;
      if (job.requiredDegreeId && !state.completedDegrees.includes(job.requiredDegreeId)) {
        flash('Necesitas completar el título requerido primero.', 'warning');
        return;
      }
      if (job.requiredReputation && state.stats.reputation < job.requiredReputation) {
        flash(`Necesitas ${job.requiredReputation} de reputación.`, 'warning');
        return;
      }
      if (job.requiresWorkPermit && !state.profile.hasWorkPermit) {
        flash('Tramita el permiso laboral en el Aeropuerto.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        currentJobId: job.id,
        logs: appendLog(prev.logs, prev.day, `Nuevo empleo: ${job.title}.`, undefined, 'positive'),
      }));
      flash(`Ahora trabajas como ${job.title}`, 'positive');
    },
    [state.completedDegrees, state.stats.reputation, state.profile.hasWorkPermit, flash]
  );

  const enrollDegree = useCallback(
    (degreeId: string) => {
      if (state.completedDegrees.includes(degreeId)) return;
      const deg = DEGREES.find((d) => d.id === degreeId);
      if (!deg) return;
      if (state.baht < deg.tuition) {
        flash(`Matrícula insuficiente (${formatBaht(deg.tuition)}).`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - deg.tuition,
        studyingDegreeId: deg.id,
        studyProgressDays: 0,
        logs: appendLog(
          prev.logs,
          prev.day,
          `Te inscribiste en ${deg.title}.`,
          `-${formatBaht(deg.tuition)}`,
          'neutral'
        ),
      }));
      flash(`Inscrito en ${deg.title}`, 'positive');
    },
    [state.completedDegrees, state.baht, flash]
  );

  const studySession = useCallback(() => {
    const deg = DEGREES.find((d) => d.id === state.studyingDegreeId);
    if (!deg) return;
    if (state.stats.energy < 18) {
      flash('Necesitas energía para estudiar.', 'warning');
      return;
    }
    setState((prev) => {
      const nextProg = prev.studyProgressDays + 1;
      const done = nextProg >= deg.daysRequired;
      return {
        ...prev,
        hour: Math.min(23, prev.hour + 2),
        needs: {
          ...prev.needs,
          hunger: clamp(prev.needs.hunger + 5),
          sleep: clamp(prev.needs.sleep + 7),
          fatigue: clamp(prev.needs.fatigue + 9),
          motivation: clamp(prev.needs.motivation + (done ? 12 : 2)),
        },
        studyingDegreeId: done ? null : prev.studyingDegreeId,
        studyProgressDays: done ? 0 : nextProg,
        completedDegrees: done
          ? [...prev.completedDegrees, deg.id]
          : prev.completedDegrees,
        stats: applyStatDelta(prev.stats, {
          energy: -18,
          reputation: done ? 16 : 3,
          sanuk: done ? 12 : -2,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          done
            ? `¡Te graduaste en ${deg.title}! Nuevos empleos desbloqueados.`
            : `Avanzaste tu estudio en ${deg.title} (${nextProg}/${deg.daysRequired}).`,
          done ? 'Graduado' : undefined,
          done ? 'gold' : 'positive'
        ),
      };
    });
    flash('Sesión de estudio completada', 'positive');
  }, [state.studyingDegreeId, state.stats.energy, flash]);

  const buyBusiness = useCallback(
    (bizId: string) => {
      if (state.ownedBusinessIds.includes(bizId)) return;
      const biz = BUSINESSES.find((b) => b.id === bizId);
      if (!biz) return;
      if (state.baht < biz.cost) {
        flash(`Necesitas ${formatBaht(biz.cost)} para abrir este negocio.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - biz.cost,
        ownedBusinessIds: [...prev.ownedBusinessIds, biz.id],
        stats: applyStatDelta(prev.stats, {
          reputation: biz.reputationGain,
          sanuk: 10,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Abriste tu negocio: ${biz.name} (+${formatBaht(biz.dailyIncome)}/día).`,
          `-${formatBaht(biz.cost)}`,
          'gold'
        ),
      }));
      flash(`${biz.name} ya genera ingresos diarios`, 'gold');
    },
    [state.ownedBusinessIds, state.baht, flash]
  );

  const buyAsset = useCallback(
    (assetId: string) => {
      if (state.ownedAssetIds.includes(assetId)) return;
      const asset = ASSETS.find((a) => a.id === assetId);
      if (!asset) return;
      if (state.baht < asset.price) {
        flash(`Saldo insuficiente (${formatBaht(asset.price)}).`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - asset.price,
        ownedAssetIds: [...prev.ownedAssetIds, asset.id],
        stats: applyStatDelta(prev.stats, {
          reputation: asset.reputationGain,
          sanuk: 12,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Adquiriste: ${asset.name}.`,
          `-${formatBaht(asset.price)}`,
          'gold'
        ),
      }));
      flash(`¡Nuevo bien adquirido: ${asset.name}!`, 'gold');
    },
    [state.ownedAssetIds, state.baht, flash]
  );

  const sellAsset = useCallback(
    (assetId: string) => {
      if (!state.ownedAssetIds.includes(assetId)) return;
      const asset = ASSETS.find((a) => a.id === assetId);
      if (!asset) return;
      const resale = Math.round(asset.price * 0.78);
      setState((prev) => ({
        ...prev,
        baht: prev.baht + resale,
        ownedAssetIds: prev.ownedAssetIds.filter((id) => id !== assetId),
        stats: applyStatDelta(prev.stats, { reputation: -2, sanuk: 4 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Vendiste tu bien: ${asset.name}.`,
          `+${formatBaht(resale)}`,
          'positive'
        ),
      }));
      flash(`Vendido: ${asset.name} (+${formatBaht(resale)})`, 'positive');
    },
    [state.ownedAssetIds, flash]
  );

  const adjustBaht = useCallback(
    (
      delta: number,
      logText: string,
      tone: LogEntry['tone'] = delta >= 0 ? 'positive' : 'neutral',
      statsDelta?: Partial<Stats>,
      needsDelta?: Partial<{ hunger: number; sleep: number; fatigue: number; motivation: number }>
    ) => {
      setState((prev) => ({
        ...prev,
        baht: Math.max(0, prev.baht + Math.round(delta)),
        stats: statsDelta ? applyStatDelta(prev.stats, statsDelta) : prev.stats,
        needs: needsDelta
          ? {
              hunger: clamp(prev.needs.hunger + (needsDelta.hunger ?? 0)),
              sleep: clamp(prev.needs.sleep + (needsDelta.sleep ?? 0)),
              fatigue: clamp(prev.needs.fatigue + (needsDelta.fatigue ?? 0)),
              motivation: clamp(prev.needs.motivation + (needsDelta.motivation ?? 0)),
            }
          : prev.needs,
        logs: appendLog(
          prev.logs,
          prev.day,
          logText,
          delta !== 0 ? `${delta > 0 ? '+' : '-'}${formatBaht(Math.abs(delta))}` : undefined,
          tone
        ),
      }));
    },
    []
  );

  const attemptHustle = useCallback(
    (hustleId: string) => {
      const opt = HUSTLE_OPTIONS.find((h) => h.id === hustleId);
      if (!opt) return;
      if (state.stats.energy < opt.energyCost) {
        flash('No tienes suficiente energía.', 'warning');
        return;
      }
      const caught = Math.random() < opt.riskChance;
      if (caught) {
        setState((prev) => ({
          ...prev,
          baht: Math.max(0, prev.baht - opt.fineAmount),
          legalCooldownDays: 1,
          stats: applyStatDelta(prev.stats, {
            energy: -opt.energyCost,
            karma: -opt.karmaPenalty,
            sanuk: -12,
            reputation: -8,
          }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Sanción en «${opt.title}». Multa aplicada y pausa laboral de 1 día.`,
            `-${formatBaht(opt.fineAmount)}`,
            'warning'
          ),
        }));
        flash(`Multa de ${formatBaht(opt.fineAmount)}`, 'warning');
      } else {
        const gain =
          opt.rewardMin + Math.floor(Math.random() * (opt.rewardMax - opt.rewardMin));
        setState((prev) => ({
          ...prev,
          baht: prev.baht + gain,
          stats: applyStatDelta(prev.stats, {
            energy: -opt.energyCost,
            karma: -Math.round(opt.karmaPenalty * 0.5),
            sanuk: 6,
          }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Completaste «${opt.title}» sin incidentes.`,
            `+${formatBaht(gain)}`,
            'positive'
          ),
        }));
        flash(`Ganaste ${formatBaht(gain)}`, 'positive');
      }
    },
    [state.stats.energy, flash]
  );

  const interactContact = useCallback(
    (
      contactId: string,
      action: 'chat' | 'gift' | 'marry' | 'adopt' | 'kiss' | 'betray' | 'intimacy' | 'apologize'
    ) => {
      const contact = state.contacts.find((c) => c.id === contactId);
      if (!contact) return;

      if (action === 'kiss') {
        setState((prev) => ({
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, affinity: clamp(c.affinity + 12) } : c
          ),
          stats: applyStatDelta(prev.stats, { sanuk: 14, karma: 2 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Compartiste un beso especial con ${contact.name}.`,
            '+12 afinidad',
            'gold'
          ),
        }));
        flash(`Beso con ${contact.name} · +14 ánimo`, 'gold');
        return;
      }

      if (action === 'intimacy') {
        setState((prev) => ({
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, affinity: clamp(c.affinity + 16) } : c
          ),
          stats: applyStatDelta(prev.stats, { sanuk: 22, energy: -10 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Viviste una velada romántica inolvidable junto a ${contact.name}.`,
            '+16 afinidad',
            'gold'
          ),
        }));
        flash(`Momento romántico con ${contact.name}`, 'gold');
        return;
      }

      if (action === 'betray') {
        setState((prev) => ({
          ...prev,
          partnerId: prev.partnerId === contactId ? null : prev.partnerId,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, affinity: clamp(c.affinity - 24) } : c
          ),
          stats: applyStatDelta(prev.stats, { sanuk: -10, karma: -12, reputation: -6 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Traicionaste la confianza de ${contact.name}.`,
            '-24 afinidad',
            'warning'
          ),
        }));
        flash(`Tensión con ${contact.name}`, 'warning');
        return;
      }

      if (action === 'apologize') {
        setState((prev) => ({
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, affinity: clamp(c.affinity + 14) } : c
          ),
          stats: applyStatDelta(prev.stats, { karma: 10, reputation: 4 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Hiciste un wai sincero para pedir perdón a ${contact.name}.`,
            '+10 karma',
            'positive'
          ),
        }));
        flash(`Pediste perdón con respeto (wai) a ${contact.name}`, 'positive');
        return;
      }

      if (action === 'gift') {
        const giftCost = 350;
        if (state.baht < giftCost) {
          flash(`Un detalle cuesta ${formatBaht(giftCost)}.`, 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          baht: prev.baht - giftCost,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, affinity: clamp(c.affinity + 18) } : c
          ),
          stats: applyStatDelta(prev.stats, { karma: 4, sanuk: 8, reputation: 3 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Enviaste un detalle a ${contact.name}.`,
            `-${formatBaht(giftCost)}`,
            'gold'
          ),
        }));
        flash(`Afinidad con ${contact.name} aumentada`, 'positive');
        return;
      }

      if (action === 'marry') {
        if (contact.affinity < 80) {
          flash('Necesitas al menos 80 de afinidad.', 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          partnerId: contactId,
          stats: applyStatDelta(prev.stats, { sanuk: 24, karma: 10, reputation: 15 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            `Celebraste tu ceremonia junto a ${contact.name}.`,
            'Familia',
            'gold'
          ),
        }));
        flash(`¡Unión celebrada con ${contact.name}!`, 'gold');
        return;
      }

      if (action === 'adopt') {
        if (!state.partnerId) {
          flash('Forma pareja primero para dar este paso.', 'warning');
          return;
        }
        const cost = 4500;
        if (state.baht < cost) {
          flash(`Necesitas ${formatBaht(cost)} para trámites familiares.`, 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          baht: prev.baht - cost,
          adoptedCount: prev.adoptedCount + 1,
          stats: applyStatDelta(prev.stats, { karma: 22, sanuk: 25, reputation: 12 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            'Diste la bienvenida a un nuevo integrante en tu hogar.',
            `-${formatBaht(cost)}`,
            'gold'
          ),
        }));
        flash('Tu familia ha crecido', 'gold');
        return;
      }

      // Chat
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === contactId ? { ...c, affinity: clamp(c.affinity + 9) } : c
        ),
        stats: applyStatDelta(prev.stats, { sanuk: 6 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Conversaste con ${contact.name} (${contact.city}).`,
          '+9 afinidad',
          'neutral'
        ),
      }));
      flash(`Buena charla con ${contact.name}`, 'positive');
    },
    [state.contacts, state.baht, state.partnerId, flash]
  );

  const resolveEvent = useCallback(
    (choice: LifeEventChoice) => {
      setState((prev) => ({
        ...prev,
        baht: Math.max(0, prev.baht + (choice.baht ?? 0)),
        pendingEvent: null,
        stats: applyStatDelta(prev.stats, {
          health: choice.health,
          energy: choice.energy,
          sanuk: choice.sanuk,
          karma: choice.karma,
          reputation: choice.reputation,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          choice.outcomeText,
          choice.baht ? `${choice.baht > 0 ? '+' : ''}${formatBaht(choice.baht)}` : undefined,
          choice.baht && choice.baht > 0 ? 'positive' : 'neutral'
        ),
      }));
      flash(choice.outcomeText, 'gold');
    },
    [flash]
  );

  const restAtHome = useCallback(() => {
    setState((prev) => ({
      ...prev,
      hour: Math.min(23, prev.hour + 2),
      needs: {
        ...prev.needs,
        sleep: clamp(prev.needs.sleep - 24),
        fatigue: clamp(prev.needs.fatigue - 28),
        motivation: clamp(prev.needs.motivation + 8),
      },
      stats: applyStatDelta(prev.stats, { energy: 24, sanuk: 5 }),
      logs: appendLog(prev.logs, prev.day, 'Tomaste un descanso en casa para recuperar energía.', '+24 energía', 'positive'),
    }));
    flash('Descanso completado', 'positive');
  }, [flash]);

  const sleepAtHome = useCallback(() => {
    setState((prev) => ({
      ...prev,
      hour: Math.min(23, prev.hour + 5),
      needs: {
        hunger: clamp(prev.needs.hunger + 12),
        sleep: 5,
        fatigue: 5,
        motivation: clamp(prev.needs.motivation + 12),
      },
      stats: applyStatDelta(prev.stats, { energy: 48, health: 3, sanuk: 7 }),
      logs: appendLog(prev.logs, prev.day, 'Tomaste una siesta en casa y recuperaste energía.', '+48 energía', 'positive'),
    }));
    flash('Siesta completada', 'positive');
  }, [flash]);

  const advanceDay = useCallback(() => {
    setState((prev) => {
      const nextDay = prev.day + 1;
      const nextMonth = nextDay % 4 === 0 ? (prev.monthIndex + 1) % 12 : prev.monthIndex;
      const season = getSeasonForMonth(nextMonth);

      const bizIncome = prev.ownedBusinessIds.reduce((sum, id) => {
        const b = BUSINESSES.find((item) => item.id === id);
        return sum + (b?.dailyIncome ?? 0);
      }, 0);

      const assetIncome = prev.ownedAssetIds.reduce((sum, id) => {
        const a = ASSETS.find((item) => item.id === id);
        return sum + (a?.passiveIncome ?? 0);
      }, 0);

      const assetEnergyBonus = prev.ownedAssetIds.reduce((sum, id) => {
        const a = ASSETS.find((item) => item.id === id);
        return sum + (a?.energyBonus ?? 0);
      }, 0);

      const assetSanukBonus = prev.ownedAssetIds.reduce((sum, id) => {
        const a = ASSETS.find((item) => item.id === id);
        return sum + (a?.sanukDaily ?? 0);
      }, 0);

      const interest = Math.round(prev.savingsBaht * 0.015);
      const totalPassive = bizIncome + assetIncome + interest;
      const dailyLivingCost = Math.round(140 * getRegionById(prev.currentRegion).costMultiplier);
      const net = bizIncome + assetIncome - dailyLivingCost;
      const nextEvent =
        nextDay % 2 === 0 || Math.random() < 0.45 ? pickRandomEvent(season.kind) : null;

      return {
        ...prev,
        day: nextDay,
        monthIndex: nextMonth,
        needs: {
          hunger: clamp(prev.needs.hunger + 18),
          sleep: clamp(prev.needs.sleep + 20),
          fatigue: clamp(prev.needs.fatigue + 7),
          motivation: clamp(prev.needs.motivation + (prev.needs.fatigue > 75 ? -8 : 3)),
        },
        hour: 8,
        baht: Math.max(0, prev.baht + net),
        savingsBaht: prev.savingsBaht + interest,
        legalCooldownDays: Math.max(0, prev.legalCooldownDays - 1),
        daysWorkedToday: 0,
        ateToday: 0,
        pendingEvent: nextEvent,
        stats: applyStatDelta(prev.stats, {
          energy: Math.min(100, 62 + assetEnergyBonus)
            + (prev.needs.sleep > 80 ? -12 : 0)
            + (prev.needs.fatigue > 85 ? -8 : 0),
          health: (prev.ateToday > 0 || prev.profile.hasHealthInsurance ? 4 : -4)
            - (prev.needs.hunger > 80 ? 5 : 0)
            - (prev.needs.sleep > 85 ? 4 : 0),
          sanuk: assetSanukBonus,
        }),
        logs: appendLog(
          prev.logs,
          nextDay,
          totalPassive > 0
            ? `Nuevo día · Pasivos ${formatBaht(bizIncome + assetIncome)}, interés banco ${formatBaht(interest)}, gastos ${formatBaht(dailyLivingCost)}.`
            : `Nuevo día en ${getRegionById(prev.currentRegion).name}. Descanso completado.`,
          net >= 0 ? `+${formatBaht(net)}` : `-${formatBaht(Math.abs(net))}`,
          net >= 0 ? 'positive' : 'neutral'
        ),
      };
    });
    flash('Amanece un nuevo día', 'neutral');
  }, [flash]);

  const updateAppearance = useCallback((partial: Partial<CharacterAppearance>) => {
    setState((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        ...partial,
      },
    }));
  }, []);

  const buyOrEquipOutfit = useCallback(
    (outfitId: string) => {
      const outfit = OUTFITS.find((o) => o.id === outfitId);
      if (!outfit) return;
      if (state.ownedOutfitIds.includes(outfitId)) {
        setState((prev) => ({
          ...prev,
          appearance: { ...prev.appearance, outfitId },
        }));
        flash(`Ropa puesta: ${outfit.name}`, 'positive');
        return;
      }
      if (state.baht < outfit.price) {
        flash(`Necesitas ${formatBaht(outfit.price)} para esta prenda.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - outfit.price,
        ownedOutfitIds: [...prev.ownedOutfitIds, outfitId],
        appearance: { ...prev.appearance, outfitId },
        stats: applyStatDelta(prev.stats, {
          reputation: outfit.reputationGain,
          sanuk: 8,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Compraste y estrenaste «${outfit.name}».`,
          `-${formatBaht(outfit.price)}`,
          'gold'
        ),
      }));
      flash(`Estrenando ${outfit.name}`, 'gold');
    },
    [state.ownedOutfitIds, state.baht, flash]
  );

  const buyOrEquipAccessory = useCallback(
    (accessoryId: string) => {
      const acc = ACCESSORIES.find((a) => a.id === accessoryId);
      if (!acc) return;
      if (state.ownedAccessoryIds.includes(accessoryId)) {
        setState((prev) => ({
          ...prev,
          appearance: { ...prev.appearance, accessoryId },
        }));
        flash(`Accesorio: ${acc.name}`, 'positive');
        return;
      }
      if (state.baht < acc.price) {
        flash(`Necesitas ${formatBaht(acc.price)} para este accesorio.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - acc.price,
        ownedAccessoryIds: [...prev.ownedAccessoryIds, accessoryId],
        appearance: { ...prev.appearance, accessoryId },
        stats: applyStatDelta(prev.stats, {
          reputation: acc.reputationBonus,
          sanuk: acc.sanukBonus,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Añadiste a tu estilo: ${acc.name}.`,
          `-${formatBaht(acc.price)}`,
          'gold'
        ),
      }));
      flash(`Equipado: ${acc.name}`, 'gold');
    },
    [state.ownedAccessoryIds, state.baht, flash]
  );

  const takeShortCourse = useCallback(
    (courseId: string) => {
      const course = SHORT_COURSES.find((c) => c.id === courseId);
      if (!course) return;
      if (state.completedCourseIds.includes(courseId)) {
        flash('Ya completaste este curso.', 'neutral');
        return;
      }
      if (state.baht < course.cost) {
        flash(`Costo del curso: ${formatBaht(course.cost)}.`, 'warning');
        return;
      }
      if (state.stats.energy < course.energyCost) {
        flash('Necesitas energía para asistir.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - course.cost,
        completedCourseIds: [...prev.completedCourseIds, courseId],
        stats: applyStatDelta(prev.stats, {
          energy: -course.energyCost,
          reputation: course.reputationGain,
          sanuk: course.sanukGain,
          karma: courseId === 'crs_wai' ? 4 : 0,
          health: courseId === 'crs_firstaid' ? 8 : 0,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Completaste el curso «${course.title}».`,
          `+${course.reputationGain} rep`,
          'gold'
        ),
      }));
      flash(`Certificado en ${course.title}`, 'gold');
    },
    [state.completedCourseIds, state.baht, state.stats.energy, flash]
  );

  const hospitalVisit = useCallback(
    (kind: 'checkup' | 'massage' | 'insurance') => {
      if (kind === 'insurance') {
        const cost = 4800;
        if (state.profile.hasHealthInsurance) return;
        if (state.baht < cost) {
          flash(`El seguro cuesta ${formatBaht(cost)}.`, 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          baht: prev.baht - cost,
          profile: { ...prev.profile, hasHealthInsurance: true },
          stats: applyStatDelta(prev.stats, { health: 10, sanuk: 6 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            'Activaste tu seguro médico nacional.',
            `-${formatBaht(cost)}`,
            'positive'
          ),
        }));
        flash('Seguro médico activado', 'positive');
        return;
      }

      if (kind === 'massage') {
        const cost = 350;
        if (state.baht < cost) {
          flash(`Sesión de descanso: ${formatBaht(cost)}.`, 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          baht: prev.baht - cost,
          stats: applyStatDelta(prev.stats, { energy: 38, sanuk: 16, health: 8 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            'Disfrutaste un masaje tradicional de descanso.',
            `-${formatBaht(cost)}`,
            'positive'
          ),
        }));
        flash('Energía y ánimo restaurados', 'positive');
        return;
      }

      const rawCost = state.profile.hasHealthInsurance ? 120 : 620;
      if (state.baht < rawCost) {
        flash(`Consulta médica: ${formatBaht(rawCost)}.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - rawCost,
        stats: applyStatDelta(prev.stats, { health: 36, energy: 14 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          'Chequeo médico completo en Hospital Ramathibodi.',
          `-${formatBaht(rawCost)}`,
          'positive'
        ),
      }));
      flash('+36 salud tras consulta médica', 'positive');
    },
    [state.profile.hasHealthInsurance, state.baht, flash]
  );

  const depositSavings = useCallback(
    (amount: number) => {
      const clean = Math.floor(amount);
      if (clean <= 0 || state.baht < clean) {
        flash('Saldo insuficiente para ahorrar.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - clean,
        savingsBaht: prev.savingsBaht + clean,
        logs: appendLog(
          prev.logs,
          prev.day,
          `Depositaste ${formatBaht(clean)} en tu cuenta de ahorros.`,
          `Ahorro +${formatBaht(clean)}`,
          'gold'
        ),
      }));
      flash(`Ahorro actualizado (+${formatBaht(clean)})`, 'gold');
    },
    [state.baht, flash]
  );

  const withdrawSavings = useCallback(
    (amount: number) => {
      const clean = Math.floor(amount);
      if (clean <= 0 || state.savingsBaht < clean) {
        flash('No hay suficiente en ahorros.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht + clean,
        savingsBaht: prev.savingsBaht - clean,
        logs: appendLog(
          prev.logs,
          prev.day,
          `Retiraste ${formatBaht(clean)} de tu cuenta de ahorros.`,
          `+${formatBaht(clean)}`,
          'neutral'
        ),
      }));
      flash(`Retiro realizado (+${formatBaht(clean)})`, 'positive');
    },
    [state.savingsBaht, flash]
  );

  const civicAction = useCallback(
    (kind: 'assembly' | 'tax_contribution') => {
      if (kind === 'tax_contribution') {
        const fee = 900;
        if (state.baht < fee) {
          flash(`Aporte comunitario: ${formatBaht(fee)}.`, 'warning');
          return;
        }
        setState((prev) => ({
          ...prev,
          baht: prev.baht - fee,
          stats: applyStatDelta(prev.stats, { karma: 14, reputation: 12 }),
          logs: appendLog(
            prev.logs,
            prev.day,
            'Contribuiste a mejoras vecinales registradas en el Parlamento.',
            `-${formatBaht(fee)}`,
            'gold'
          ),
        }));
        flash('+12 reputación y +14 karma cívico', 'gold');
        return;
      }
      setState((prev) => ({
        ...prev,
        stats: applyStatDelta(prev.stats, { reputation: 5, sanuk: 4, energy: -8 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          'Asististe a una sesión informativa abierta en Sappaya-Sapasathan.',
          '+5 rep',
          'positive'
        ),
      }));
      flash('Participación cívica registrada', 'positive');
    },
    [state.baht, flash]
  );

  const updateDockPrefs = useCallback((partial: Partial<DockPreferences>) => {
    setState((prev) => ({
      ...prev,
      dockPrefs: {
        ...prev.dockPrefs,
        ...partial,
      },
    }));
  }, []);

  const resetLife = useCallback(
    (backgroundId?: string, customName?: string) => {
      const fresh = createNewGame(backgroundId, customName, state.dockPrefs);
      setState(fresh);
      flash('Nueva historia iniciada', 'gold');
    },
    [state.dockPrefs, flash]
  );

  const exportSave = useCallback(() => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sawasdee-dia-${state.day}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flash('Respaldo descargado para uso offline', 'positive');
    } catch {
      flash('No se pudo exportar la partida', 'warning');
    }
  }, [state, flash]);

  const importSave = useCallback(
    (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as GameState;
        if (!parsed || typeof parsed.baht !== 'number' || !parsed.profile) {
          flash('Archivo de respaldo no válido', 'warning');
          return false;
        }
        setState({
          ...parsed,
          needs: {
            hunger: clamp(parsed.needs?.hunger ?? 22),
            sleep: clamp(parsed.needs?.sleep ?? 18),
            fatigue: clamp(parsed.needs?.fatigue ?? 8),
            motivation: clamp(parsed.needs?.motivation ?? 72),
          },
        });
        flash('Partida restaurada correctamente', 'positive');
        return true;
      } catch {
        flash('No se pudo leer el archivo JSON', 'warning');
        return false;
      }
    },
    [flash]
  );

  const performLocalActivity = useCallback(
    (item: LocalActivityItem) => {
      if (state.baht < item.cost) {
        flash(`Necesitas ${formatBaht(item.cost)} para esta actividad.`, 'warning');
        return;
      }
      if (item.delta.energy && item.delta.energy < 0 && state.stats.energy < Math.abs(item.delta.energy)) {
        flash('Descansa o toma un Cha Yen antes de entrenar.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - item.cost,
        hour: Math.min(23, prev.hour + 1),
        stats: applyStatDelta(prev.stats, item.delta),
        logs: appendLog(
          prev.logs,
          prev.day,
          item.logText,
          item.cost > 0 ? `-${formatBaht(item.cost)}` : item.effectLabel.split('·')[0].trim(),
          item.cost > 0 ? 'positive' : 'gold'
        ),
      }));
      flash(`${item.name} · ${item.effectLabel}`, 'gold');
    },
    [state.baht, state.stats.energy, flash]
  );

  const performParkSpot = useCallback(
    (spot: ParkSpotMeta | FairgroundSpotMeta) => {
      if (state.baht < spot.cost) {
        flash(`Necesitas ${formatBaht(spot.cost)} para «${spot.name}».`, 'warning');
        return;
      }
      if (spot.energy && spot.energy < 0 && state.stats.energy < Math.abs(spot.energy)) {
        flash('Toma un Cha Yen o descansa en el pabellón.', 'warning');
        return;
      }
      const isFair =
        spot.id === 'ferris' ||
        spot.id === 'carousel' ||
        spot.id === 'boat_lake' ||
        spot.id === 'ticket_booth';
      setState((prev) => ({
        ...prev,
        baht: prev.baht - spot.cost,
        stats: applyStatDelta(prev.stats, {
          energy: spot.energy,
          health: spot.health,
          sanuk: spot.sanuk,
          karma: spot.karma,
          reputation: spot.reputation,
        }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `${isFair ? 'Feria de Juegos' : 'Parque Lumpini'} · ${spot.name}.`,
          spot.cost > 0 ? `-${formatBaht(spot.cost)}` : 'Gratis',
          'positive'
        ),
      }));
      flash(`${spot.name} disfrutado`, 'gold');
    },
    [state.baht, state.stats.energy, flash]
  );

  const buyNeighborhoodHome = useCallback(
    (homeId: string, price: number, name: string, assetId?: string) => {
      const key = assetId ?? homeId;
      if (state.ownedAssetIds.includes(key)) return;
      if (state.baht < price) {
        flash(`Necesitas ${formatBaht(price)} para adquirir ${name}.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - price,
        ownedAssetIds: [...prev.ownedAssetIds, key],
        stats: applyStatDelta(prev.stats, { reputation: 12, sanuk: 16 }),
        logs: appendLog(
          prev.logs,
          prev.day,
          `Adquiriste una nueva vivienda: ${name}.`,
          `-${formatBaht(price)}`,
          'gold'
        ),
      }));
      flash(`¡Ahora eres dueño de ${name}!`, 'gold');
    },
    [state.ownedAssetIds, state.baht, flash]
  );

  const buyStoreItem = useCallback(
    (item: StoreCatalogItem) => {
      if (!item.consumable && state.ownedAssetIds.includes(item.id)) {
        flash(`Ya tienes ${item.name} en tu hogar.`, 'neutral');
        return;
      }
      if (state.baht < item.price) {
        flash(`Necesitas ${formatBaht(item.price)} para comprar ${item.name}.`, 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        baht: prev.baht - item.price,
        ownedAssetIds: item.consumable
          ? prev.ownedAssetIds
          : [...prev.ownedAssetIds, item.id],
        stats: item.stats ? applyStatDelta(prev.stats, item.stats) : prev.stats,
        logs: appendLog(
          prev.logs,
          prev.day,
          item.shelfId === 'dealer_bay'
            ? `Adquiriste en el concesionario: ${item.name}.`
            : `Compraste en la tienda: ${item.name}.`,
          `-${formatBaht(item.price)}`,
          item.shelfId === 'dealer_bay' ? 'gold' : 'positive'
        ),
      }));
      flash(
        item.shelfId === 'dealer_bay'
          ? `¡Vehículo adquirido: ${item.name}!`
          : `${item.name} comprado`,
        item.shelfId === 'dealer_bay' ? 'gold' : 'positive'
      );
    },
    [state.ownedAssetIds, state.baht, flash]
  );

  const completeAccountSetup = useCallback(
    async (payload: {
      name: string;
      username: string;
      email: string;
      password: string;
      accountMode: 'create' | 'login';
      age: number;
      appearance: CharacterAppearance;
    }) => {
      const nextState: GameState = {
        ...state,
        profile: {
          ...state.profile,
          name: payload.name.trim(),
          username: payload.username.trim() || undefined,
          email: payload.email.trim() || undefined,
          age: payload.age,
        },
        appearance: {
          ...state.appearance,
          ...payload.appearance,
        },
        logs: appendLog(
          state.logs,
          state.day,
          `Cuenta creada para ${payload.name}. ¡Bienvenido a Tailandia 3D!`,
          undefined,
          'positive'
        ),
      };

      // Save locally first so the player's progress is not lost if the network fails.
      setState(nextState);
      const registration = payload.accountMode === 'login'
        ? { session: await signInWithPassword(payload.email, payload.password), confirmationRequired: false }
        : await signUpWithPassword(payload.email, payload.password);
      const session = registration.session;
      if (!session) {
        throw new Error('La cuenta se creó, pero debes confirmar tu correo. Revisa tu bandeja de entrada y luego vuelve aquí y selecciona “Ya tengo una cuenta · Iniciar sesión”.');
      }

      // The profile is keyed by the authenticated player UUID; RLS only permits
      // that player to create or update their own row.
      await gameRest('game_profiles?on_conflict=id', session, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          id: session.user.id,
          username: payload.username.trim() || null,
          display_name: payload.name.trim(),
        }),
      });
      await saveGameToCloud(session.user.id, nextState, session.access_token);

      try {
        window.localStorage.setItem('sawasdee_account_created_v1', '1');
      } catch {
        // Cloud save is already complete; local marker is only a convenience.
      }
      flash(`¡Cuenta guardada en la nube, ${payload.name}!`, 'positive');
    },
    [flash, state]
  );

  return {
    state,
    notice,
    nowMs,
    remittanceReadyInSec,
    claimRemittance,
    workShift,
    eatFood,
    makeOffering,
    travelToRegion,
    startFlight,
    buyDutyFree,
    resellDutyFree,
    runCourier,
    buyWorkPermit,
    selectJob,
    enrollDegree,
    studySession,
    buyBusiness,
    buyAsset,
    sellAsset,
    adjustBaht,
    attemptHustle,
    interactContact,
    resolveEvent,
    advanceDay,
    restAtHome,
    sleepAtHome,
    updateAppearance,
    completeAccountSetup,
    buyOrEquipOutfit,
    buyOrEquipAccessory,
    takeShortCourse,
    hospitalVisit,
    depositSavings,
    withdrawSavings,
    civicAction,
    performLocalActivity,
    performParkSpot,
    buyNeighborhoodHome,
    buyStoreItem,
    updateDockPrefs,
    resetLife,
    exportSave,
    importSave,
  };
}
