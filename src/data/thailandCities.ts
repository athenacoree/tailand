export type ThailandCityId =
  | 'bangkok'
  | 'chiang_mai'
  | 'phuket'
  | 'ayutthaya'
  | 'khon_kaen'
  | 'pattaya'
  | 'krabi'
  | 'hat_yai';

export interface ThailandCityMeta {
  id: ThailandCityId;
  nameEs: string;
  thaiName: string;
  districtFocus: string;
  regionLabel: string;
  status: 'active' | 'coming_soon';
  summary: string;
  coordinates: string;
  /** Normalized coordinates on the Thailand SVG outline (viewBox 0 0 360 560). */
  mapPos: { x: number; y: number };
  keyLandmarks: string[];
  accentHex: string;
  airportCode: string;
  trainStation: string;
  distanceKmFromBkk: number;
  flightMinutes: number;
  trainMinutes: number;
}

export const THAILAND_CITIES: ThailandCityMeta[] = [
  {
    id: 'bangkok',
    nameEs: 'Bangkok',
    thaiName: 'กรุงเทพมหานคร',
    districtFocus: 'Pathum Wan · Siam · Sam Yan · Banthat Thong',
    regionLabel: 'Centro',
    status: 'active',
    summary:
      'Capital real de Tailandia ya disponible: Siam Square, MBK Center, Wat Pathum Wanaram, BACC, calle gastronómica Banthat Thong, Policía de Pathum Wan, Escuela Triam Udom Suksa, Universidad de Chulalongkorn (campus 3D), Hospital King Chulalongkorn y Parque Lumpini.',
    coordinates: '13.7383° N, 100.5321° E',
    mapPos: { x: 146, y: 266 },
    keyLandmarks: [
      'Universidad de Chulalongkorn (จุฬาลงกรณ์มหาวิทยาลัย)',
      'Siam Paragon & Siam Square (สยามสแควร์)',
      'Banthat Thong · Jeh O (บรรทัดทอง)',
      'MBK Center & BACC (หอศิลป์กรุงเทพฯ)',
      'Wat Pathum Wanaram (วัดปทุมวนาราม)',
      'Policía de Pathum Wan (สน.ปทุมวัน)',
      'Hospital King Chulalongkorn (รพ.จุฬาฯ)',
      'Parque Lumpini (สวนลุมพินี)',
    ],
    accentHex: '#0B6E69',
    airportCode: 'BKK',
    trainStation: 'Krung Thep Aphiwat',
    distanceKmFromBkk: 0,
    flightMinutes: 0,
    trainMinutes: 0,
  },
  {
    id: 'chiang_mai',
    nameEs: 'Chiang Mai',
    thaiName: 'เชียงใหม่',
    districtFocus: 'Ciudad Vieja · Nimman · Doi Suthep',
    regionLabel: 'Norte',
    status: 'active',
    summary:
      'Ciudad 3D real del norte: muralla y foso de la Ciudad Vieja, Puerta Tha Phae, templo dorado Doi Suthep en la colina, cafés artesanales de Nimmanhaemin, Universidad de Chiang Mai (CMU) con lago Ang Kaew y Bazar Nocturno.',
    coordinates: '18.7883° N, 98.9853° E',
    mapPos: { x: 96, y: 92 },
    keyLandmarks: [
      'Puerta Tha Phae (ประตูท่าแพ)',
      'Wat Phra That Doi Suthep',
      'Universidad de Chiang Mai (มช.)',
      'Nimman Road Cafés',
      'Mercado Nocturno Tha Phae',
      'Escuela Yupparaj Wittayalai',
    ],
    accentHex: '#C88A1E',
    airportCode: 'CNX',
    trainStation: 'Estación Chiang Mai',
    distanceKmFromBkk: 685,
    flightMinutes: 75,
    trainMinutes: 660,
  },
  {
    id: 'khon_kaen',
    nameEs: 'Khon Kaen',
    thaiName: 'ขอนแก่น',
    districtFocus: 'Isan · Campus KKU · Bueng Kaen Nakhon',
    regionLabel: 'Noreste',
    status: 'active',
    summary:
      'Ciudad 3D real de Isan: lago Bueng Kaen Nakhon con malecón, templo de 9 niveles Phra Mahathat Kaen Nakhon, Universidad de Khon Kaen (KKU), Museo Nacional y Mercado Nocturno Ton Tann.',
    coordinates: '16.4322° N, 102.8236° E',
    mapPos: { x: 224, y: 172 },
    keyLandmarks: [
      'Phra Mahathat Kaen Nakhon',
      'Lago Bueng Kaen Nakhon',
      'Universidad de Khon Kaen (มข.)',
      'Mercado Nocturno Ton Tann',
      'Central Plaza Khon Kaen',
    ],
    accentHex: '#6D28D9',
    airportCode: 'KKC',
    trainStation: 'Estación Khon Kaen',
    distanceKmFromBkk: 449,
    flightMinutes: 60,
    trainMinutes: 420,
  },
  {
    id: 'ayutthaya',
    nameEs: 'Ayutthaya',
    thaiName: 'พระนครศรีอยุธยา',
    districtFocus: 'Isla Histórica · Río Chao Phraya',
    regionLabel: 'Centro-Norte',
    status: 'active',
    summary:
      'Ciudad 3D real patrimonio histórico: isla rodeada por el río Chao Phraya, prangs de ladrillo de Wat Mahathat, Wat Chaiwatthanaram, Universidad Rajabhat Phranakhon Si Ayutthaya y mercado flotante Ayothaya.',
    coordinates: '14.3532° N, 100.5689° E',
    mapPos: { x: 148, y: 236 },
    keyLandmarks: [
      'Wat Mahathat (วัดมหาธาตุ)',
      'Wat Chaiwatthanaram',
      'Ayutthaya Rajabhat University',
      'Mercado Flotante Ayothaya',
      'Río Chao Phraya',
    ],
    accentHex: '#B45309',
    airportCode: 'AYT',
    trainStation: 'Estación Ayutthaya',
    distanceKmFromBkk: 82,
    flightMinutes: 25,
    trainMinutes: 65,
  },
  {
    id: 'pattaya',
    nameEs: 'Pattaya',
    thaiName: 'พัทยา',
    districtFocus: 'Bahía Este · Chon Buri',
    regionLabel: 'Este',
    status: 'coming_soon',
    summary:
      'Próxima ciudad costera del Golfo de Tailandia: paseo marítimo Beach Road, Santuario de la Verdad, cafés frente a la playa y centros comerciales.',
    coordinates: '12.9236° N, 100.8825° E',
    mapPos: { x: 178, y: 298 },
    keyLandmarks: [
      'Santuario de la Verdad',
      'Beach Road & Jomtien',
      'Mirador Pratamnak Hill',
      'Terminal 21 Pattaya',
    ],
    accentHex: '#0284C7',
    airportCode: 'UTP',
    trainStation: 'Estación Pattaya',
    distanceKmFromBkk: 147,
    flightMinutes: 40,
    trainMinutes: 150,
  },
  {
    id: 'phuket',
    nameEs: 'Phuket',
    thaiName: 'ภูเก็ต',
    districtFocus: 'Old Town · Bahía Chalong · Andamán',
    regionLabel: 'Sur (Andamán)',
    status: 'active',
    summary:
      'Ciudad 3D real costera: casas sino-portuguesas de colores en Thalang Road, templo blanco-dorado Wat Chalong, bahía turquesa del mar de Andamán con botes longtail, campus PSU Phuket y cafés frente al mar.',
    coordinates: '7.8804° N, 98.3923° E',
    mapPos: { x: 86, y: 446 },
    keyLandmarks: [
      'Old Town Thalang Road',
      'Templo Wat Chalong',
      'Playa Kata & Bahía Chalong',
      'PSU Campus Phuket',
      'Policía Costera Phuket',
    ],
    accentHex: '#0284C7',
    airportCode: 'HKT',
    trainStation: 'Muelle / Bus Phuket',
    distanceKmFromBkk: 840,
    flightMinutes: 85,
    trainMinutes: 720,
  },
  {
    id: 'krabi',
    nameEs: 'Krabi',
    thaiName: 'กระบี่',
    districtFocus: 'Ao Nang · Railay',
    regionLabel: 'Sur (Andamán)',
    status: 'coming_soon',
    summary:
      'Próxima ciudad de acantilados de caliza: muelle de Krabi Town, playa Railay, templos en cueva y mercado nocturno costero.',
    coordinates: '8.0863° N, 98.9063° E',
    mapPos: { x: 112, y: 452 },
    keyLandmarks: [
      'Playa Ao Nang & Railay',
      'Templo Wat Tham Suea',
      'Mercado Nocturno Krabi',
      'Mirador de los Acantilados',
    ],
    accentHex: '#0D9488',
    airportCode: 'KBV',
    trainStation: 'Muelle Krabi Town',
    distanceKmFromBkk: 785,
    flightMinutes: 80,
    trainMinutes: 690,
  },
  {
    id: 'hat_yai',
    nameEs: 'Hat Yai',
    thaiName: 'หาดใหญ่',
    districtFocus: 'Songkhla · Campus PSU',
    regionLabel: 'Sur Profundo',
    status: 'coming_soon',
    summary:
      'Próximo centro comercial y universitario del sur: Universidad Prince of Songkla, mercado Kim Yong, estación de tren y gastronomía sureña.',
    coordinates: '7.0086° N, 100.4747° E',
    mapPos: { x: 158, y: 492 },
    keyLandmarks: [
      'Prince of Songkla University',
      'Mercado Kim Yong',
      'Parque Municipal Hat Yai',
      'Estación Central Hat Yai',
    ],
    accentHex: '#4F46E5',
    airportCode: 'HDY',
    trainStation: 'Estación Hat Yai',
    distanceKmFromBkk: 945,
    flightMinutes: 95,
    trainMinutes: 820,
  },
];

