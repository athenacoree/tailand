import {
  AccessoryItem,
  CityBuildingMeta,
  HairStyleId,
  OutfitItem,
  ShortCourse,
  SocialClassInfo,
} from '../types/game';

export const SKIN_TONES = [
  { id: 'ivory', label: 'Claro cálido', hex: '#F2C9A8' },
  { id: 'honey', label: 'Trigueño dorado', hex: '#DFAC82' },
  { id: 'caramel', label: 'Bronceado suave', hex: '#C68B5F' },
  { id: 'deep', label: 'Moreno cálido', hex: '#9A6342' },
];

export const HAIR_COLORS = [
  { id: 'obsidian', label: 'Negro natural', hex: '#1B1E28' },
  { id: 'espresso', label: 'Castaño oscuro', hex: '#463125' },
  { id: 'chestnut', label: 'Castaño miel', hex: '#7C5438' },
  { id: 'blonde', label: 'Rubio dorado', hex: '#C99F65' },
  { id: 'auburn', label: 'Cobrizo suave', hex: '#8A4331' },
  { id: 'plum', label: 'Borgoña moderno', hex: '#5D3551' },
];

export const HAIR_STYLES: { id: HairStyleId; label: string; hint: string }[] = [
  { id: 'bob', label: 'Bob liso', hint: 'Frente despejada' },
  { id: 'long_wave', label: 'Melena larga', hint: 'Ondas suaves' },
  { id: 'ponytail', label: 'Coleta alta', hint: 'Joven y fresca' },
  { id: 'bun', label: 'Moño alto', hint: 'Elegante' },
  { id: 'short_crop', label: 'Corte moderno', hint: 'Texturizado' },
  { id: 'fade_part', label: 'Clásico raya', hint: 'Degradado limpio' },
];

export const OUTFITS: OutfitItem[] = [
  {
    id: 'out_casual',
    name: 'Casual de verano',
    style: 'Urbano fresco',
    price: 0,
    shirtHex: '#0B6E69',
    pantsHex: '#334155',
    trimHex: '#F8FAFC',
    reputationGain: 0,
    description: 'Camisa ligera de algodón ideal para recorrer mercados y el Skytrain.',
  },
  {
    id: 'out_student',
    name: 'Uniforme universitario',
    style: 'Académico',
    price: 450,
    shirtHex: '#F8FAFC',
    pantsHex: '#1E293B',
    trimHex: '#991B1B',
    reputationGain: 4,
    description: 'Estilo clásico de campus en Chulalongkorn y Thammasat.',
  },
  {
    id: 'out_traditional',
    name: 'Chut Thai ceremonial',
    style: 'Tradicional',
    price: 1850,
    shirtHex: '#C88A1E',
    pantsHex: '#7C2D12',
    trimHex: '#FDE68A',
    reputationGain: 10,
    description: 'Seda tejida con detalles dorados perfecta para templos y Songkran.',
  },
  {
    id: 'out_island',
    name: 'Lino de bahía',
    style: 'Costero',
    price: 980,
    shirtHex: '#0284C7',
    pantsHex: '#E7E5E4',
    trimHex: '#FFFFFF',
    reputationGain: 5,
    description: 'Conjunto fresco para pasear por Phuket, Krabi y Koh Samui.',
  },
  {
    id: 'out_business',
    name: 'Traje ejecutivo Siam',
    style: 'Corporativo',
    price: 3400,
    shirtHex: '#1E293B',
    pantsHex: '#0F172A',
    trimHex: '#D49A2A',
    reputationGain: 14,
    description: 'Sastrería fina para juntas en Sukhumvit o el Parlamento.',
  },
  {
    id: 'out_pilot',
    name: 'Uniforme de aviación',
    style: 'Aeronáutico',
    price: 4900,
    shirtHex: '#0F2B46',
    pantsHex: '#0C1E33',
    trimHex: '#FBBF24',
    reputationGain: 18,
    description: 'Inspirado en la tripulación de los grandes aeropuertos de BKK y DMK.',
  },
];

