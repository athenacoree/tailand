import { Stats } from '../types/game';

export interface LocalActivityItem {
  id: string;
  name: string;
  origin: string;
  description: string;
  cost: number;
  effectLabel: string;
  delta: Partial<Stats>;
  logText: string;
}

export const CAFE_DRINKS: LocalActivityItem[] = [
  {
    id: 'cafe_chayen',
    name: 'Cha Yen (Té helado clásico)',
    origin: 'Callejón Ari',
    description: 'Té negro aromático con leche condensada y hielo picado, cremoso y refrescante.',
    cost: 55,
    effectLabel: '+16 energía · +10 ánimo',
    delta: { energy: 16, sanuk: 10 },
    logText: 'Saboreaste un Cha Yen helado en el café urbano.',
  },
  {
    id: 'cafe_chamanao',
    name: 'Cha Manao (Té con limón)',
    origin: 'Sukhumvit',
    description: 'Infusión fría cítrica ideal para recuperar frescura bajo el sol tropical.',
    cost: 50,
    effectLabel: '+14 energía · +8 salud',
    delta: { energy: 14, health: 8, sanuk: 6 },
    logText: 'Tomaste un refrescante Cha Manao con lima fresca.',
  },
  {
    id: 'cafe_oliang',
    name: 'Café Oliang tradicional',
    origin: 'Mercado antiguo',
    description: 'Café tostado con especias suaves servido bien frío al estilo clásico.',
    cost: 60,
    effectLabel: '+24 energía · +6 ánimo',
    delta: { energy: 24, sanuk: 6 },
    logText: 'Recargaste fuerzas con un auténtico café Oliang.',
  },
  {
    id: 'cafe_matcha',
    name: 'Matcha de coco fresco',
    origin: 'Siam Square',
    description: 'Capa doble de agua de coco dulce y té verde batido al instante.',
    cost: 95,
    effectLabel: '+18 energía · +12 ánimo · +3 rep',
    delta: { energy: 18, sanuk: 12, reputation: 3 },
    logText: 'Pediste un matcha de coco fresco en la terraza.',
  },
  {
    id: 'cafe_nomyen',
    name: 'Nom Yen (Leche rosada)',
    origin: 'Barrio estudiantil',
    description: 'Clásica bebida dulce rosada con aroma de sala y hielo, favorita de las tardes.',
    cost: 45,
    effectLabel: '+10 energía · +14 ánimo',
    delta: { energy: 10, sanuk: 14 },
    logText: 'Compartiste un Nom Yen helado en la mesa exterior.',
  },
];

export const MUAY_THAI_SESSIONS: LocalActivityItem[] = [
  {
    id: 'mt_waikru',
    name: 'Ritual Wai Kru y calentamiento',
    origin: 'Pabellón tradicional',
    description: 'Aprende el saludo ceremonial, salto de cuerda y movilidad de guardias.',
    cost: 120,
    effectLabel: '+10 salud · +4 karma · +4 rep',
    delta: { health: 10, karma: 4, reputation: 4, energy: -14 },
    logText: 'Practicaste Wai Kru y calentamiento en el gimnasio de Muay Thai.',
  },
  {
    id: 'mt_pads',
    name: 'Asaltos con paos (Pads)',
    origin: 'Ring principal',
    description: 'Cinco asaltos intensos de puños, patadas y rodillas con entrenador local.',
    cost: 280,
    effectLabel: '+18 salud · +7 rep · +6 ánimo',
    delta: { health: 18, reputation: 7, sanuk: 6, energy: -24 },
    logText: 'Completaste 5 asaltos en paos con tu entrenador de Muay Thai.',
  },
  {
    id: 'mt_sparring',
    name: 'Sesión técnica amistosa',
    origin: 'Club de campeones',
    description: 'Intercambio técnico controlado para ganar respeto entre atletas del barrio.',
    cost: 390,
    effectLabel: '+16 salud · +12 rep · +10 ánimo',
    delta: { health: 16, reputation: 12, sanuk: 10, energy: -28 },
    logText: 'Participaste en una sesión amistosa de Muay Thai frente al club.',
  },
  {
    id: 'mt_camp',
    name: 'Clínica intensiva con maestro',
    origin: 'Academia del río',
    description: 'Jornada completa de técnica tradicional Mae Mai y acondicionamiento físico.',
    cost: 650,
    effectLabel: '+26 salud · +18 rep · +8 karma',
    delta: { health: 26, reputation: 18, karma: 8, energy: -32 },
    logText: 'Terminaste una clínica intensiva con el maestro de Muay Thai.',
  },
];

