export type StoreShelfId =
  | 'shelf_electro'
  | 'shelf_hogar'
  | 'shelf_despensa'
  | 'shelf_confort'
  | 'dealer_bay';

export interface StoreShelfMeta {
  id: StoreShelfId;
  title: string;
  shortLabel: string;
  subtitle: string;
  accentHex: string;
  position: { x: number; z: number };
}

export interface StoreCatalogItem {
  id: string;
  shelfId: StoreShelfId;
  name: string;
  price: number;
  description: string;
  perkLabel: string;
  roomHint?: string;
  colorHex: string;
  consumable?: boolean;
  stats?: {
    energy?: number;
    health?: number;
    sanuk?: number;
    reputation?: number;
    karma?: number;
  };
}

export const STORE_SHELVES: StoreShelfMeta[] = [
  {
    id: 'shelf_electro',
    title: 'Electrónica y Electrodomésticos',
    shortLabel: 'Electrónica',
    subtitle: 'TV, aire acondicionado, nevera, lavadora y más',
    accentHex: '#0284C7',
    position: { x: -4.8, z: 1.6 },
  },
  {
    id: 'shelf_hogar',
    title: 'Muebles y Hogar',
    shortLabel: 'Muebles Hogar',
    subtitle: 'Sofá de seda y teca, cama king, lámparas y baño',
    accentHex: '#0B6E69',
    position: { x: 4.8, z: 1.6 },
  },
  {
    id: 'shelf_despensa',
    title: 'Despensa y Necesidades Diarias',
    shortLabel: 'Despensa',
    subtitle: 'Alimentos, agua, café, limpieza y cuidado personal',
    accentHex: '#D97706',
    position: { x: -4.8, z: 5.4 },
  },
  {
    id: 'shelf_confort',
    title: 'Cocina y Confort',
    shortLabel: 'Confort',
    subtitle: 'Licuadora, arrocera, ventilador, alfombra y plantas',
    accentHex: '#7C3AED',
    position: { x: 4.8, z: 5.4 },
  },
  {
    id: 'dealer_bay',
    title: 'Concesionario de Autos',
    shortLabel: 'Concesionario',
    subtitle: 'Autos modernos eléctricos, híbridos y urbanos',
    accentHex: '#C65341',
    position: { x: 0, z: -6.0 },
  },
];

