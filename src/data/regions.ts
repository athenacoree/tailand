import { RegionInfo } from '../types/game';
import bangkokDawn from '../assets/images/scene_bangkok_dawn_1798140478173.jpg';
import airportHub from '../assets/images/scene_airport_hub_1798140478530.jpg';
import northMountains from '../assets/images/scene_north_mountains_1798140479242.jpg';
import islandCoast from '../assets/images/scene_island_coast_1798140479262.jpg';
import nightMarket from '../assets/images/scene_night_market_1798140479951.jpg';

export const SCENE_IMAGES = {
  bangkokDawn,
  airportHub,
  northMountains,
  islandCoast,
  nightMarket,
};

export const REGIONS: RegionInfo[] = [
  {
    id: 'bangkok_riverside',
    name: 'Rattanakosin',
    zoneLabel: 'Casco histórico y río',
    description: 'Templos dorados junto al río Chao Phraya, ferris de pasajeros y brisa suave al amanecer.',
    landmark: 'Wat Arun y Gran Palacio',
    airportCode: 'BKK',
    imageUrl: SCENE_IMAGES.bangkokDawn,
    costMultiplier: 0.95,
    incomeMultiplier: 1.0,
    accentTone: 'jade',
    localTransport: [
      { name: 'Barco naranja por el río', cost: 20, timeHint: '15 min' },
      { name: 'Tuk-tuk local', cost: 120, timeHint: '10 min' },
    ],
    travelCostFromCapital: 60,
  },
  {
    id: 'bangkok_sukhumvit',
    name: 'Sukhumvit',
    zoneLabel: 'Distrito moderno y Skytrain',
    description: 'Cafeterías minimalistas, oficinas internacionales, centros comerciales y acceso directo al BTS.',
    landmark: 'Línea BTS y parques urbanos',
    airportCode: 'BKK',
    imageUrl: SCENE_IMAGES.bangkokDawn,
    costMultiplier: 1.2,
    incomeMultiplier: 1.25,
    accentTone: 'jade',
    localTransport: [
      { name: 'BTS Skytrain', cost: 45, timeHint: '8 min' },
      { name: 'Mototaxi urbano', cost: 60, timeHint: '6 min' },
    ],
    travelCostFromCapital: 50,
  },
  {
    id: 'bangkok_yaowarat',
    name: 'Yaowarat',
    zoneLabel: 'Barrio comercial y mercados',
    description: 'Faroles cálidos, tiendas tradicionales de oro y los puestos nocturnos más concurridos del país.',
    landmark: 'Mercados nocturnos y templos',
    airportCode: 'DMK',
    imageUrl: SCENE_IMAGES.nightMarket,
    costMultiplier: 0.85,
    incomeMultiplier: 1.05,
    accentTone: 'gold',
    localTransport: [
      { name: 'Metro MRT', cost: 35, timeHint: '10 min' },
      { name: 'Tuk-tuk expreso', cost: 100, timeHint: '9 min' },
    ],
    travelCostFromCapital: 45,
  },
  {
    id: 'chiang_mai',
    name: 'Chiang Mai',
    zoneLabel: 'Montañas del norte',
    description: 'Murallas antiguas, talleres de café de altura, ritmo pausado y cielos llenos de faroles en noviembre.',
    landmark: 'Doi Suthep y ciudad amurallada',
    airportCode: 'CNX',
    imageUrl: SCENE_IMAGES.northMountains,
    costMultiplier: 0.78,
    incomeMultiplier: 0.95,
    accentTone: 'lantern',
    localTransport: [
      { name: 'Camioneta roja songthaew', cost: 30, timeHint: '12 min' },
      { name: 'Scooter de alquiler', cost: 180, timeHint: 'Libre' },
    ],
    travelCostFromCapital: 1250,
  },
  {
    id: 'phuket',
    name: 'Phuket',
    zoneLabel: 'Costa de Andamán',
    description: 'Casonas pastel en el casco antiguo, calas turquesa y fuerte actividad turística internacional.',
    landmark: 'Old Town y Bahía Chalong',
    airportCode: 'HKT',
    imageUrl: SCENE_IMAGES.islandCoast,
    costMultiplier: 1.18,
    incomeMultiplier: 1.22,
    accentTone: 'ocean',
    localTransport: [
      { name: 'Ferry costero', cost: 140, timeHint: '25 min' },
      { name: 'Transporte privado', cost: 260, timeHint: '18 min' },
    ],
    travelCostFromCapital: 1550,
  },
  {
    id: 'krabi',
    name: 'Krabi',
    zoneLabel: 'Acantilados y mar turquesa',
    description: 'Paredes de roca caliza, botes de cola larga al amanecer y vida tranquila frente a la bahía.',
    landmark: 'Railay y Ao Nang',
    airportCode: 'HKT',
    imageUrl: SCENE_IMAGES.islandCoast,
    costMultiplier: 0.92,
    incomeMultiplier: 1.02,
    accentTone: 'ocean',
    localTransport: [
      { name: 'Bote longtail', cost: 100, timeHint: '15 min' },
      { name: 'Furgoneta regional', cost: 120, timeHint: '20 min' },
    ],
    travelCostFromCapital: 1450,
  },
  {
    id: 'samui',
    name: 'Koh Samui',
    zoneLabel: 'Isla del golfo',
    description: 'Palmeras junto al mar, aeropuerto ajardinado al aire libre y mercado de pescadores al atardecer.',
    landmark: 'Fisherman Village',
    airportCode: 'USM',
    imageUrl: SCENE_IMAGES.islandCoast,
    costMultiplier: 1.24,
    incomeMultiplier: 1.28,
    accentTone: 'ocean',
    localTransport: [
      { name: 'Moto de paseo', cost: 200, timeHint: 'Libre' },
      { name: 'Lancha de enlace', cost: 180, timeHint: '20 min' },
    ],
    travelCostFromCapital: 2450,
  },
];

export function getRegionById(id: string): RegionInfo {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}