export const SPA_TREATMENTS: LocalActivityItem[] = [
  {
    id: 'spa_nuad',
    name: 'Masaje Nuad Thai (60 min)',
    origin: 'Tradición Wat Pho',
    description: 'Estiramientos y presión sobre líneas sen para liberar tensiones y recuperar energía.',
    cost: 320,
    effectLabel: '+34 energía · +14 salud · +12 ánimo',
    delta: { energy: 34, health: 14, sanuk: 12 },
    logText: 'Disfrutaste un masaje Nuad Thai tradicional de una hora.',
  },
  {
    id: 'spa_herbal',
    name: 'Compresa herbal Luk Prakob',
    origin: 'Jardín botánico',
    description: 'Bolsas tibias de hierba limón, cúrcuma y jengibre al vapor para calmar el cuerpo.',
    cost: 480,
    effectLabel: '+28 energía · +22 salud · +15 ánimo',
    delta: { energy: 28, health: 22, sanuk: 15 },
    logText: 'Recibiste un tratamiento tibio de compresas herbales Luk Prakob.',
  },
  {
    id: 'spa_foot',
    name: 'Reflexología de pies con bálsamo',
    origin: 'Callejón tranquilo',
    description: 'Alivio inmediato tras caminar por los mercados y el parque durante todo el día.',
    cost: 220,
    effectLabel: '+24 energía · +10 salud · +10 ánimo',
    delta: { energy: 24, health: 10, sanuk: 10 },
    logText: 'Te relajaste con reflexología tradicional y té de jengibre.',
  },
  {
    id: 'spa_lotus',
    name: 'Ritual aromático de flor de loto',
    origin: 'Suite del jardín',
    description: 'Exfoliación suave, aceites florales y descanso frente al estanque de lotos.',
    cost: 820,
    effectLabel: '+42 energía · +26 salud · +22 ánimo · +6 rep',
    delta: { energy: 42, health: 26, sanuk: 22, reputation: 6 },
    logText: 'Viviste el ritual completo de loto en el spa del jardín.',
  },
];

export const SHRINE_RITUALS: LocalActivityItem[] = [
  {
    id: 'shr_incense',
    name: 'Encender tres varillas de incienso',
    origin: 'San Phra Phum',
    description: 'Gesto cotidiano de respeto al santuario del vecindario antes de empezar la jornada.',
    cost: 0,
    effectLabel: '+6 karma · +5 ánimo',
    delta: { karma: 6, sanuk: 5 },
    logText: 'Encendiste incienso frente al santuario San Phra Phum.',
  },
  {
    id: 'shr_red_soda',
    name: 'Ofrecer bebida roja tradicional',
    origin: 'Costumbre popular',
    description: 'Tradición local muy querida para agradecer favores y pedir buena suerte en los negocios.',
    cost: 35,
    effectLabel: '+10 karma · +8 ánimo · +2 rep',
    delta: { karma: 10, sanuk: 8, reputation: 2 },
    logText: 'Dejaste una ofrenda de bebida roja en la casita de los espíritus.',
  },
  {
    id: 'shr_garland',
    name: 'Colocar guirnalda Phuang Malai',
    origin: 'Artesanas florales',
    description: 'Corona tejida a mano con jazmín fresco y caléndulas doradas.',
    cost: 80,
    effectLabel: '+14 karma · +10 ánimo · +4 rep',
    delta: { karma: 14, sanuk: 10, reputation: 4 },
    logText: 'Colocaste una guirnalda fresca de jazmín en el santuario.',
  },
  {
    id: 'shr_lantern',
    name: 'Farol dorado de gratitud',
    origin: 'Tradición del norte',
    description: 'Aporte simbólico para mantener iluminado el altar del barrio al anochecer.',
    cost: 240,
    effectLabel: '+24 karma · +16 ánimo · +8 rep',
    delta: { karma: 24, sanuk: 16, reputation: 8 },
    logText: 'Dedicaste un farol dorado en el santuario del barrio.',
  },
];