export const ACCESSORIES: AccessoryItem[] = [
  {
    id: 'acc_none',
    name: 'Sin accesorio',
    kind: 'none',
    colorHex: '#94A3B8',
    price: 0,
    sanukBonus: 0,
    reputationBonus: 0,
    description: 'Aspecto sencillo y despejado.',
  },
  {
    id: 'acc_hat',
    name: 'Sombrero de paja',
    kind: 'hat',
    colorHex: '#E6C27A',
    price: 320,
    sanukBonus: 5,
    reputationBonus: 2,
    description: 'Protege del sol tropical en mercados y playas.',
  },
  {
    id: 'acc_glasses',
    name: 'Gafas de sol modernas',
    kind: 'glasses',
    colorHex: '#1E293B',
    price: 590,
    sanukBonus: 4,
    reputationBonus: 6,
    description: 'Toque elegante en Siam Square y Sukhumvit.',
  },
  {
    id: 'acc_scarf',
    name: 'Bufanda de seda dorada',
    kind: 'scarf',
    colorHex: '#D97706',
    price: 890,
    sanukBonus: 5,
    reputationBonus: 8,
    description: 'Tejida en talleres artesanales de Chiang Mai.',
  },
  {
    id: 'acc_bag',
    name: 'Bolso de cuero urbano',
    kind: 'bag',
    colorHex: '#7C3F2C',
    price: 1250,
    sanukBonus: 4,
    reputationBonus: 9,
    description: 'Práctico para documentos, libros y compras.',
  },
  {
    id: 'acc_garland',
    name: 'Guirnalda phuang malai',
    kind: 'garland',
    colorHex: '#FDE68A',
    price: 260,
    sanukBonus: 9,
    reputationBonus: 5,
    description: 'Tradicional símbolo de respeto, alegría y buena fortuna.',
  },
];

export const SOCIAL_CLASSES: SocialClassInfo[] = [
  {
    id: 'starter',
    label: 'Comienzo modesto',
    minScore: 0,
    description: 'Primeros pasos, ahorros básicos y búsqueda de estabilidad.',
    badgeColor: '#64748B',
  },
  {
    id: 'worker',
    label: 'Trabajador urbano',
    minScore: 22000,
    description: 'Ingresos regulares, dominio del transporte diario y círculo local.',
    badgeColor: '#0284C7',
  },
  {
    id: 'middle',
    label: 'Clase media',
    minScore: 65000,
    description: 'Formación técnica o universitaria, ahorro creciente y viajes frecuentes.',
    badgeColor: '#0B6E69',
  },
  {
    id: 'upper_mid',
    label: 'Profesional consolidado',
    minScore: 160000,
    description: 'Estudios superiores, propiedades o negocios activos y alta reputación.',
    badgeColor: '#B45309',
  },
  {
    id: 'elite',
    label: 'Élite empresarial',
    minScore: 380000,
    description: 'Múltiples empresas, inversiones y presencia en los mejores distritos.',
    badgeColor: '#92400E',
  },
  {
    id: 'notable',
    label: 'Figura distinguida',
    minScore: 700000,
    description: 'Referente cultural, económico y social reconocido en todo el país.',
    badgeColor: '#0F172A',
  },
];

export function getSocialClass(
  baht: number,
  savings: number,
  businessCount: number,
  assetCount: number,
  reputation: number,
  degreeCount: number
): { current: SocialClassInfo; next: SocialClassInfo | null; score: number } {
  const score =
    baht +
    savings +
    businessCount * 55000 +
    assetCount * 42000 +
    reputation * 950 +
    degreeCount * 28000;
  let current = SOCIAL_CLASSES[0];
  let next: SocialClassInfo | null = null;
  for (let i = 0; i < SOCIAL_CLASSES.length; i++) {
    if (score >= SOCIAL_CLASSES[i].minScore) {
      current = SOCIAL_CLASSES[i];
      next = SOCIAL_CLASSES[i + 1] ?? null;
    }
  }
  return { current, next, score };
}

export const SHORT_COURSES: ShortCourse[] = [
  {
    id: 'crs_wai',
    title: 'Etiqueta cultural y saludo wai',
    institution: 'Centro Cultural Rattanakosin',
    cost: 420,
    energyCost: 12,
    reputationGain: 6,
    sanukGain: 8,
    perkLabel: '+6 rep · +8 ánimo · +4 karma',
  },
  {
    id: 'crs_english',
    title: 'Inglés para turismo y aviación',
    institution: 'Instituto de Idiomas Siam',
    cost: 1200,
    energyCost: 18,
    reputationGain: 9,
    sanukGain: 4,
    perkLabel: '+9 reputación profesional',
  },
  {
    id: 'crs_cook',
    title: 'Taller rápido de curry y wok',
    institution: 'Escuela del Mercado Nocturno',
    cost: 850,
    energyCost: 16,
    reputationGain: 5,
    sanukGain: 12,
    perkLabel: '+12 ánimo · +5 reputación',
  },
  {
    id: 'crs_promptpay',
    title: 'Finanzas digitales y PromptPay',
    institution: 'Campus Urbano Sukhumvit',
    cost: 1600,
    energyCost: 16,
    reputationGain: 11,
    sanukGain: 3,
    perkLabel: '+11 reputación comercial',
  },
  {
    id: 'crs_firstaid',
    title: 'Primeros auxilios comunitarios',
    institution: 'Academia de Salud Ramathibodi',
    cost: 980,
    energyCost: 15,
    reputationGain: 8,
    sanukGain: 5,
    perkLabel: '+8 rep · +8 salud',
  },
];

