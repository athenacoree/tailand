/**
 * Archivo de preservación (NO ELIMINAR).
 * Aquí se conservan las definiciones, nombres, descripciones y referencias
 * anteriores de edificios y listas de ciudades que fueron reorganizadas o
 * sustituidas al crear la réplica real de Bangkok (Pathum Wan · Siam · Sam Yan).
 * Aunque no se rendericen activamente, permanecen guardadas de forma segura.
 */

export interface LegacyBuildingRecord {
  id: string;
  previousName: string;
  previousShortLabel: string;
  previousDistrictNote: string;
  previousDescription: string;
  replacedBy: string;
  archivedReason: string;
}

export const LEGACY_CITY_BUILDINGS_ARCHIVE: LegacyBuildingRecord[] = [
  {
    id: 'house_shophouse',
    previousName: 'Shophouses Yaowarat',
    previousShortLabel: 'Casas',
    previousDistrictNote: 'Calle comercial',
    previousDescription: 'Fila colorida de tres casas-tienda modernas con balcones y toldos.',
    replacedBy: 'Barrio Banthat Thong · Shophouses',
    archivedReason: 'Alineado con la ubicación real de Banthat Thong al oeste de Chulalongkorn; Yaowarat conserva su propio mini mapa.',
  },
  {
    id: 'house_villa',
    previousName: 'Villa Sukhumvit',
    previousShortLabel: 'Villa',
    previousDistrictNote: 'Residencial sur',
    previousDescription: 'Minimalista en dos volúmenes con patio verde y piscina privada.',
    replacedBy: 'Residencia Sam Yan · Rama IV',
    archivedReason: 'Reubicada dentro de la malla real de Rama IV y barrios de Bangkok.',
  },
  {
    id: 'condo',
    previousName: 'Residencial Chao Phraya',
    previousShortLabel: 'Torre',
    previousDistrictNote: 'Ribera norte',
    previousDescription: 'Edificio residencial escalonado con alberca en la azotea y vista al río.',
    replacedBy: 'Torre Samyan Mitrtown & Condo',
    archivedReason: 'Sustituido por referencia real de Sam Yan manteniendo el acceso residencial.',
  },
  {
    id: 'temple',
    previousName: 'Wat Arun',
    previousShortLabel: 'Templo',
    previousDistrictNote: 'Ribera histórica',
    previousDescription: 'Templo de la ribera del río Chao Phraya.',
    replacedBy: 'Wat Pathum Wanaram (วัดปทุมวนาราม)',
    archivedReason: 'Wat Pathum Wanaram es el templo real ubicado entre Siam Paragon y CentralWorld en Pathum Wan.',
  },
  {
    id: 'shrine',
    previousName: 'Santuario San Phra Phum',
    previousShortLabel: 'Santuario',
    previousDistrictNote: 'Barrio tradicional',
    previousDescription: 'Pequeño santuario de los espíritus del barrio.',
    replacedBy: 'Escuela Triam Udom Suksa (เตรียมอุดมฯ)',
    archivedReason: 'Se dio espacio a la escuela pública real junto al campus de Chulalongkorn.',
  },
  {
    id: 'market',
    previousName: 'Mercado Yaowarat',
    previousShortLabel: 'Mercado',
    previousDistrictNote: 'Comida callejera',
    previousDescription: 'Puestos callejeros nocturnos de Yaowarat.',
    replacedBy: 'MBK Center & Banthat Thong',
    archivedReason: 'El eje real Pathum Wan une MBK Center con la calle gastronómica Banthat Thong; Yaowarat sigue como barrio explorable en mini mapa.',
  },
  {
    id: 'office',
    previousName: 'Torre Siam',
    previousShortLabel: 'Oficinas',
    previousDistrictNote: 'Centro financiero',
    previousDescription: 'Rascacielos moderno de oficinas y negocios.',
    replacedBy: 'Chamchuri Square · Silom',
    archivedReason: 'Nombre real del complejo de oficinas frente a Chulalongkorn y MRT Sam Yan.',
  },
  {
    id: 'boutique',
    previousName: 'Boutique Siam',
    previousShortLabel: 'Boutique',
    previousDistrictNote: 'Moda',
    previousDescription: 'Tienda de ropa tradicional y moderna.',
    replacedBy: 'Siam Paragon & Siam Center',
    archivedReason: 'Integrado con los centros comerciales reales de Rama I Rd.',
  },
  {
    id: 'hospital',
    previousName: 'Hospital Ramathibodi',
    previousShortLabel: 'Hospital',
    previousDistrictNote: 'Salud',
    previousDescription: 'Hospital de referencia de Bangkok.',
    replacedBy: 'Hospital King Chulalongkorn (รพ.จุฬาลงกรณ์)',
    archivedReason: 'Hospital real ubicado en el cruce de Rama IV y Henri Dunant junto a Chula y Lumpini.',
  },
  {
    id: 'cafe',
    previousName: 'Café Cha Yen & Matcha',
    previousShortLabel: 'Café',
    previousDistrictNote: 'Cafetería tailandesa',
    previousDescription: 'Té helado Cha Yen y postres locales.',
    replacedBy: 'After You · Siam Square (สยามสแควร์)',
    archivedReason: 'Cafetería real emblemática de Siam Square One en Bangkok.',
  },
  {
    id: 'police',
    previousName: 'Policía Turística',
    previousShortLabel: 'Policía',
    previousDistrictNote: 'Seguridad ciudadana',
    previousDescription: 'Estación de policía turística y patrullas.',
    replacedBy: 'Policía de Pathum Wan (สน.ปทุมวัน)',
    archivedReason: 'Comisaría metropolitana real del distrito de Pathum Wan.',
  },
  {
    id: 'plaza',
    previousName: 'Mirador del Jardín',
    previousShortLabel: 'Mirador',
    previousDistrictNote: 'Paseo panorámico',
    previousDescription: 'Vistas panorámicas, cambio día/tarde/noche, fuente y barra de té bajo la pérgola.',
    replacedBy: 'Cruce Ratchaprasong & BACC',
    archivedReason: 'Reorganizado con el corredor real de Ratchaprasong y el centro de arte BACC.',
  },
];

export const LEGACY_SIMPLE_CITY_PICKER_NOTE = {
  archivedFrom: 'src/components/CityScene3D.tsx',
  reason: 'Reemplazado por el nuevo mini mapa interactivo de Tailandia con puntos por ciudad (ThailandMiniMapModal.tsx) manteniendo el selector accesible desde la barra de ubicación.',
  previousCitiesCount: 5,
  previousTitle: 'Ciudades de Tailandia',
  previousSubtitle: 'Empezamos por Bangkok (Pathum Wan · Siam)',
};

export const LEGACY_GOVERNMENT_LANDMARKS_ARCHIVE: string[] = [
  'Wat Arun y Wat Pho (Rattanakosin)',
  'Siam Paragon y CentralWorld (Siam)',
  'Mercado de Chatuchak (fin de semana)',
  'Parque Lumpini (pulmón verde)',
  'Yaowarat (barrio comercial nocturno)',
  'Doi Suthep (Chiang Mai)',
  'Old Town y Bahía Chalong (Phuket)',
  'Ribera de Asiatique y jardines',
];