export type RegionalCityId = 'chiang_mai' | 'ayutthaya' | 'phuket' | 'khon_kaen';

export interface RegionalBuildingSpec {
  id: string;
  name: string;
  thaiName: string;
  shortLabel: string;
  kind: 'temple' | 'chedi_brick' | 'gate' | 'university' | 'shophouse' | 'cafe' | 'market' | 'police' | 'hospital' | 'mall' | 'hotel' | 'school';
  note: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  accentColor: string;
}

export interface RegionalCityConfig {
  id: RegionalCityId;
  nameEs: string;
  thaiName: string;
  subtitle: string;
  groundHex: string;
  skyDayHex: string;
  waterType: 'moat' | 'river' | 'beach' | 'lake';
  accentHex: string;
  hillPositions: { x: number; z: number; r: number; h: number; color: string }[];
  buildings: RegionalBuildingSpec[];
}

export const REGIONAL_CITY_CONFIGS: Record<RegionalCityId, RegionalCityConfig> = {
  chiang_mai: {
    id: 'chiang_mai',
    nameEs: 'Chiang Mai',
    thaiName: 'เชียงใหม่',
    subtitle: 'Ciudad Vieja · Doi Suthep · Nimman',
    groundHex: '#BEDEC4',
    skyDayHex: '#D8EEF2',
    waterType: 'moat',
    accentHex: '#C88A1E',
    hillPositions: [
      { x: -19, z: -15, r: 9.5, h: 7.5, color: '#5E8E68' },
      { x: -12, z: -19, r: 7.2, h: 5.2, color: '#6E9E75' },
      { x: 18, z: -18, r: 8.5, h: 5.6, color: '#63916B' },
    ],
    buildings: [
      {
        id: 'cm_doi_suthep',
        name: 'Wat Phra That Doi Suthep',
        thaiName: 'วัดพระธาตุดอยสุเทพ',
        shortLabel: 'Doi Suthep',
        kind: 'temple',
        note: 'Templo dorado icónico sobre la montaña sagrada con vistas al valle de Chiang Mai.',
        x: -11.5, z: -9.5, w: 4.4, d: 4.4, h: 7.2, color: '#FAF6EE', accentColor: '#D9A033',
      },
      {
        id: 'cm_tha_phae',
        name: 'Puerta Tha Phae',
        thaiName: 'ประตูท่าแพ',
        shortLabel: 'Tha Phae',
        kind: 'gate',
        note: 'Antigua muralla de ladrillo rojo del siglo XIII, corazón de festivales y mercados.',
        x: 0.4, z: 3.4, w: 5.2, d: 1.8, h: 3.4, color: '#B55B45', accentColor: '#8B3A2B',
      },
      {
        id: 'cm_cmu',
        name: 'Universidad de Chiang Mai (CMU)',
        thaiName: 'มหาวิทยาลัยเชียงใหม่',
        shortLabel: 'CMU',
        kind: 'university',
        note: 'Principal universidad del norte de Tailandia junto al lago Ang Kaew.',
        x: -11.0, z: 2.2, w: 4.8, d: 3.4, h: 4.2, color: '#F8F5F0', accentColor: '#6D28D9',
      },
      {
        id: 'cm_nimman',
        name: 'Cafés de Nimmanhaemin',
        thaiName: 'ถนนนิมมานเหมินท์',
        shortLabel: 'Nimman',
        kind: 'cafe',
        note: 'Distrito moderno de tostadores de café artesanal, galerías y tiendas creativas.',
        x: 10.6, z: -3.2, w: 4.2, d: 3.0, h: 3.2, color: '#F5EFE6', accentColor: '#C88A1E',
      },
      {
        id: 'cm_night_bazaar',
        name: 'Mercado Nocturno Chiang Mai',
        thaiName: 'ไนท์บาซาร์เชียงใหม่',
        shortLabel: 'Night Bazaar',
        kind: 'market',
        note: 'Artesanías Lanna, lámparas de papel y comida norteña Khao Soi.',
        x: 10.6, z: 4.6, w: 4.8, d: 3.2, h: 2.6, color: '#EFE6D8', accentColor: '#C65341',
      },
      {
        id: 'cm_yupparaj',
        name: 'Escuela Yupparaj Wittayalai',
        thaiName: 'โรงเรียนยุพราชวิทยาลัย',
        shortLabel: 'Yupparaj',
        kind: 'school',
        note: 'Histórica escuela pública del centro amurallado de Chiang Mai.',
        x: -0.2, z: -8.6, w: 4.4, d: 2.8, h: 3.4, color: '#F8FAFC', accentColor: '#BE123C',
      },
      {
        id: 'cm_police',
        name: 'Comisaría Mueang Chiang Mai',
        thaiName: 'สภ.เมืองเชียงใหม่',
        shortLabel: 'Policía CM',
        kind: 'police',
        note: 'Estación de policía central del distrito histórico.',
        x: 10.6, z: 10.8, w: 3.8, d: 2.8, h: 3.2, color: '#F8FAFC', accentColor: '#6E1D2A',
      },
      {
        id: 'cm_hospital',
        name: 'Hospital Maharaj Nakorn',
        thaiName: 'รพ.มหาราชนครเชียงใหม่',
        shortLabel: 'Hosp. Suandok',
        kind: 'hospital',
        note: 'Hospital universitario de referencia en todo el norte de Tailandia.',
        x: -10.4, z: 10.4, w: 4.0, d: 3.0, h: 4.4, color: '#FFFFFF', accentColor: '#DC2626',
      },
    ],
  },

  ayutthaya: {
    id: 'ayutthaya',
    nameEs: 'Ayutthaya',
    thaiName: 'พระนครศรีอยุธยา',
    subtitle: 'Isla Histórica · Patrimonio Mundial',
    groundHex: '#CBD8BA',
    skyDayHex: '#E8DFCC',
    waterType: 'river',
    accentHex: '#B45309',
    hillPositions: [],
    buildings: [
      {
        id: 'ay_mahathat',
        name: 'Wat Mahathat',
        thaiName: 'วัดมหาธาตุ',
        shortLabel: 'Wat Mahathat',
        kind: 'chedi_brick',
        note: 'Antiguo monasterio real famoso por sus prangs de ladrillo y la cabeza entre raíces.',
        x: -0.4, z: -3.2, w: 5.2, d: 4.8, h: 6.8, color: '#B4694E', accentColor: '#8C432B',
      },
      {
        id: 'ay_chaiwat',
        name: 'Wat Chaiwatthanaram',
        thaiName: 'วัดไชยวัฒนาราม',
        shortLabel: 'Chaiwatthanaram',
        kind: 'chedi_brick',
        note: 'Majestuoso complejo junto al río Chao Phraya con torre central estilo jemer.',
        x: -10.6, z: -6.2, w: 4.6, d: 4.2, h: 6.2, color: '#A85D42', accentColor: '#7C351E',
      },
      {
        id: 'ay_rajabhat',
        name: 'Ayutthaya Rajabhat University',
        thaiName: 'มรภ.พระนครศรีอยุธยา',
        shortLabel: 'ARU Univ.',
        kind: 'university',
        note: 'Universidad histórica en el corazón verde de la isla de Ayutthaya.',
        x: 9.8, z: -5.2, w: 4.8, d: 3.4, h: 4.0, color: '#F8F6F2', accentColor: '#0B6E69',
      },
      {
        id: 'ay_floating',
        name: 'Mercado Flotante Ayothaya',
        thaiName: 'ตลาดน้ำอโยธยา',
        shortLabel: 'Mercado Flot.',
        kind: 'market',
        note: 'Puestos tradicionales sobre madera, botes con frutas y roti sai mai.',
        x: -9.8, z: 4.8, w: 4.8, d: 3.2, h: 2.6, color: '#C89B6E', accentColor: '#92400E',
      },
      {
        id: 'ay_cafe',
        name: 'Café del Río Ayutthaya',
        thaiName: 'คาเฟ่ริมแม่น้ำ',
        shortLabel: 'Café Río',
        kind: 'cafe',
        note: 'Terraza frente al río Chao Phraya con té helado y algodón de azúcar Roti Sai Mai.',
        x: 9.6, z: 4.8, w: 4.0, d: 3.0, h: 2.8, color: '#F5EFE4', accentColor: '#B45309',
      },
      {
        id: 'ay_police',
        name: 'Policía Histórica Ayutthaya',
        thaiName: 'สภ.พระนครศรีอยุธยา',
        shortLabel: 'Policía',
        kind: 'police',
        note: 'Comisaría central de la isla histórica y seguridad turística.',
        x: 0.4, z: 9.2, w: 3.8, d: 2.8, h: 3.2, color: '#F8FAFC', accentColor: '#6E1D2A',
      },
    ],
  },

  phuket: {
    id: 'phuket',
    nameEs: 'Phuket',
    thaiName: 'ภูเก็ต',
    subtitle: 'Old Town · Bahía Chalong · Mar de Andamán',
    groundHex: '#DCE9C8',
    skyDayHex: '#CFEBF7',
    waterType: 'beach',
    accentHex: '#0284C7',
    hillPositions: [
      { x: -16, z: -15, r: 9, h: 6.2, color: '#4E8F6E' },
      { x: 16, z: -16, r: 8, h: 5.5, color: '#589976' },
    ],
    buildings: [
      {
        id: 'pk_oldtown',
        name: 'Thalang Road · Old Town',
        thaiName: 'ย่านเมืองเก่าภูเก็ต',
        shortLabel: 'Old Town',
        kind: 'shophouse',
        note: 'Casas sino-portuguesas pintadas en pastel con arcos, cafés y tiendas de seda.',
        x: -1.2, z: -5.4, w: 6.2, d: 3.0, h: 3.8, color: '#F5C6A5', accentColor: '#0284C7',
      },
      {
        id: 'pk_chalong',
        name: 'Templo Wat Chalong',
        thaiName: 'วัดฉลอง',
        shortLabel: 'Wat Chalong',
        kind: 'temple',
        note: 'El templo más venerado de Phuket con fachada blanca, roja y tejados dorados.',
        x: -10.8, z: -5.2, w: 4.4, d: 4.2, h: 6.4, color: '#FAF8F4', accentColor: '#D9A033',
      },
      {
        id: 'pk_psu',
        name: 'PSU Campus Phuket',
        thaiName: 'ม.อ. วิทยาเขตภูเก็ต',
        shortLabel: 'PSU Univ.',
        kind: 'university',
        note: 'Campus universitario rodeado de palmeras y colinas verdes en Kathu.',
        x: 9.8, z: -5.4, w: 4.8, d: 3.4, h: 4.2, color: '#FFFFFF', accentColor: '#0B6E69',
      },
      {
        id: 'pk_beach_cafe',
        name: 'Beach Club & Café Kata',
        thaiName: 'คาเฟ่ริมทะเลกะตะ',
        shortLabel: 'Café Bahía',
        kind: 'cafe',
        note: 'Cafetería abierta frente a la bahía turquesa del mar de Andamán.',
        x: -8.6, z: 4.6, w: 4.0, d: 2.8, h: 2.8, color: '#FFFFFF', accentColor: '#0EA5E9',
      },
      {
        id: 'pk_market',
        name: 'Mercado Dominical Lard Yai',
        thaiName: 'หลาดใหญ่ภูเก็ต',
        shortLabel: 'Lard Yai',
        kind: 'market',
        note: 'Gastronomía sureña, helados de coco y artesanías locales.',
        x: 2.0, z: 4.4, w: 4.4, d: 3.0, h: 2.6, color: '#FCE7F3', accentColor: '#E11D48',
      },
      {
        id: 'pk_police',
        name: 'Policía Costera Phuket',
        thaiName: 'สถานีตำรวจภูเก็ต',
        shortLabel: 'Policía PK',
        kind: 'police',
        note: 'Estación de policía turística y patrulla costera de Andamán.',
        x: 10.6, z: 4.4, w: 3.8, d: 2.8, h: 3.2, color: '#F8FAFC', accentColor: '#1E3A5F',
      },
    ],
  },

  khon_kaen: {
    id: 'khon_kaen',
    nameEs: 'Khon Kaen',
    thaiName: 'ขอนแก่น',
    subtitle: 'Isan · Lago Bueng Kaen Nakhon · KKU',
    groundHex: '#CBE0BD',
    skyDayHex: '#D8EDF0',
    waterType: 'lake',
    accentHex: '#6D28D9',
    hillPositions: [
      { x: 18, z: -15, r: 7.5, h: 4.2, color: '#6E9A74' },
    ],
    buildings: [
      {
        id: 'kk_mahathat',
        name: 'Phra Mahathat Kaen Nakhon',
        thaiName: 'พระมหาธาตุแก่นนคร',
        shortLabel: 'Mahathat',
        kind: 'temple',
        note: 'Estupa real de 9 pisos frente al lago Bueng Kaen Nakhon, símbolo de Khon Kaen.',
        x: 0, z: -7.8, w: 4.8, d: 4.8, h: 8.0, color: '#FAF6ED', accentColor: '#D9A033',
      },
      {
        id: 'kk_kku',
        name: 'Universidad de Khon Kaen (KKU)',
        thaiName: 'มหาวิทยาลัยขอนแก่น',
        shortLabel: 'KKU Univ.',
        kind: 'university',
        note: 'Mayor polo universitario de Isan, famosa por su campus arbolado.',
        x: -11.2, z: -4.4, w: 5.0, d: 3.4, h: 4.4, color: '#F8F6F2', accentColor: '#991B1B',
      },
      {
        id: 'kk_central',
        name: 'Central Plaza Khon Kaen',
        thaiName: 'เซ็นทรัล ขอนแก่น',
        shortLabel: 'Central KK',
        kind: 'mall',
        note: 'Gran centro comercial moderno de la región noreste.',
        x: 11.2, z: -4.0, w: 4.6, d: 3.2, h: 4.8, color: '#F1F5F9', accentColor: '#6D28D9',
      },
      {
        id: 'kk_ton_tann',
        name: 'Mercado Nocturno Ton Tann',
        thaiName: 'ตลาดต้นตาล',
        shortLabel: 'Ton Tann',
        kind: 'market',
        note: 'Mercado joven con música en vivo, moda local y comida picante de Isan (Som Tum).',
        x: -10.8, z: 6.4, w: 4.6, d: 3.2, h: 2.6, color: '#F6EEDF', accentColor: '#C88A1E',
      },
      {
        id: 'kk_cafe',
        name: 'Cafés del Lago Kaen Nakhon',
        thaiName: 'คาเฟ่บึงแก่นนคร',
        shortLabel: 'Café Lago',
        kind: 'cafe',
        note: 'Vista panorámica del atardecer dorado sobre el gran lago.',
        x: 10.6, z: 6.4, w: 4.0, d: 2.8, h: 2.8, color: '#FFFFFF', accentColor: '#0B6E69',
      },
      {
        id: 'kk_police',
        name: 'Policía Mueang Khon Kaen',
        thaiName: 'สภ.เมืองขอนแก่น',
        shortLabel: 'Policía KK',
        kind: 'police',
        note: 'Estación central de policía y apoyo vial de Khon Kaen.',
        x: 0.4, z: 10.2, w: 3.8, d: 2.8, h: 3.2, color: '#F8FAFC', accentColor: '#6E1D2A',
      },
    ],
  },
};