export const BAHT_DENOMINATIONS = [
  { value: 1000, kind: 'bill', color: '#8C6E63', accent: '#E6D8D3', label: 'Billete 1.000 ฿', motif: 'Patrimonio real' },
  { value: 500, kind: 'bill', color: '#7E57C2', accent: '#EAE1F7', label: 'Billete 500 ฿', motif: 'Cultura y templos' },
  { value: 100, kind: 'bill', color: '#C64747', accent: '#FBE4E4', label: 'Billete 100 ฿', motif: 'Historia moderna' },
  { value: 50, kind: 'bill', color: '#2F6DA4', accent: '#E1EEF9', label: 'Billete 50 ฿', motif: 'Navegación y ríos' },
  { value: 20, kind: 'bill', color: '#2E7D5E', accent: '#DFF2E9', label: 'Billete 20 ฿', motif: 'Tradición verde' },
  { value: 10, kind: 'coin', color: '#D4A53A', accent: '#CBD5E1', label: 'Moneda 10 ฿', motif: 'Bimetálica' },
  { value: 5, kind: 'coin', color: '#CBD5E1', accent: '#94A3B8', label: 'Moneda 5 ฿', motif: 'Níquel-cobre' },
  { value: 2, kind: 'coin', color: '#D4B05A', accent: '#F5E4B8', label: 'Moneda 2 ฿', motif: 'Dorada ligera' },
  { value: 1, kind: 'coin', color: '#E2E8F0', accent: '#94A3B8', label: 'Moneda 1 ฿', motif: 'Uso cotidiano' },
];

export function breakdownBaht(amount: number): { denom: (typeof BAHT_DENOMINATIONS)[number]; count: number }[] {
  let rem = Math.max(0, Math.floor(amount));
  const out: { denom: (typeof BAHT_DENOMINATIONS)[number]; count: number }[] = [];
  for (const denom of BAHT_DENOMINATIONS) {
    const count = Math.floor(rem / denom.value);
    if (count > 0) {
      out.push({ denom, count });
      rem -= count * denom.value;
    }
  }
  return out;
}

export const GOVERNMENT_INFO = {
  systemTitle: 'Monarquía Constitucional',
  headOfStateRole: 'El Rey (Jefe de Estado)',
  headOfStateNote: 'Símbolo nacional de unidad y protector de la cultura y las tradiciones.',
  headOfGovRole: 'Primer Ministro (Jefe de Gobierno)',
  headOfGovNote: 'No existe el cargo de presidente: el Primer Ministro dirige el Consejo de Ministros ante la Asamblea Nacional bicameral.',
  parliamentName: 'Sappaya-Sapasathan (Parlamento Nacional)',
  capital: 'Krung Thep Maha Nakhon (Bangkok)',
  provincesCount: 77,
  currencyNote: 'Baht (฿ / THB), dividido en 100 satang (monedas de 25 y 50 satang en uso).',
  landmarks: [
    'Wat Arun y Wat Pho (Rattanakosin)',
    'Siam Paragon y CentralWorld (Siam)',
    'Mercado de Chatuchak (fin de semana)',
    'Parque Lumpini (pulmón verde)',
    'Yaowarat (barrio comercial nocturno)',
    'Doi Suthep (Chiang Mai)',
    'Old Town y Bahía Chalong (Phuket)',
    'Ribera de Asiatique y jardines',
  ],
};

