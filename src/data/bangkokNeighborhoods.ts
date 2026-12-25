import type { CityBuildingId } from '../types/game';

export type NeighborhoodId =
  | 'pathum_wan'
  | 'sam_yan'
  | 'banthat_thong'
  | 'pratunam'
  | 'silom'
  | 'yaowarat';

export type PlaceCategory =
  | 'mall'
  | 'cafe'
  | 'food'
  | 'university'
  | 'school'
  | 'police'
  | 'hospital'
  | 'temple'
  | 'park'
  | 'art'
  | 'transit'
  | 'business';

export interface StreetSegment {
  id: string;
  name: string;
  thaiName: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'main' | 'secondary' | 'rail' | 'water';
  labelX?: number;
  labelY?: number;
  labelRotate?: number;
}

export interface NeighborhoodZone {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  rx?: number;
}

export interface NeighborhoodPlace {
  id: string;
  name: string;
  thaiName: string;
  category: PlaceCategory;
  note: string;
  street: string;
  x: number;
  y: number;
  buildingId?: CityBuildingId;
  sceneTarget?: 'university' | 'park' | 'restaurant' | 'store' | 'home' | 'city';
}

export interface BangkokNeighborhoodMeta {
  id: NeighborhoodId;
  nameEs: string;
  thaiName: string;
  subtitle: string;
  accentHex: string;
  summary: string;
  transitLabel: string;
  streets: StreetSegment[];
  zones: NeighborhoodZone[];
  places: NeighborhoodPlace[];
}

export const PLACE_CATEGORY_META: Record<
  PlaceCategory,
  { label: string; color: string; short: string }
> = {
  mall: { label: 'Centro comercial', color: '#0284C7', short: 'Mall' },
  cafe: { label: 'Cafetería', color: '#B45309', short: 'Café' },
  food: { label: 'Restaurante / Calle', color: '#C65341', short: 'Comida' },
  university: { label: 'Universidad', color: '#DE5B8D', short: 'Univ.' },
  school: { label: 'Escuela', color: '#7C3AED', short: 'Escuela' },
  police: { label: 'Policía', color: '#1E3A5F', short: 'Policía' },
  hospital: { label: 'Hospital', color: '#DC2626', short: 'Salud' },
  temple: { label: 'Templo', color: '#C88A1E', short: 'Templo' },
  park: { label: 'Parque', color: '#0B6E69', short: 'Parque' },
  art: { label: 'Museo / Arte', color: '#0F766E', short: 'Arte' },
  transit: { label: 'BTS / MRT', color: '#334155', short: 'Tren' },
  business: { label: 'Negocio / Oficinas', color: '#475569', short: 'Negocio' },
};

export const BANGKOK_NEIGHBORHOOD_SUMMARIES: Pick<
  BangkokNeighborhoodMeta,
  'id' | 'nameEs' | 'thaiName' | 'subtitle' | 'accentHex'
>[] = [
  {
    id: 'pathum_wan',
    nameEs: 'Siam · Pathum Wan',
    thaiName: 'สยาม · ปทุมวัน',
    subtitle: 'Rama I Rd · BTS Siam',
    accentHex: '#0B6E69',
  },
  {
    id: 'sam_yan',
    nameEs: 'Sam Yan · Chula',
    thaiName: 'สามย่าน · จุฬาฯ',
    subtitle: 'Rama IV Rd · MRT Sam Yan',
    accentHex: '#DE5B8D',
  },
  {
    id: 'banthat_thong',
    nameEs: 'Banthat Thong',
    thaiName: 'ถนนบรรทัดทอง',
    subtitle: 'Capital de comida callejera',
    accentHex: '#C65341',
  },
  {
    id: 'pratunam',
    nameEs: 'Pratunam',
    thaiName: 'ประตูน้ำ',
    subtitle: 'Phetchaburi Rd · Moda',
    accentHex: '#0284C7',
  },
  {
    id: 'silom',
    nameEs: 'Silom · Lumpini',
    thaiName: 'สีลม · สวนลุมพินี',
    subtitle: 'Finanzas · Convent Rd',
    accentHex: '#1E3A5F',
  },
  {
    id: 'yaowarat',
    nameEs: 'Yaowarat · Talat Noi',
    thaiName: 'เยาวราช · ตลาดน้อย',
    subtitle: 'Song Wat Rd · Histórico',
    accentHex: '#B45309',
  },
];

