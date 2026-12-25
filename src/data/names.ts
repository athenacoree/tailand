import { LifeBackgroundOption, RegionId } from '../types/game';

export const FIRST_NAMES = [
  'Niran',
  'Ploy',
  'Somchai',
  'Mali',
  'Arthit',
  'Nok',
  'Kanya',
  'Preecha',
  'Suda',
  'Anan',
  'Chaiya',
  'Laila',
  'Tawan',
  'Pim',
  'Boon',
  'Dao',
];

export const LAST_NAMES = [
  'Srisuk',
  'Wattana',
  'Chaiyaporn',
  'Rattanakorn',
  'Boonma',
  'Pattanakul',
  'Saetang',
  'Lertpanya',
  'Kongsri',
  'Sakulthai',
];

export const STREET_ADDRESSES: Record<RegionId, string[]> = {
  bangkok_riverside: [
    'Soi Charoen Krung 38',
    'Ribera de Chao Phraya, Muelles del Sur',
    'Calle Phra Athit 14',
  ],
  bangkok_sukhumvit: [
    'Sukhumvit Soi 31, Res. Banyan',
    'Sukhumvit Soi 55, Thong Lo',
    'Phrom Phong, Torre Loto 8B',
  ],
  bangkok_yaowarat: [
    'Yaowarat Soi 6, Junto al Mercado',
    'Calle Song Wat 112',
    'Charoen Chai, Casa de Té 4',
  ],
  chiang_mai: [
    'Nimmanhaemin Soi 9',
    'Ciudad Antigua, Calle Rachadamnoen',
    'Barrio Wat Ket, Rivera Ping',
  ],
  phuket: [
    'Old Town, Calle Thalang 42',
    'Bahía Kata, Sendero Coral',
    'Chalong, Residencial Mar Verde',
  ],
  krabi: [
    'Ao Nang Soi 11',
    'Calle Maharaj, Centro de Krabi',
    'Rada de Railay, Casa Palmera',
  ],
  samui: [
    'Fisherman Village, Bophut',
    'Camino Maenam 17',
    'Colina Chaweng Noi',
  ],
};

export const FAMILY_SENDERS = [
  { name: 'Tía Supaporn', city: 'Sídney' },
  { name: 'Primo Kittisak', city: 'Tokio' },
  { name: 'Hermana Anchalee', city: 'Madrid' },
  { name: 'Tío Wichai', city: 'Singapur' },
  { name: 'Prima Pornthip', city: 'Seúl' },
];

export const STARTING_BACKGROUNDS: LifeBackgroundOption[] = [
  {
    id: 'merchant_family',
    title: 'Familia comerciante',
    description: 'Creciste entre puestos familiares, con ahorros iniciales modestos y buen trato comercial.',
    startingBaht: 14500,
    startingRegion: 'bangkok_yaowarat',
    startingJobId: 'street_cook',
    stats: { health: 86, energy: 84, sanuk: 74, karma: 66, reputation: 34 },
    remittanceAmount: 1800,
  },
  {
    id: 'university_scholar',
    title: 'Estudiante en la capital',
    description: 'Llegas con ganas de formarte en la universidad y escalar en el sector tecnológico o turístico.',
    startingBaht: 9500,
    startingRegion: 'bangkok_sukhumvit',
    startingJobId: 'barista',
    stats: { health: 90, energy: 92, sanuk: 78, karma: 60, reputation: 28 },
    remittanceAmount: 2200,
  },
  {
    id: 'island_dreamer',
    title: 'Vida costera',
    description: 'Alta alegría de vivir y experiencia en hospitalidad junto a las bahías y aeropuertos del sur.',
    startingBaht: 12000,
    startingRegion: 'phuket',
    startingJobId: 'tour_guide',
    stats: { health: 92, energy: 88, sanuk: 88, karma: 64, reputation: 30 },
    remittanceAmount: 1650,
  },
  {
    id: 'north_artisan',
    title: 'Tradición de montaña',
    description: 'Criado en el norte entre templos, diseño artesanal y cafés tranquilos frente a la niebla.',
    startingBaht: 11200,
    startingRegion: 'chiang_mai',
    startingJobId: 'cafe_assistant',
    stats: { health: 88, energy: 86, sanuk: 82, karma: 78, reputation: 26 },
    remittanceAmount: 1950,
  },
];

export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function randomPick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
