import type { ThailandCityId } from './thailandCities';

export interface ThaiNewsChannel {
  id: string;
  name: string;
  thaiName: string;
  region: 'Nacional' | 'Bangkok' | 'Norte' | 'Isan' | 'Sur';
  url: string;
  note: string;
  accent: string;
}

export const THAI_LIVE_NEWS_CHANNELS: ThaiNewsChannel[] = [
  {
    id: 'news_thaipbs',
    name: 'Thai PBS News',
    thaiName: 'ข่าวไทยพีบีเอส',
    region: 'Nacional',
    url: 'https://www.youtube.com/@ThaiPBSNews/live',
    note: 'Señal pública oficial de noticias, clima y cultura en vivo desde Bangkok.',
    accent: '#0B6E69',
  },
  {
    id: 'news_tnn',
    name: 'TNN Thailand',
    thaiName: 'ทีเอ็นเอ็น ช่อง 16',
    region: 'Nacional',
    url: 'https://www.youtube.com/@TNNThailand/live',
    note: 'Noticias económicas, tráfico en Bangkok y reportes regionales en directo.',
    accent: '#C65341',
  },
  {
    id: 'news_mcot',
    name: 'Thai News Agency (MCOT)',
    thaiName: 'สำนักข่าวไทย',
    region: 'Bangkok',
    url: 'https://www.youtube.com/@TNAMCOT/live',
    note: 'Boletines oficiales, movilidad metropolitana y actualidad nacional.',
    accent: '#1E3A5F',
  },
  {
    id: 'news_nbt',
    name: 'NBT World',
    thaiName: 'เอ็นบีที',
    region: 'Nacional',
    url: 'https://www.youtube.com/@NBTWorld',
    note: 'Canal informativo público de Tailandia en inglés y tailandés.',
    accent: '#2B5A78',
  },
  {
    id: 'news_ch3',
    name: 'Ch3Plus News',
    thaiName: 'เรื่องเล่าเช้านี้',
    region: 'Bangkok',
    url: 'https://www.youtube.com/@MorningNewsTV3',
    note: 'Resumen diario de noticias, eventos locales y pronóstico del tiempo.',
    accent: '#0284C7',
  },
  {
    id: 'news_one31',
    name: 'oneNEWS',
    thaiName: 'สำนักข่าววันนิวส์',
    region: 'Nacional',
    url: 'https://www.youtube.com/@onenews31',
    note: 'Reportajes en vivo, alertas de lluvia y vida cotidiana en las provincias.',
    accent: '#B91C1C',
  },
];

export const CITY_NEWS_BULLETINS: Record<ThailandCityId, string[]> = {
  bangkok: [
    'BTS Sukhumvit y Silom operan con frecuencia normal entre Siam y Asok.',
    'Pathum Wan: ambiente cultural activo hoy en BACC, Siam Square y Chulalongkorn.',
    'Banthat Thong abre sus puestos nocturnos desde las 17:00 hasta medianoche.',
  ],
  chiang_mai: [
    'Muralla y Puerta Tha Phae listas para caminata; vista despejada hacia Doi Suthep.',
    'Cafés de Nimmanhaemin y campus CMU mantienen horario completo de hoy.',
    'Mercado nocturno de la Ciudad Vieja activa iluminación desde el atardecer.',
  ],
  ayutthaya: [
    'Parque Histórico de Ayutthaya con acceso fluvial y paseos junto al río Chao Phraya.',
    'Recuerda visitar Wat Mahathat y Wat Chaiwatthanaram al caer la tarde.',
    'Estación de tren SRT con salidas directas desde Krung Thep Aphiwat.',
  ],
  phuket: [
    'Mar de Andamán y centro histórico sino-portugués activos para recorrer hoy.',
    'Vistas abiertas hacia las colinas y bahías turquesa en la costa oeste.',
    'Consulta siempre el pronóstico en vivo antes de navegar en bote.',
  ],
  khon_kaen: [
    'Malecón de Bueng Kaen Nakhon ideal para caminar y contemplar el lago.',
    'Campus KKU y templo Phra Mahathat Kaen Nakhon abiertos al público.',
    'Mercado Nocturno Ton Tann recibe visitantes con comida típica de Isan.',
  ],
  pattaya: ['Costa del Golfo de Tailandia en preparación para próxima apertura 3D.'],
  krabi: ['Bahías de piedra caliza de Andamán en preparación para próxima apertura 3D.'],
  hat_yai: ['Centro comercial del sur en preparación para próxima apertura 3D.'],
};

export function getNewsForCity(cityId: ThailandCityId): ThaiNewsChannel[] {
  if (cityId === 'bangkok') return THAI_LIVE_NEWS_CHANNELS;
  return [
    THAI_LIVE_NEWS_CHANNELS[0],
    THAI_LIVE_NEWS_CHANNELS[1],
    THAI_LIVE_NEWS_CHANNELS[3],
    THAI_LIVE_NEWS_CHANNELS[5],
  ];
}