export interface NeighborhoodHome {
  id: string;
  assetId?: string;
  name: string;
  district: string;
  style: string;
  description: string;
  price: number;
  highlight: string;
  colorAccent: string;
}

export const NEIGHBORHOOD_HOMES: NeighborhoodHome[] = [
  {
    id: 'home_modern',
    name: 'Tu Residencia del Canal',
    district: 'Barrio oeste',
    style: 'Villa tropical moderna',
    description: 'Tu vivienda principal con terraza de madera, piscina reflectante y loft luminoso.',
    price: 0,
    highlight: 'Hogar actual incluido',
    colorAccent: '#0B6E69',
  },
  {
    id: 'home_teak',
    name: 'Casa de Teca Moderna',
    district: 'Avenida del sur',
    style: 'Pilotes elevados y veranda',
    description: 'Inspirada en las casas fluviales clásicas pero con ventanales amplios y jardín sombreado.',
    price: 28000,
    highlight: '+18 ánimo diario · +12 rep',
    colorAccent: '#A9764E',
  },
  {
    id: 'home_shophouse',
    name: 'Shophouse Yaowarat',
    district: 'Calle comercial',
    style: 'Local abajo y vivienda arriba',
    description: 'Tres fachadas en tonos pastel con toldos artesanales, balcón y flujo comercial.',
    price: 42000,
    highlight: '+480 ฿/día de renta local',
    colorAccent: '#E07A5F',
  },
  {
    id: 'home_villa',
    assetId: 'prop_house',
    name: 'Villa Sukhumvit',
    district: 'Residencial sur',
    style: 'Minimalismo en dos volúmenes',
    description: 'Amplia casa contemporánea con patio verde, celosías de teca y balcón panorámico.',
    price: 95000,
    highlight: 'Alta plusvalía y prestigio',
    colorAccent: '#0284C7',
  },
  {
    id: 'home_condo',
    assetId: 'prop_condo',
    name: 'Residencial Chao Phraya',
    district: 'Ribera norte',
    style: 'Torre moderna con alberca',
    description: 'Apartamento alto con vista al río, terrazas escalonadas y acceso al tren elevado.',
    price: 58000,
    highlight: '+350 ฿/día de plusvalía',
    colorAccent: '#C88A1E',
  },
];

export const POLICE_SERVICES: LocalActivityItem[] = [
  {
    id: 'pol_directions',
    name: 'Orientación y mapa seguro',
    origin: 'Policía Turística',
    description: 'Consulta las rutas más rápidas, paradas de transporte y consejos del distrito.',
    cost: 0,
    effectLabel: '+6 ánimo · +4 rep',
    delta: { sanuk: 6, reputation: 4 },
    logText: 'La Policía Turística te orientó sobre las rutas del barrio.',
  },
  {
    id: 'pol_escort',
    name: 'Acompañamiento nocturno seguro',
    origin: 'Patrulla del sector',
    description: 'Solicita apoyo de un oficial hasta la estación o tu residencia.',
    cost: 0,
    effectLabel: '+10 ánimo · +6 karma · +3 salud',
    delta: { sanuk: 10, karma: 6, health: 3 },
    logText: 'Un oficial patrullero te acompañó de vuelta con total tranquilidad.',
  },
  {
    id: 'pol_certificate',
    name: 'Registro de buena conducta',
    origin: 'Comisaría del distrito',
    description: 'Certificado cívico útil para empleos ejecutivos y trámites de negocios.',
    cost: 280,
    effectLabel: '+14 rep · +6 karma',
    delta: { reputation: 14, karma: 6 },
    logText: 'Tramitaste tu certificado de buena conducta en la comisaría.',
  },
  {
    id: 'pol_safety_fund',
    name: 'Apoyo a vigilancia vecinal',
    origin: 'Comité del barrio',
    description: 'Contribuye a nuevas farolas solares y seguridad comunitaria en las calles.',
    cost: 500,
    effectLabel: '+18 rep · +15 karma · +8 ánimo',
    delta: { reputation: 18, karma: 15, sanuk: 8 },
    logText: 'Aportaste al programa de farolas y seguridad del vecindario.',
  },
];
