import type { ThailandCityId } from '../data/thailandCities';
import type { LightingMood } from '../components/MiradorView';

export interface LiveCityWeather {
  cityId: ThailandCityId;
  temperatureC: number;
  apparentTempC: number;
  humidityPct: number;
  windKmh: number;
  cloudCoverPct: number;
  weatherCode: number;
  conditionEs: string;
  conditionTh: string;
  isRaining: boolean;
  isThunderstorm: boolean;
  isDayInApi: boolean;
  fetchedAt: number;
  isLive: boolean;
}

export interface ThailandClockInfo {
  hour: number;
  minute: number;
  formattedTime: string;
  dayPhase: LightingMood;
  /** Normalized sun height [-1..1] based on real Thailand local time (Asia/Bangkok UTC+7). */
  sunElevation: number;
  /** Horizontal sun angle in radians arcing East -> South -> West. */
  sunAzimuth: number;
}

const CITY_COORDS: Record<ThailandCityId, { lat: number; lon: number; fallbackTemp: number }> = {
  bangkok: { lat: 13.7383, lon: 100.5321, fallbackTemp: 31 },
  chiang_mai: { lat: 18.7883, lon: 98.9853, fallbackTemp: 26 },
  ayutthaya: { lat: 14.3532, lon: 100.5684, fallbackTemp: 31 },
  phuket: { lat: 7.8804, lon: 98.3923, fallbackTemp: 30 },
  khon_kaen: { lat: 16.4322, lon: 102.8236, fallbackTemp: 29 },
  pattaya: { lat: 12.9236, lon: 100.8825, fallbackTemp: 30 },
  krabi: { lat: 8.0863, lon: 98.9063, fallbackTemp: 29 },
  hat_yai: { lat: 7.0084, lon: 100.4747, fallbackTemp: 29 },
};

const CACHE_KEY_PREFIX = 'sawasdee_live_weather_v1_';
const CACHE_TTL_MS = 15 * 60 * 1000;

/** Computes real Thailand local time (Asia/Bangkok, UTC+7) and solar arc position. */
export function getThailandClockInfo(now = new Date()): ThailandClockInfo {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const decimalHour = hour + minute / 60;

  let dayPhase: LightingMood = 'day';
  if (decimalHour < 5.75 || decimalHour >= 19.1) dayPhase = 'night';
  else if (decimalHour < 7.1 || decimalHour >= 17.2) dayPhase = 'dusk';

  // Sunrise ~06:00, solar noon ~12:15, sunset ~18:30
  const sunAngle = ((decimalHour - 6.0) / 12.5) * Math.PI;
  const sunElevation = Math.sin(sunAngle);
  const sunAzimuth = Math.PI * 0.15 + Math.max(0, Math.min(1, (decimalHour - 6) / 12.5)) * (Math.PI * 0.7);

  return {
    hour,
    minute,
    formattedTime: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    dayPhase,
    sunElevation,
    sunAzimuth,
  };
}

function decodeWmoCode(code: number): {
  es: string;
  th: string;
  rain: boolean;
  storm: boolean;
} {
  if (code === 0) return { es: 'Despejado', th: 'ท้องฟ้าแจ่มใส', rain: false, storm: false };
  if (code === 1) return { es: 'Mayormente despejado', th: 'แดดออก', rain: false, storm: false };
  if (code === 2) return { es: 'Parcialmente nublado', th: 'มีเมฆบางส่วน', rain: false, storm: false };
  if (code === 3) return { es: 'Nublado', th: 'มีเมฆมาก', rain: false, storm: false };
  if (code === 45 || code === 48) return { es: 'Bruma tropical', th: 'มีหมอก', rain: false, storm: false };
  if (code >= 51 && code <= 57) return { es: 'Llovizna', th: 'ฝนปรอย', rain: true, storm: false };
  if (code >= 61 && code <= 67) return { es: 'Lluvia', th: 'ฝนตก', rain: true, storm: false };
  if (code >= 80 && code <= 82) return { es: 'Chubascos', th: 'ฝนตกเป็นช่วง', rain: true, storm: false };
  if (code >= 95) return { es: 'Tormenta eléctrica', th: 'พายุฝนฟ้าคะนอง', rain: true, storm: true };
  return { es: 'Tropical', th: 'อากาศอบอุ่น', rain: false, storm: false };
}

export function getFallbackWeather(cityId: ThailandCityId): LiveCityWeather {
  const clock = getThailandClockInfo();
  const base = CITY_COORDS[cityId]?.fallbackTemp ?? 30;
  const temp = clock.dayPhase === 'night' ? base - 4 : clock.dayPhase === 'dusk' ? base - 2 : base;
  return {
    cityId,
    temperatureC: temp,
    apparentTempC: temp + 2,
    humidityPct: 68,
    windKmh: 9,
    cloudCoverPct: 28,
    weatherCode: 1,
    conditionEs: clock.dayPhase === 'night' ? 'Noche cálida' : 'Tropical',
    conditionTh: clock.dayPhase === 'night' ? 'กลางคืนอบอุ่น' : 'อากาศดี',
    isRaining: false,
    isThunderstorm: false,
    isDayInApi: clock.dayPhase !== 'night',
    fetchedAt: Date.now(),
    isLive: false,
  };
}

/**
 * Fetches real-time weather for a Thai city via Open-Meteo (100% free, no API key, CORS enabled).
 * Gracefully caches for 15 minutes in localStorage and falls back cleanly if offline.
 */
export async function fetchLiveThaiWeather(cityId: ThailandCityId): Promise<LiveCityWeather> {
  const cacheKey = `${CACHE_KEY_PREFIX}${cityId}`;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as LiveCityWeather;
      if (parsed && Date.now() - parsed.fetchedAt < CACHE_TTL_MS && parsed.isLive) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const coords = CITY_COORDS[cityId] ?? CITY_COORDS.bangkok;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,wind_speed_10m` +
    `&timezone=Asia%2FBangkok`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeoutId);
    if (!res.ok) return getFallbackWeather(cityId);
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
        is_day?: number;
        precipitation?: number;
        rain?: number;
        weather_code?: number;
        cloud_cover?: number;
        wind_speed_10m?: number;
      };
    };
    const cur = data.current;
    if (!cur) return getFallbackWeather(cityId);

    const wCode = Number(cur.weather_code ?? 1);
    const decoded = decodeWmoCode(wCode);
    const hasPrecip = Number(cur.precipitation ?? 0) > 0.1 || Number(cur.rain ?? 0) > 0.1;

    const result: LiveCityWeather = {
      cityId,
      temperatureC: Math.round(Number(cur.temperature_2m ?? coords.fallbackTemp)),
      apparentTempC: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? coords.fallbackTemp)),
      humidityPct: Math.round(Number(cur.relative_humidity_2m ?? 68)),
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 8)),
      cloudCoverPct: Math.round(Number(cur.cloud_cover ?? 25)),
      weatherCode: wCode,
      conditionEs: decoded.es,
      conditionTh: decoded.th,
      isRaining: decoded.rain || hasPrecip,
      isThunderstorm: decoded.storm,
      isDayInApi: Number(cur.is_day ?? 1) === 1,
      fetchedAt: Date.now(),
      isLive: true,
    };

    try {
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      // ignore quota errors
    }
    return result;
  } catch {
    window.clearTimeout(timeoutId);
    return getFallbackWeather(cityId);
  }
}