export const STORE_CATALOG: StoreCatalogItem[] = [
  // ESTANTE 1: ELECTRÓNICA Y ELECTRODOMÉSTICOS
  {
    id: 'home_smart_tv',
    shelfId: 'shelf_electro',
    name: 'Smart TV OLED 65"',
    price: 9800,
    description: 'Pantalla 4K con YouTube integrado y modo cine nocturno para tu sala.',
    perkLabel: '+6 diversión · Sala',
    roomHint: 'Sala',
    colorHex: '#0F172A',
    stats: { sanuk: 8, reputation: 4 },
  },
  {
    id: 'home_ac_split',
    shelfId: 'shelf_electro',
    name: 'Aire Acondicionado Inverter',
    price: 7200,
    description: 'Climatización silenciosa para días tropicales calurosos en casa.',
    perkLabel: '+10 energía · Sala y Cuarto',
    roomHint: 'Sala / Cuarto',
    colorHex: '#E2E8F0',
    stats: { energy: 12, health: 4 },
  },
  {
    id: 'home_fridge',
    shelfId: 'shelf_electro',
    name: 'Refrigerador French-Door',
    price: 11500,
    description: 'Doble puerta de acero inoxidable con dispensador de agua fría.',
    perkLabel: '+6 salud · Cocina',
    roomHint: 'Cocina',
    colorHex: '#CBD5E1',
    stats: { health: 6, reputation: 5 },
  },
  {
    id: 'home_microwave',
    shelfId: 'shelf_electro',
    name: 'Microondas Digital',
    price: 1900,
    description: 'Calienta tus platos favoritos en segundos con panel táctil.',
    perkLabel: '+5 energía · Cocina',
    roomHint: 'Cocina',
    colorHex: '#334155',
    stats: { energy: 5 },
  },
  {
    id: 'home_washer',
    shelfId: 'shelf_electro',
    name: 'Lavadora Automática',
    price: 6800,
    description: 'Carga frontal silenciosa instalada junto al área de baño.',
    perkLabel: '+6 salud · Baño',
    roomHint: 'Baño',
    colorHex: '#F1F5F9',
    stats: { health: 6, energy: 6 },
  },
  {
    id: 'home_wifi',
    shelfId: 'shelf_electro',
    name: 'Router Wi-Fi 7 & Altavoz',
    price: 2400,
    description: 'Internet ultrarrápido y sonido envolvente para toda la casa.',
    perkLabel: '+6 diversión · Sala',
    roomHint: 'Sala',
    colorHex: '#1E293B',
    stats: { sanuk: 6, reputation: 2 },
  },

  // ESTANTE 2: MUEBLES Y HOGAR (CATÁLOGO COMPLETO DE LA CASA)
  {
    id: 'home_siam_sofa',
    shelfId: 'shelf_hogar',
    name: 'Sofá Siam de Teca y Seda',
    price: 8500,
    description: 'Sofá artesanal verde esmeralda y dorado con cojines triangulares. Permite sentarte y acostarte.',
    perkLabel: '+12 diversión · Sala',
    roomHint: 'Sala',
    colorHex: '#0B6E69',
    stats: { sanuk: 12, reputation: 6 },
  },
  {
    id: 'home_king_bed',
    shelfId: 'shelf_hogar',
    name: 'Cama King Tapizada',
    price: 9200,
    description: 'Cabecera capitonada con colchón hotelero y cuatro almohadas premium.',
    perkLabel: '+16 energía · Cuarto',
    roomHint: 'Cuarto',
    colorHex: '#0B6E69',
    stats: { energy: 16, health: 4 },
  },
  {
    id: 'home_dining_set',
    shelfId: 'shelf_hogar',
    name: 'Comedor de Teca (6 sillas)',
    price: 7600,
    description: 'Mesa maciza con sillas acolchadas y lámpara lineal cálida.',
    perkLabel: '+5 reputación · Comedor',
    roomHint: 'Comedor',
    colorHex: '#8D5F3C',
    stats: { reputation: 5, sanuk: 5 },
  },
  {
    id: 'home_lamps_switches',
    shelfId: 'shelf_hogar',
    name: 'Set de Lámparas y Encendedores',
    price: 2100,
    description: 'Lámparas de pie, de noche e interruptores inteligentes para cada habitación.',
    perkLabel: '+5 ánimo · Toda la casa',
    roomHint: 'Toda la casa',
    colorHex: '#F59E0B',
    stats: { sanuk: 5, energy: 4 },
  },
  {
    id: 'home_marble_upgrade',
    shelfId: 'shelf_hogar',
    name: 'Lozas Mármol Blanco y Azulejos',
    price: 6400,
    description: 'Piso de mármol blanco con vetas y pintas negras más azulejos brillantes en el baño.',
    perkLabel: '+8 reputación · Casa y Baño',
    roomHint: 'Toda la casa',
    colorHex: '#E5E7EB',
    stats: { reputation: 8, sanuk: 4 },
  },
  {
    id: 'home_art_pack',
    shelfId: 'shelf_hogar',
    name: 'Galería de Cuadros con Marco Dorado',
    price: 3200,
    description: 'Láminas decorativas de música urbana, paisajes del río y botánica tropical.',
    perkLabel: '+6 reputación · Sala y Cuarto',
    roomHint: 'Sala / Cuarto',
    colorHex: '#D9A033',
    stats: { reputation: 6, sanuk: 6 },
  },

  // ESTANTE 3: DESPENSA Y NECESIDADES DIARIAS (CONSUMIBLES)
  {
    id: 'need_rice',
    shelfId: 'shelf_despensa',
    name: 'Saco Arroz Jazmín (5 kg)',
    price: 240,
    description: 'Base esencial para comidas caseras saludables y llenas de energía.',
    perkLabel: '+18 energía · +6 salud',
    roomHint: 'Cocina',
    colorHex: '#FDE68A',
    consumable: true,
    stats: { energy: 18, health: 6 },
  },
  {
    id: 'need_water_pack',
    shelfId: 'shelf_despensa',
    name: 'Pack Agua Mineral (12 uds)',
    price: 120,
    description: 'Hidratación fresca lista para tu dispensador y nevera.',
    perkLabel: '+10 salud · +8 energía',
    roomHint: 'Cocina',
    colorHex: '#38BDF8',
    consumable: true,
    stats: { health: 10, energy: 8 },
  },
  {
    id: 'need_fruit_basket',
    shelfId: 'shelf_despensa',
    name: 'Cesta de Frutas Tropicales',
    price: 210,
    description: 'Mango maduro, papaya, rambután y coco fresco recién cortado.',
    perkLabel: '+14 salud · +8 ánimo',
    roomHint: 'Comedor',
    colorHex: '#FB923C',
    consumable: true,
    stats: { health: 14, sanuk: 8 },
  },
  {
    id: 'need_cha_yen',
    shelfId: 'shelf_despensa',
    name: 'Café y Té Helado Cha Yen',
    price: 160,
    description: 'Mezcla aromática con leche condensada para despertar con buen ánimo.',
    perkLabel: '+20 energía · +10 ánimo',
    roomHint: 'Cocina',
    colorHex: '#D97706',
    consumable: true,
    stats: { energy: 20, sanuk: 10 },
  },
  {
    id: 'need_cleaning_kit',
    shelfId: 'shelf_despensa',
    name: 'Kit de Limpieza y Baño',
    price: 290,
    description: 'Jabón artesanal, toallas suaves, detergente y aroma cítrico para el hogar.',
    perkLabel: '+12 salud · +6 ánimo',
    roomHint: 'Baño',
    colorHex: '#10B981',
    consumable: true,
    stats: { health: 12, sanuk: 6 },
  },
  {
    id: 'need_breakfast',
    shelfId: 'shelf_despensa',
    name: 'Pan Artesanal y Huevos',
    price: 150,
    description: 'Desayuno rápido nutritivo para empezar el día.',
    perkLabel: '+15 energía · +5 salud',
    roomHint: 'Cocina',
    colorHex: '#FCD34D',
    consumable: true,
    stats: { energy: 15, health: 5 },
  },

  // ESTANTE 4: COCINA Y CONFORT
  {
    id: 'home_coffee_maker',
    shelfId: 'shelf_confort',
    name: 'Cafetera Espresso',
    price: 2600,
    description: 'Prepara café recién molido en la isla de tu cocina.',
    perkLabel: '+8 energía · Cocina',
    roomHint: 'Cocina',
    colorHex: '#334155',
    stats: { energy: 8, sanuk: 4 },
  },
  {
    id: 'home_rice_cooker',
    shelfId: 'shelf_confort',
    name: 'Arrocera Digital y Licuadora',
    price: 1850,
    description: 'Dúo indispensable de cocina para batidos tropicales y arroz perfecto.',
    perkLabel: '+6 salud · Cocina',
    roomHint: 'Cocina',
    colorHex: '#E5E7EB',
    stats: { health: 6, energy: 4 },
  },
  {
    id: 'home_tower_fan',
    shelfId: 'shelf_confort',
    name: 'Ventilador Torre Silencioso',
    price: 1450,
    description: 'Circulación de aire elegante para refrescar la sala o comedor.',
    perkLabel: '+5 energía · Sala',
    roomHint: 'Sala',
    colorHex: '#475569',
    stats: { energy: 5 },
  },
  {
    id: 'home_plants_set',
    shelfId: 'shelf_confort',
    name: 'Set de Plantas Monstera',
    price: 980,
    description: 'Macetas de cerámica con follaje verde vivo para dar calma.',
    perkLabel: '+6 ánimo · Toda la casa',
    roomHint: 'Toda la casa',
    colorHex: '#15803D',
    stats: { sanuk: 6, health: 3 },
  },
  {
    id: 'home_led_mirror',
    shelfId: 'shelf_confort',
    name: 'Espejo LED Antivaho',
    price: 2950,
    description: 'Iluminación perimetral suave para el tocador y el baño.',
    perkLabel: '+5 reputación · Baño',
    roomHint: 'Baño',
    colorHex: '#7DD3FC',
    stats: { reputation: 5, sanuk: 3 },
  },

  // CONCESIONARIO DE AUTOS (PARTE TRASERA DE LA TIENDA)
  {
    id: 'car_etuktuk',
    shelfId: 'dealer_bay',
    name: 'E-TukTuk Urbano Eléctrico',
    price: 22000,
    description: 'Ágil, 100% eléctrico con toldo panorámico y puerto USB. Ideal para moverte por el barrio.',
    perkLabel: '+10 rep · Vehículo propio',
    roomHint: 'Concesionario',
    colorHex: '#0B6E69',
    stats: { reputation: 10, sanuk: 14 },
  },
  {
    id: 'car_ev_sedan',
    shelfId: 'dealer_bay',
    name: 'Sedán Deportivo Eléctrico',
    price: 64000,
    description: 'Diseño aerodinámico perlado, techo de cristal y autonomía extendida de lujo.',
    perkLabel: '+22 rep · Deportivo EV',
    roomHint: 'Concesionario',
    colorHex: '#1E293B',
    stats: { reputation: 22, sanuk: 20 },
  },
  {
    id: 'car_luxury_suv',
    shelfId: 'dealer_bay',
    name: 'SUV Ejecutivo Híbrido',
    price: 89000,
    description: 'Amplio interior de cuero, asistencia inteligente y potencia para viajes largos.',
    perkLabel: '+30 rep · Tope de gama',
    roomHint: 'Concesionario',
    colorHex: '#991B1B',
    stats: { reputation: 30, sanuk: 24 },
  },
];