export type UniversityRoomId = 'campus' | 'aula' | 'biblioteca' | 'auditorio' | 'comedor';

export interface UniversityRoomMeta {
  id: UniversityRoomId;
  label: string;
  thaiLabel: string;
  subtitle: string;
  accent: string;
}

export const CHULA_ROOMS: UniversityRoomMeta[] = [
  {
    id: 'campus',
    label: 'Campus 3D',
    thaiLabel: 'วิทยาเขตจุฬาฯ',
    subtitle: 'Plan real Pathum Wan · Bus Rosa CU Pop',
    accent: '#DE5B8D',
  },
  {
    id: 'aula',
    label: 'Aula',
    thaiLabel: 'ห้องเรียน',
    subtitle: 'Pizarra digital · Clase universitaria',
    accent: '#0B6E69',
  },
  {
    id: 'biblioteca',
    label: 'Biblioteca',
    thaiLabel: 'หอสมุดกลาง',
    subtitle: 'Maha Thirarachanusorn · Mesas de estudio',
    accent: '#8D5F3C',
  },
  {
    id: 'auditorio',
    label: 'Auditorio',
    thaiLabel: 'หอประชุมจุฬาฯ',
    subtitle: 'Actos solemnes · Emblema Phra Kiao',
    accent: '#991B1B',
  },
  {
    id: 'comedor',
    label: 'Sala Phra Kiao',
    thaiLabel: 'ศาลาพระเกี้ยว',
    subtitle: 'Cafetería central y comida tailandesa',
    accent: '#C88A1E',
  },
];