// Each neighborhood map sits in a clean 360x250 coordinate box.
// Loaded on demand by loadNeighborhoodMiniMap() so only the active district renders.
const NEIGHBORHOOD_DATA: Record<NeighborhoodId, BangkokNeighborhoodMeta> = {
  pathum_wan: {
    id: 'pathum_wan',
    nameEs: 'Siam · Pathum Wan',
    thaiName: 'สยาม · ปทุมวัน',
    subtitle: 'Corredor Rama I Rd · Centro comercial y cultural',
    accentHex: '#0B6E69',
    summary:
      'Eje real norte de Bangkok alrededor de la estación BTS Siam: une MBK Center, BACC, Siam Discovery, Siam Center, Siam Paragon, Siam Square, Wat Pathum Wanaram y CentralWorld.',
    transitLabel: 'BTS Siam · BTS National Stadium · BTS Chit Lom',
    zones: [
      { id: 'canal_saen_saep', label: 'Canal Saen Saep', x: 10, y: 18, w: 340, h: 20, fill: '#BAE6FD', stroke: '#7DD3FC', rx: 8 },
      { id: 'siam_sq_zone', label: 'Siam Square Walking St.', x: 124, y: 122, w: 112, h: 52, fill: '#CCFBF1', stroke: '#5EEAD4', rx: 10 },
      { id: 'wat_zone', label: 'Wat Pathum', x: 248, y: 58, w: 46, h: 52, fill: '#FEF3C7', stroke: '#FCD34D', rx: 8 },
    ],
    streets: [
      { id: 'rama1', name: 'Rama I Rd', thaiName: 'ถนนพระรามที่ 1', x1: 10, y1: 112, x2: 350, y2: 112, kind: 'main', labelX: 180, labelY: 104 },
      { id: 'phayathai', name: 'Phaya Thai Rd', thaiName: 'ถนนพญาไท', x1: 86, y1: 14, x2: 86, y2: 240, kind: 'main', labelX: 76, labelY: 196, labelRotate: -90 },
      { id: 'henridunant', name: 'Henri Dunant Rd', thaiName: 'ถนนอังรีดูนังต์', x1: 238, y1: 112, x2: 238, y2: 240, kind: 'main', labelX: 250, labelY: 202, labelRotate: -90 },
      { id: 'ratchadamri', name: 'Ratchadamri Rd', thaiName: 'ถนนราชดำริ', x1: 312, y1: 14, x2: 312, y2: 240, kind: 'main', labelX: 324, labelY: 196, labelRotate: -90 },
      { id: 'bts_line', name: 'BTS Sukhumvit', thaiName: 'รถไฟฟ้า BTS', x1: 10, y1: 116, x2: 350, y2: 116, kind: 'rail' },
    ],
    places: [
      { id: 'jim_thompson', name: 'Casa Museo Jim Thompson', thaiName: 'พิพิธภัณฑ์บ้านจิม ทอมป์สัน', category: 'art', street: 'Soi Kasem San 2', note: 'Arquitectura tradicional de teca y museo de seda tailandesa junto al canal Saen Saep.', x: 50, y: 66 },
      { id: 'bacc', name: 'BACC · Centro de Arte', thaiName: 'หอศิลปวัฒนธรรมแห่งกรุงเทพฯ', category: 'art', street: 'Cruce Pathum Wan', note: 'Galería contemporánea circular de 9 pisos frente a MBK Center.', x: 66, y: 96, buildingId: 'plaza' },
      { id: 'mbk', name: 'MBK Center', thaiName: 'เอ็มบีเค เซ็นเตอร์', category: 'mall', street: 'Phaya Thai & Rama I Rd', note: 'Centro comercial icónico de tecnología, moda, recuerdos y patio de comidas.', x: 64, y: 144, buildingId: 'market' },
      { id: 'siam_discovery', name: 'Siam Discovery', thaiName: 'สยามดิสคัฟเวอรี่', category: 'mall', street: 'Rama I Rd', note: 'Diseño contemporáneo conectado por pasarela con Siam Center.', x: 116, y: 86 },
      { id: 'siam_center', name: 'Siam Center', thaiName: 'สยามเซ็นเตอร์', category: 'mall', street: 'Rama I Rd', note: 'Moda joven tailandesa y estudios creativos junto a BTS Siam.', x: 158, y: 86, buildingId: 'boutique' },
      { id: 'siam_paragon', name: 'Siam Paragon', thaiName: 'สยามพารากอน', category: 'mall', street: 'Rama I Rd', note: 'Mall insignia de Bangkok con Sea Life Bangkok Ocean World en el sótano.', x: 210, y: 86, buildingId: 'boutique' },
      { id: 'wat_pathum', name: 'Wat Pathum Wanaram', thaiName: 'วัดปทุมวนาราม', category: 'temple', street: 'Rama I Rd', note: 'Templo real tranquilo con estanque de loto justo entre Paragon y CentralWorld.', x: 271, y: 84, buildingId: 'temple' },
      { id: 'centralworld', name: 'CentralWorld', thaiName: 'เซ็นทรัลเวิลด์', category: 'mall', street: 'Cruce Ratchaprasong', note: 'Uno de los complejos comerciales más grandes del sudeste asiático.', x: 332, y: 82, sceneTarget: 'store' },
      { id: 'after_you', name: 'After You · Siam Square', thaiName: 'อาฟเตอร์ยู สยามสแควร์วัน', category: 'cafe', street: 'Siam Square One', note: 'Famosa cafetería tailandesa de Shibuya Honey Toast y Kakigori de té Cha Yen.', x: 184, y: 148, buildingId: 'cafe' },
      { id: 'inter_rest', name: 'Inter Restaurant', thaiName: 'ร้านอินเตอร์ สยามสแควร์', category: 'food', street: 'Siam Square Soi 9', note: 'Clásico restaurante de comida tailandesa favorito de estudiantes desde 1981.', x: 144, y: 152, sceneTarget: 'restaurant' },
      { id: 'pw_police', name: 'Policía de Pathum Wan', thaiName: 'สถานีตำรวจนครบาลปทุมวัน', category: 'police', street: 'Henri Dunant / Rama I', note: 'Comisaría metropolitana real encargada del distrito Siam y Chula.', x: 214, y: 198, buildingId: 'police' },
      { id: 'triam_udom', name: 'Escuela Triam Udom Suksa', thaiName: 'โรงเรียนเตรียมอุดมศึกษา', category: 'school', street: 'Phaya Thai Rd', note: 'Prestigiosa escuela pública junto al lado norte de Chulalongkorn.', x: 112, y: 204, buildingId: 'shrine' },
      { id: 'chula_entry', name: 'Entrada Chulalongkorn', thaiName: 'จุฬาลงกรณ์มหาวิทยาลัย', category: 'university', street: 'Phaya Thai / Henri Dunant', note: 'Acceso directo al campus 3D real de Chulalongkorn.', x: 164, y: 218, sceneTarget: 'university' },
    ],
  },

  sam_yan: {
    id: 'sam_yan',
    nameEs: 'Sam Yan · Chula',
    thaiName: 'สามย่าน · จุฬาฯ',
    subtitle: 'Eje académico, hospitalario y urbano en Rama IV Rd',
    accentHex: '#DE5B8D',
    summary:
      'Barrio universitario real entre Phaya Thai Rd, Henri Dunant Rd y Rama IV Rd: reúne el campus completo de Chulalongkorn, Samyan Mitrtown (24h), el mercado antiguo Sam Yan y el Hospital King Chulalongkorn.',
    transitLabel: 'MRT Sam Yan · MRT Si Lom · Bus Rosa CU Pop',
    zones: [
      { id: 'chula_campus_zone', label: 'Campus Chulalongkorn 3D', x: 102, y: 24, w: 132, h: 128, fill: '#FCE7F3', stroke: '#F472B6', rx: 12 },
      { id: 'chula_hospital_zone', label: 'Cruz Roja · Hosp. Chula', x: 256, y: 74, w: 88, h: 78, fill: '#FEE2E2', stroke: '#FCA5A5', rx: 10 },
      { id: 'lumpini_edge', label: 'Parque Lumpini', x: 266, y: 186, w: 80, h: 52, fill: '#D1FAE5', stroke: '#34D399', rx: 10 },
    ],
    streets: [
      { id: 'rama4', name: 'Rama IV Rd', thaiName: 'ถนนพระรามที่ 4', x1: 12, y1: 168, x2: 348, y2: 168, kind: 'main', labelX: 170, labelY: 160 },
      { id: 'phayathai_sy', name: 'Phaya Thai Rd', thaiName: 'ถนนพญาไท', x1: 92, y1: 12, x2: 92, y2: 240, kind: 'main', labelX: 82, labelY: 104, labelRotate: -90 },
      { id: 'henri_sy', name: 'Henri Dunant Rd', thaiName: 'ถนนอังรีดูนังต์', x1: 244, y1: 12, x2: 244, y2: 168, kind: 'main', labelX: 256, labelY: 108, labelRotate: -90 },
      { id: 'mrt_blue', name: 'MRT Blue Line', thaiName: 'รถไฟฟ้า MRT สายสีน้ำเงิน', x1: 12, y1: 174, x2: 348, y2: 174, kind: 'rail' },
    ],
    places: [
      { id: 'cu_aud', name: 'Auditorio Principal CU', thaiName: 'หอประชุมจุฬาฯ', category: 'university', street: 'Eje central del campus', note: 'Edificio ceremonial histórico rodeado de jardines.', x: 166, y: 46, sceneTarget: 'university' },
      { id: 'cu_lib', name: 'Biblioteca Central CU', thaiName: 'หอสมุดกลาง', category: 'university', street: 'Centro de Chulalongkorn', note: 'Salas de estudio digitales y archivo académico.', x: 204, y: 92, sceneTarget: 'university' },
      { id: 'cu_arts', name: 'Artes y Arquitectura', thaiName: 'คณะอักษรฯ · สถาปัตย์ฯ', category: 'university', street: 'Phaya Thai Rd', note: 'Maha Chulalongkorn con tejados dorados tradicionales.', x: 132, y: 84, sceneTarget: 'university' },
      { id: 'patumwan_demo', name: 'Escuela Patumwan Demo', thaiName: 'โรงเรียนสาธิตจุฬาฯ', category: 'school', street: 'Henri Dunant Rd', note: 'Escuela de demostración vinculada a Chulalongkorn.', x: 222, y: 44, buildingId: 'shrine' },
      { id: 'samyan_mitrtown', name: 'Samyan Mitrtown', thaiName: 'สามย่านมิตรทาวน์', category: 'mall', street: 'Cruce Sam Yan (Rama IV)', note: 'Complejo moderno con zona abierta 24h, biblioteca digital y restaurantes.', x: 64, y: 196, buildingId: 'condo' },
      { id: 'chamchuri_sq', name: 'Chamchuri Square', thaiName: 'จัตุรัสจามจุรี', category: 'business', street: 'Phaya Thai & Rama IV', note: 'Torre de oficinas, librerías y cafés conectada al MRT Sam Yan.', x: 136, y: 196, buildingId: 'office' },
      { id: 'old_samyan_mkt', name: 'Mercado Antiguo Sam Yan', thaiName: 'ตลาดสามย่าน', category: 'food', street: 'Chula Soi 9', note: 'Famoso por fideos de pato, mariscos y postres tradicionales.', x: 46, y: 112, buildingId: 'market' },
      { id: 'king_chula_hosp', name: 'Hospital King Chulalongkorn', thaiName: 'โรงพยาบาลจุฬาลงกรณ์', category: 'hospital', street: 'Henri Dunant & Rama IV', note: 'Hospital universitario y Cruz Roja Tailandesa.', x: 300, y: 112, buildingId: 'hospital' },
      { id: 'lumpini_west', name: 'Parque Lumpini 3D', thaiName: 'สวนลุมพินี', category: 'park', street: 'Rama IV Rd', note: 'Pulmón verde central de Bangkok con lago y senderos.', x: 306, y: 212, sceneTarget: 'park' },
      { id: 'mrt_samyan', name: 'Estación MRT Sam Yan', thaiName: 'สถานีสามย่าน', category: 'transit', street: 'Rama IV Rd', note: 'Túnel subterráneo que conecta directamente con Samyan Mitrtown y Chamchuri.', x: 108, y: 170 },
    ],
  },

  banthat_thong: {
    id: 'banthat_thong',
    nameEs: 'Banthat Thong',
    thaiName: 'ถนนบรรทัดทอง',
    subtitle: 'La avenida nocturna de comida callejera de Bangkok',
    accentHex: '#C65341',
    summary:
      'Paralela al oeste de Chulalongkorn y Phaya Thai Rd, Banthat Thong es el barrio gastronómico de moda entre estudiantes y locales: cientos de casas-tienda con letreros neón, postres de leche y tostadas, cerdo crujiente y hot pot.',
    transitLabel: 'BTS National Stadium · Chula Centenary Park',
    zones: [
      { id: 'cu_centenary', label: 'Parque Centenario CU', x: 204, y: 106, w: 120, h: 86, fill: '#D1FAE5', stroke: '#34D399', rx: 12 },
      { id: 'food_strip', label: 'Paseo gastronómico nocturno', x: 96, y: 40, w: 68, h: 176, fill: '#FFEDD5', stroke: '#FB923C', rx: 10 },
    ],
    streets: [
      { id: 'bt_main', name: 'Banthat Thong Rd', thaiName: 'ถนนบรรทัดทอง', x1: 130, y1: 12, x2: 130, y2: 240, kind: 'main', labelX: 118, labelY: 130, labelRotate: -90 },
      { id: 'rama1_bt', name: 'Rama I Rd', thaiName: 'ถนนพระรามที่ 1', x1: 12, y1: 30, x2: 348, y2: 30, kind: 'main', labelX: 256, labelY: 22 },
      { id: 'chula_soi12', name: 'Chula Soi 12', thaiName: 'ซอยจุฬาฯ 12', x1: 130, y1: 146, x2: 348, y2: 146, kind: 'secondary', labelX: 266, labelY: 138 },
      { id: 'rama4_bt', name: 'Rama IV Rd', thaiName: 'ถนนพระรามที่ 4', x1: 12, y1: 222, x2: 348, y2: 222, kind: 'main', labelX: 248, labelY: 214 },
    ],
    places: [
      { id: 'jeh_o', name: 'Jeh O Chula', thaiName: 'เจ๊โอว ข้าวต้มเป็ด', category: 'food', street: 'Chula Soi 22 · Banthat Thong', note: 'Icónico restaurante nocturno famoso por el Mama Tom Yum con cerdo crujiente.', x: 130, y: 178, sceneTarget: 'restaurant' },
      { id: 'juan_leng', name: 'Juan Leng & Guay Jub', thaiName: 'ก๋วยจั๊บบรรทัดทอง', category: 'food', street: 'Banthat Thong Rd', note: 'Shophouse clásico de sopas tailandesas, cerdo crocante y platos nocturnos.', x: 130, y: 118, buildingId: 'house_shophouse' },
      { id: 'milk_toast', name: 'Casas de Leche y Tostada', thaiName: 'ร้านนมสด · ขนมปังปิ้ง', category: 'cafe', street: 'Banthat Thong Rd', note: 'Bares de postres abiertos hasta medianoche con té helado y pan tostado.', x: 130, y: 74, buildingId: 'cafe' },
      { id: 'stadium_bts', name: 'Estadio Nacional', thaiName: 'สนามกีฬาแห่งชาติ', category: 'transit', street: 'Rama I Rd', note: 'Acceso BTS hacia MBK Center y la parte norte de Banthat Thong.', x: 244, y: 46, buildingId: 'market' },
      { id: 'cu_park', name: 'Parque Centenario CU', thaiName: 'อุทยาน 100 ปี จุฬาฯ', category: 'park', street: 'Chula Soi 10', note: 'Parque moderno anti-inundaciones que conecta Banthat Thong con el campus.', x: 264, y: 146, sceneTarget: 'park' },
      { id: 'bt_hotpot', name: 'Hot Pot & Wok Nocturno', thaiName: 'หมูกระทะ · สุกี้บรรทัดทอง', category: 'food', street: 'Rama IV · Sur', note: 'Terrazas al aire libre muy populares entre jóvenes tailandeses.', x: 130, y: 204, sceneTarget: 'restaurant' },
    ],
  },

  pratunam: {
    id: 'pratunam',
    nameEs: 'Pratunam',
    thaiName: 'ประตูน้ำ',
    subtitle: 'Distrito mayorista de moda en Phetchaburi Rd',
    accentHex: '#0284C7',
    summary:
      'Justo al norte de Ratchaprasong y CentralWorld, Pratunam concentra moda mayorista, torres textiles y el célebre arroz con pollo estilo Hainan frente al canal Saen Saep.',
    transitLabel: 'Airport Rail Link Ratchaprarop · BTS Chit Lom',
    zones: [
      { id: 'canal_pt', label: 'Canal Saen Saep (Pier)', x: 10, y: 196, w: 340, h: 22, fill: '#BAE6FD', stroke: '#7DD3FC', rx: 8 },
    ],
    streets: [
      { id: 'phetchaburi', name: 'Phetchaburi Rd', thaiName: 'ถนนเพชรบุรี', x1: 12, y1: 112, x2: 348, y2: 112, kind: 'main', labelX: 90, labelY: 104 },
      { id: 'ratchaprarop', name: 'Ratchaprarop Rd', thaiName: 'ถนนราชปรารภ', x1: 230, y1: 14, x2: 230, y2: 236, kind: 'main', labelX: 242, labelY: 158, labelRotate: -90 },
      { id: 'ratchadamri_pt', name: 'Ratchadamri Rd', thaiName: 'ถนนราชดำริ', x1: 162, y1: 112, x2: 162, y2: 236, kind: 'main', labelX: 150, labelY: 162, labelRotate: -90 },
    ],
    places: [
      { id: 'platinum', name: 'Platinum Fashion Mall', thaiName: 'แพลทินัม แฟชั่น มอลล์', category: 'mall', street: 'Phetchaburi Rd', note: 'Seis pisos dedicados a ropa, calzado y accesorios al por mayor.', x: 112, y: 142, sceneTarget: 'store' },
      { id: 'pratunam_mkt', name: 'Mercado Pratunam', thaiName: 'ตลาดประตูน้ำ', category: 'mall', street: 'Soi Phetchaburi 21', note: 'Laberinto vibrante de tiendas textiles y talleres de sastrería.', x: 194, y: 74, buildingId: 'boutique' },
      { id: 'go_ang', name: 'Go-Ang Chicken Rice', thaiName: 'โกอ่างข้าวมันไก่ประตูน้ำ', category: 'food', street: 'Cruce Pratunam', note: 'Legendario restaurante de arroz con pollo hainanés de uniforme rosa.', x: 204, y: 146, sceneTarget: 'restaurant' },
      { id: 'baiyoke', name: 'Torre Baiyoke II', thaiName: 'ตึกใบหยก 2', category: 'business', street: 'Ratchaprarop Rd', note: 'Mirador panorámico icónico sobre todo Bangkok.', x: 286, y: 60, buildingId: 'office' },
      { id: 'pratunam_pier', name: 'Muelle Pratunam', thaiName: 'ท่าเรือประตูน้ำ', category: 'transit', street: 'Canal Saen Saep', note: 'Lanchas rápidas que cruzan Bangkok este-oeste evitando el tráfico.', x: 162, y: 206 },
    ],
  },

  silom: {
    id: 'silom',
    nameEs: 'Silom · Lumpini',
    thaiName: 'สีลม · สวนลุมพินี',
    subtitle: 'Corredor financiero junto al Parque Lumpini',
    accentHex: '#1E3A5F',
    summary:
      'Al sur de Rama IV Rd, Silom combina rascacielos bancarios, cafeterías de especialidad en Pan Road, comida callejera en Convent Road y el acceso directo al Parque Lumpini.',
    transitLabel: 'BTS Sala Daeng · MRT Si Lom',
    zones: [
      { id: 'lumpini_full', label: 'Parque Lumpini 3D', x: 206, y: 20, w: 138, h: 120, fill: '#D1FAE5', stroke: '#34D399', rx: 14 },
    ],
    streets: [
      { id: 'silom_rd', name: 'Silom Rd', thaiName: 'ถนนสีลม', x1: 12, y1: 148, x2: 240, y2: 148, kind: 'main', labelX: 112, labelY: 140 },
      { id: 'convent_rd', name: 'Convent Rd', thaiName: 'ถนนคอนแวนต์', x1: 166, y1: 148, x2: 166, y2: 236, kind: 'secondary', labelX: 178, labelY: 196, labelRotate: -90 },
      { id: 'pan_rd', name: 'Pan Rd', thaiName: 'ถนนปั้น', x1: 76, y1: 148, x2: 76, y2: 236, kind: 'secondary', labelX: 66, labelY: 196, labelRotate: -90 },
      { id: 'rama4_sl', name: 'Rama IV Rd', thaiName: 'ถนนพระรามที่ 4', x1: 12, y1: 108, x2: 348, y2: 108, kind: 'main', labelX: 120, labelY: 100 },
    ],
    places: [
      { id: 'lumpini_sl', name: 'Parque Lumpini 3D', thaiName: 'สวนลุมพินี', category: 'park', street: 'Rama IV & Witthayu', note: 'Lago con botes, pista de correr, taichí al amanecer y feria.', x: 274, y: 78, sceneTarget: 'park' },
      { id: 'silom_complex', name: 'Silom Complex', thaiName: 'สีลมคอมเพล็กซ์', category: 'mall', street: 'Silom Rd · BTS Sala Daeng', note: 'Centro comercial y torre de oficinas en pleno corredor financiero.', x: 184, y: 148, buildingId: 'office' },
      { id: 'convent_food', name: 'Convent Road Food Strip', thaiName: 'สตรีทฟู้ดถนนคอนแวนต์', category: 'food', street: 'Convent Rd', note: 'Famosos puestos de almuerzo para ejecutivos: pato asado, curry y fideos.', x: 166, y: 204, sceneTarget: 'restaurant' },
      { id: 'pan_cafes', name: 'Cafés de Pan Road', thaiName: 'คาเฟ่ถนนปั้น', category: 'cafe', street: 'Pan Rd', note: 'Calle tranquila llena de cafés de especialidad y templos hindúes.', x: 76, y: 194, buildingId: 'cafe' },
      { id: 'silom_bank', name: 'Distrito Bancario', thaiName: 'ย่านธนาคารสีลม', category: 'business', street: 'Silom Rd', note: 'Sedes bancarias nacionales y comercio internacional.', x: 106, y: 148, buildingId: 'bank' },
    ],
  },

  yaowarat: {
    id: 'yaowarat',
    nameEs: 'Yaowarat · Talat Noi',
    thaiName: 'เยาวราช · ตลาดน้อย',
    subtitle: 'Barrio chino histórico, río Chao Phraya y cafés patrimoniales',
    accentHex: '#B45309',
    summary:
      'El corazón nocturno clásico junto al río Chao Phraya: joyerías de oro en Yaowarat Rd, gastronomía callejera premiada, y el renacer creativo de Song Wat Rd y Talat Noi.',
    transitLabel: 'MRT Wat Mangkon · Chao Phraya Express Pier',
    zones: [
      { id: 'chao_phraya_yw', label: 'Río Chao Phraya', x: 10, y: 180, w: 340, h: 52, fill: '#93C5FD', stroke: '#60A5FA', rx: 12 },
    ],
    streets: [
      { id: 'yaowarat_rd', name: 'Yaowarat Rd', thaiName: 'ถนนเยาวราช', x1: 18, y1: 86, x2: 342, y2: 86, kind: 'main', labelX: 168, labelY: 78 },
      { id: 'charoenkrung', name: 'Charoen Krung Rd', thaiName: 'ถนนเจริญกรุง', x1: 18, y1: 42, x2: 342, y2: 42, kind: 'secondary', labelX: 256, labelY: 34 },
      { id: 'songwat_rd', name: 'Song Wat Rd', thaiName: 'ถนนทรงวาด', x1: 18, y1: 142, x2: 342, y2: 142, kind: 'secondary', labelX: 140, labelY: 134 },
    ],
    places: [
      { id: 'wat_mangkon', name: 'Wat Mangkon Kamalawat', thaiName: 'วัดมังกรกมลาวาส', category: 'temple', street: 'Charoen Krung Rd', note: 'Templo budista chino-tailandés más importante de Bangkok.', x: 164, y: 42, buildingId: 'temple' },
      { id: 'yw_gold', name: 'Tiendas de Oro Yaowarat', thaiName: 'ร้านทองเยาวราช', category: 'business', street: 'Yaowarat Rd', note: 'Famosa avenida comercial de fachadas rojas y doradas.', x: 132, y: 86, buildingId: 'bank' },
      { id: 'yw_night', name: 'Kway Chap & Mariscos', thaiName: 'สตรีทฟู้ดเยาวราช', category: 'food', street: 'Yaowarat Rd', note: 'Sopa picante de fideos enrollados, panecillos tostados y mariscos a la brasa.', x: 226, y: 86, buildingId: 'market' },
      { id: 'songwat_cafe', name: 'Cafés de Song Wat Rd', thaiName: 'คาเฟ่ถนนทรงวาด', category: 'cafe', street: 'Song Wat Rd', note: 'Antiguos almacenes junto al río convertidos en cafeterías de autor.', x: 196, y: 142, buildingId: 'cafe' },
      { id: 'talat_noi', name: 'Talat Noi Arte y Río', thaiName: 'ตลาดน้อย', category: 'art', street: 'Ribera Chao Phraya', note: 'Callejones patrimoniales con murales, cafés y vistas al muelle.', x: 288, y: 162, sceneTarget: 'city' },
    ],
  },
};

const loadedCache = new Map<NeighborhoodId, BangkokNeighborhoodMeta>();

export function getLoadedNeighborhood(id: NeighborhoodId): BangkokNeighborhoodMeta | null {
  return loadedCache.get(id) ?? null;
}

/**
 * Simulates lightweight lazy loading of an individual Bangkok district mini-map
 * (100% offline-safe, zero network calls) so each neighborhood opens smoothly on demand.
 */
export async function loadNeighborhoodMiniMap(
  id: NeighborhoodId
): Promise<BangkokNeighborhoodMeta> {
  const existing = loadedCache.get(id);
  if (existing) return existing;
  await new Promise((resolve) => setTimeout(resolve, 140));
  const data = NEIGHBORHOOD_DATA[id];
  loadedCache.set(id, data);
  return data;
}