export const CITY_BUILDINGS: CityBuildingMeta[] = [
  {
    id: 'house',
    name: 'Tu Residencia',
    shortLabel: 'Casa',
    districtNote: 'Barrio oeste',
    description: 'Tu hogar actual, resumen de vida, estadísticas y progreso diario.',
    position: { x: -11.8, z: 5.8 },
    footprint: { w: 3.4, d: 3.0, h: 2.9 },
    actionTarget: 'overview',
  },
  {
    id: 'house_teak',
    name: 'Casa de Teca Moderna',
    shortLabel: 'Teca',
    districtNote: 'Barrio residencial sur',
    description: 'Vivienda elevada sobre pilotes con veranda amplia y jardín tropical.',
    position: { x: -11.6, z: 12.0 },
    footprint: { w: 3.4, d: 3.0, h: 3.3 },
    actionTarget: 'housing',
  },
  {
    id: 'house_shophouse',
    name: 'Banthat Thong · Shophouses (บรรทัดทอง)',
    shortLabel: 'Banthat Thong',
    districtNote: 'Calle nocturna de comida y postres',
    description: 'Famosa calle de casas-tienda al oeste de Chula: Jeh O Chula, Juan Leng, tostadas y té helado.',
    position: { x: -4.2, z: 12.0 },
    footprint: { w: 4.8, d: 2.8, h: 3.8 },
    actionTarget: 'housing',
  },
  {
    id: 'house_villa',
    name: 'Residencia Sam Yan · Rama IV',
    shortLabel: 'Sam Yan',
    districtNote: 'Rama IV Rd · Residencial',
    description: 'Vivienda moderna minimalista cerca del MRT Sam Yan y del campus Chulalongkorn.',
    position: { x: 4.4, z: 12.0 },
    footprint: { w: 3.8, d: 3.0, h: 3.4 },
    actionTarget: 'housing',
  },
  {
    id: 'condo',
    name: 'Samyan Mitrtown & Condo (สามย่านมิตรทาวน์)',
    shortLabel: 'Mitrtown',
    districtNote: 'Cruce Sam Yan · Zona 24h',
    description: 'Complejo moderno de apartamentos, zona de estudio 24h y comercios junto a Rama IV Rd.',
    position: { x: 6.6, z: -10.8 },
    footprint: { w: 3.6, d: 3.2, h: 8.8 },
    actionTarget: 'housing',
  },
  {
    id: 'temple',
    name: 'Wat Pathum Wanaram (วัดปทุมวนาราม)',
    shortLabel: 'Wat Pathum',
    districtNote: 'Rama I Rd · Entre Paragon y CentralWorld',
    description: 'Templo real histórico situado entre Siam Paragon y CentralWorld con estanque de loto.',
    position: { x: -11.8, z: -4.4 },
    footprint: { w: 3.8, d: 3.8, h: 6.4 },
    actionTarget: 'temple',
  },
  {
    id: 'shrine',
    name: 'Escuela Triam Udom Suksa (เตรียมอุดมฯ)',
    shortLabel: 'Triam Udom',
    districtNote: 'Phaya Thai Rd · Junto a Chula',
    description: 'Prestigiosa escuela secundaria pública de Bangkok junto al campus de Chulalongkorn.',
    position: { x: -6.8, z: -10.6 },
    footprint: { w: 2.8, d: 2.6, h: 3.2 },
    actionTarget: 'shrine',
  },
  {
    id: 'government',
    name: 'Parlamento Sappaya-Sapasathan',
    shortLabel: 'Gobierno',
    districtNote: 'Distrito Dusit · Bangkok',
    description: 'Conoce la monarquía constitucional, el Primer Ministro y trámites cívicos.',
    position: { x: 0, z: -10.8 },
    footprint: { w: 5.0, d: 3.6, h: 4.8 },
    actionTarget: 'government',
  },
  {
    id: 'spa',
    name: 'Spa & Masaje Nuad Thai',
    shortLabel: 'Spa',
    districtNote: 'Siam · Bienestar',
    description: 'Masaje tradicional, compresas herbales Luk Prakob y baño de loto.',
    position: { x: 12.2, z: -10.6 },
    footprint: { w: 3.6, d: 3.0, h: 2.8 },
    actionTarget: 'spa',
  },
  {
    id: 'university',
    name: 'Universidad de Chulalongkorn (จุฬาลงกรณ์มหาวิทยาลัย)',
    shortLabel: 'Chula Univ. 3D',
    districtNote: 'Pathum Wan · Campus 3D real',
    description: 'Entra al campus 3D real con aulas, Biblioteca Central, Auditorio y Sala Phra Kiao.',
    position: { x: -4.4, z: -2.4 },
    footprint: { w: 4.0, d: 3.2, h: 3.8 },
    actionTarget: 'enter_university',
  },
  {
    id: 'market',
    name: 'MBK Center & Mercado Sam Yan',
    shortLabel: 'MBK Center',
    districtNote: 'Cruce Pathum Wan · Phaya Thai',
    description: 'Icónico centro comercial y patio de comidas: Pad Thai, Som Tum, Tom Yum y tecnología.',
    position: { x: -3.4, z: 5.9 },
    footprint: { w: 4.4, d: 3.0, h: 2.2 },
    actionTarget: 'market',
  },
  {
    id: 'office',
    name: 'Chamchuri Square · Silom',
    shortLabel: 'Chamchuri',
    districtNote: 'Rama IV Rd · MRT Sam Yan',
    description: 'Torre real de oficinas, librerías y negocios frente a Chulalongkorn.',
    position: { x: 4.4, z: -2.4 },
    footprint: { w: 3.6, d: 3.4, h: 7.4 },
    actionTarget: 'jobs',
  },
  {
    id: 'boutique',
    name: 'Siam Paragon & Siam Center',
    shortLabel: 'Siam Paragon',
    districtNote: 'Rama I Rd · BTS Siam',
    description: 'Moda y tiendas reales de Siam: cambia tu ropa, estilo y accesorios en 3D.',
    position: { x: 4.4, z: 5.8 },
    footprint: { w: 3.4, d: 2.8, h: 3.0 },
    actionTarget: 'wardrobe',
  },
  {
    id: 'hospital',
    name: 'Hospital King Chulalongkorn (รพ.จุฬาฯ)',
    shortLabel: 'Hosp. Chula',
    districtNote: 'Rama IV & Henri Dunant Rd',
    description: 'Hospital universitario principal y Cruz Roja de Bangkok.',
    position: { x: 10.8, z: -2.6 },
    footprint: { w: 3.6, d: 3.0, h: 4.2 },
    actionTarget: 'hospital',
  },
  {
    id: 'muaythai',
    name: 'Club Muay Thai Ratchadamnoen',
    shortLabel: 'Muay Thai',
    districtNote: 'Arte marcial tailandés',
    description: 'Pabellón al aire libre con ring tradicional, entrenamiento Wai Kru y paos.',
    position: { x: 17.2, z: -2.6 },
    footprint: { w: 3.6, d: 3.2, h: 3.2 },
    actionTarget: 'muaythai',
  },
  {
    id: 'bank',
    name: 'Banco de Tailandia · Silom (THB)',
    shortLabel: 'Banco',
    districtNote: 'Corredor financiero Silom',
    description: 'Consulta tus billetes y monedas reales, ahorros y clase social.',
    position: { x: 10.8, z: 5.8 },
    footprint: { w: 3.4, d: 2.8, h: 4.0 },
    actionTarget: 'bank',
  },
  {
    id: 'cafe',
    name: 'After You · Siam Square (สยามสแควร์)',
    shortLabel: 'After You',
    districtNote: 'Cafetería real · Siam Square One',
    description: 'Té helado Cha Yen, postres kakigori, Shibuya Honey Toast y matcha fresco.',
    position: { x: 17.2, z: 5.8 },
    footprint: { w: 3.4, d: 2.8, h: 2.8 },
    actionTarget: 'cafe',
  },
  {
    id: 'plaza',
    name: 'BACC & Mirador Ratchaprasong',
    shortLabel: 'BACC · Arte',
    districtNote: 'Rama I Rd · Centro de Arte',
    description: 'Centro de Arte y Cultura de Bangkok: vistas, fuente y barra de té bajo la pérgola.',
    position: { x: 10.9, z: 12.0 },
    footprint: { w: 4.0, d: 3.0, h: 3.4 },
    actionTarget: 'plaza',
  },
  {
    id: 'police',
    name: 'Policía de Pathum Wan (สน.ปทุมวัน)',
    shortLabel: 'Policía PW',
    districtNote: 'Comisaría real · Henri Dunant / MBK',
    description: 'Estación de policía metropolitana de Pathum Wan, patrullas y certificados.',
    position: { x: 17.2, z: 12.0 },
    footprint: { w: 3.4, d: 2.8, h: 3.2 },
    actionTarget: 'police',
  },
  {
    id: 'restaurant',
    name: 'ครัวสยาม · Krua Siam',
    shortLabel: 'Krua Siam',
    districtNote: 'Banthat Thong & Siam · Cocina 3D',
    description: 'Restaurante tailandés con cocina abierta, mesas y turnos de trabajo.',
    position: { x: 16.8, z: -7.0 },
    footprint: { w: 4.4, d: 3.6, h: 3.4 },
    actionTarget: 'enter_restaurant',
  },
  {
    id: 'park',
    name: 'Parque Lumpini (สวนลุมพินี)',
    shortLabel: 'Lumpini 3D',
    districtNote: 'Rama IV Rd · Sala 3D',
    description: 'Entra al parque 3D: fuente de loto, rueda gigante, carrusel, lago y puestos.',
    position: { x: 0.4, z: 2.2 },
    footprint: { w: 4.2, d: 3.6, h: 2.2 },
    actionTarget: 'enter_park',
  },
];