export interface ChulaBuildingMeta {
  id:
    | 'auditorium'
    | 'maha_chula'
    | 'two_kings'
    | 'library'
    | 'sala_phra_kiao'
    | 'engineering'
    | 'science'
    | 'architecture'
    | 'commerce';
  name: string;
  thaiName: string;
  shortLabel: string;
  note: string;
  position: { x: number; z: number };
  footprint: { w: number; d: number; h: number };
  targetRoom?: UniversityRoomId;
}

// Arranged faithfully along Chulalongkorn's real geographic axes:
// West = Phaya Thai Rd (-x) · East = Henri Dunant Rd (+x)
// North = Rama I / Siam (-z) · South = Rama IV / Sam Yan (+z)
export const CHULA_BUILDINGS: ChulaBuildingMeta[] = [
  {
    id: 'auditorium',
    name: 'Auditorio Principal',
    thaiName: 'หอประชุมจุฬาฯ',
    shortLabel: 'Auditorio',
    note: 'Símbolo neoclásico tailandés frente al eje central del campus.',
    position: { x: 0, z: -8.6 },
    footprint: { w: 7.4, d: 4.4, h: 4.8 },
    targetRoom: 'auditorio',
  },
  {
    id: 'maha_chula',
    name: 'Edificio Maha Chulalongkorn',
    thaiName: 'อาคารมหาจุฬาลงกรณ์',
    shortLabel: 'Artes',
    note: 'Facultad de Artes, arquitectura histórica blanca y tejados dorados.',
    position: { x: -8.2, z: -6.8 },
    footprint: { w: 5.2, d: 3.4, h: 4.2 },
    targetRoom: 'aula',
  },
  {
    id: 'two_kings',
    name: 'Monumento de los Dos Reyes',
    thaiName: 'พระบรมราชานุสาวรีย์สองรัชกาล',
    shortLabel: 'Dos Reyes',
    note: 'Homenaje a Rama V y Rama VI en el corazón de la explanada verde.',
    position: { x: 0, z: -2.0 },
    footprint: { w: 2.8, d: 2.8, h: 3.2 },
  },
  {
    id: 'architecture',
    name: 'Facultad de Arquitectura',
    thaiName: 'คณะสถาปัตยกรรมศาสตร์',
    shortLabel: 'Arquitectura',
    note: 'Eje oeste sobre Phaya Thai Rd junto a Artes.',
    position: { x: -10.8, z: -0.4 },
    footprint: { w: 4.8, d: 3.6, h: 3.8 },
    targetRoom: 'aula',
  },
  {
    id: 'library',
    name: 'Biblioteca Central',
    thaiName: 'หอสมุดกลาง (มหาธีรราชานุสรณ์)',
    shortLabel: 'Biblioteca',
    note: 'Centro de recursos académicos conectado con todas las facultades.',
    position: { x: 7.6, z: -2.4 },
    footprint: { w: 5.6, d: 4.0, h: 4.4 },
    targetRoom: 'biblioteca',
  },
  {
    id: 'science',
    name: 'Facultad de Ciencias',
    thaiName: 'คณะวิทยาศาสตร์',
    shortLabel: 'Ciencias',
    note: 'Laboratorios y aulas en el corredor oeste-central.',
    position: { x: -9.8, z: 6.2 },
    footprint: { w: 4.8, d: 3.4, h: 4.0 },
    targetRoom: 'aula',
  },
  {
    id: 'sala_phra_kiao',
    name: 'Sala Phra Kiao',
    thaiName: 'ศาลาพระเกี้ยว',
    shortLabel: 'Cafetería',
    note: 'Comedor universitario, club estudiantil y librería oficial.',
    position: { x: 0.4, z: 7.2 },
    footprint: { w: 5.8, d: 3.8, h: 3.4 },
    targetRoom: 'comedor',
  },
  {
    id: 'engineering',
    name: 'Facultad de Ingeniería',
    thaiName: 'คณะวิศวกรรมศาสตร์',
    shortLabel: 'Ingeniería',
    note: 'Campus sur-este con aulas técnicas y talleres.',
    position: { x: 9.8, z: 5.8 },
    footprint: { w: 5.4, d: 3.6, h: 4.5 },
    targetRoom: 'aula',
  },
  {
    id: 'commerce',
    name: 'Comercio y Economía',
    thaiName: 'คณะพาณิชยศาสตร์และการบัญชี',
    shortLabel: 'Economía',
    note: 'Junto a Rama IV Rd y MRT Sam Yan.',
    position: { x: 9.4, z: -8.0 },
    footprint: { w: 4.6, d: 3.2, h: 4.1 },
    targetRoom: 'aula',
  },
];
