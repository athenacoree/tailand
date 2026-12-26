export type BuildCategory = 'structure' | 'openings' | 'furniture' | 'outdoor';

export interface BuildMaterialSwatch {
  id: string;
  label: string;
  hex: string;
  roughness: number;
  metalness: number;
  opacity?: number;
}

export const BUILD_MATERIALS: BuildMaterialSwatch[] = [
  { id: 'plaster_white', label: 'Estuco Blanco', hex: '#F4F1EA', roughness: 0.85, metalness: 0.0 },
  { id: 'warm_concrete', label: 'Concreto Cálido', hex: '#B9B2A8', roughness: 0.82, metalness: 0.05 },
  { id: 'marble_cream', label: 'Mármol Crema', hex: '#EFECE6', roughness: 0.18, metalness: 0.08 },
  { id: 'marble_black', label: 'Mármol Negro', hex: '#1E242B', roughness: 0.15, metalness: 0.18 },
  { id: 'teak_wood', label: 'Madera Teca', hex: '#8B5A2B', roughness: 0.56, metalness: 0.04 },
  { id: 'oak_light', label: 'Roble Claro', hex: '#C8A377', roughness: 0.6, metalness: 0.02 },
  { id: 'terracotta', label: 'Teja Tailandesa', hex: '#C2572C', roughness: 0.62, metalness: 0.05 },
  { id: 'gold_leaf', label: 'Hoja de Oro', hex: '#D4AF37', roughness: 0.24, metalness: 0.86 },
  { id: 'jade_tile', label: 'Azulejo Jade', hex: '#0E7C74', roughness: 0.28, metalness: 0.12 },
  { id: 'glass_clear', label: 'Vidrio Claro', hex: '#CBE9F5', roughness: 0.08, metalness: 0.1, opacity: 0.36 },
  { id: 'charcoal_steel', label: 'Acero Oscuro', hex: '#2B313A', roughness: 0.35, metalness: 0.72 },
  { id: 'brick_red', label: 'Ladrillo', hex: '#9E4B39', roughness: 0.88, metalness: 0.0 },
  { id: 'grass', label: 'Césped', hex: '#528A47', roughness: 0.94, metalness: 0.0 },
  { id: 'water_pool', label: 'Agua Piscina', hex: '#26B6D4', roughness: 0.12, metalness: 0.05, opacity: 0.72 },
  { id: 'sakura_pink', label: 'Rosa Pastel', hex: '#F3B8C8', roughness: 0.75, metalness: 0.0 },
  { id: 'cream_silk', label: 'Seda Crema', hex: '#EAE0CE', roughness: 0.7, metalness: 0.02 },
];

export type BuildItemKind =
  | 'floor'
  | 'wall'
  | 'pillar'
  | 'roof_flat'
  | 'roof_thai'
  | 'roof_pitched'
  | 'door'
  | 'window'
  | 'stairs'
  | 'glb';

export interface BuildCatalogItem {
  id: string;
  label: string;
  category: BuildCategory;
  kind: BuildItemKind;
  w: number;
  h: number;
  d: number;
  defaultMatId: string;
  glbPath?: string;
  targetH?: number;
  cost: number;
  emoji: string;
}

export const BUILD_CATALOG: BuildCatalogItem[] = [
  // Structure
  { id: 'floor_tile', label: 'Piso 2×2', category: 'structure', kind: 'floor', w: 2, h: 0.16, d: 2, defaultMatId: 'marble_cream', cost: 120, emoji: '⬜' },
  { id: 'wall_std', label: 'Muro 2m', category: 'structure', kind: 'wall', w: 2, h: 2.4, d: 0.22, defaultMatId: 'plaster_white', cost: 180, emoji: '🧱' },
  { id: 'wall_half', label: 'Muro Bajo', category: 'structure', kind: 'wall', w: 2, h: 1.1, d: 0.22, defaultMatId: 'warm_concrete', cost: 110, emoji: '▭' },
  { id: 'pillar_round', label: 'Columna', category: 'structure', kind: 'pillar', w: 0.34, h: 2.5, d: 0.34, defaultMatId: 'gold_leaf', cost: 140, emoji: '🏛️' },
  { id: 'roof_flat', label: 'Techo Plano', category: 'structure', kind: 'roof_flat', w: 2.3, h: 0.24, d: 2.3, defaultMatId: 'warm_concrete', cost: 190, emoji: '▬' },
  { id: 'roof_pitched', label: 'Techo 2 Aguas', category: 'structure', kind: 'roof_pitched', w: 2.5, h: 1.35, d: 2.5, defaultMatId: 'teak_wood', cost: 260, emoji: '🏠' },
  { id: 'roof_thai', label: 'Techo Tailandés', category: 'structure', kind: 'roof_thai', w: 2.8, h: 1.75, d: 2.8, defaultMatId: 'terracotta', cost: 420, emoji: '🛕' },
  { id: 'stairs_mod', label: 'Escalera', category: 'structure', kind: 'stairs', w: 1.6, h: 2.2, d: 2.2, defaultMatId: 'oak_light', cost: 310, emoji: '🪜' },
  // Openings
  { id: 'door_mod', label: 'Puerta Madera', category: 'openings', kind: 'door', w: 1.05, h: 2.15, d: 0.16, defaultMatId: 'teak_wood', cost: 220, emoji: '🚪' },
  { id: 'window_glass', label: 'Ventanal Vidrio', category: 'openings', kind: 'window', w: 2.0, h: 1.9, d: 0.12, defaultMatId: 'glass_clear', cost: 240, emoji: '🪟' },
  // High-detail CC0 Modern Furniture GLBs
  { id: 'furn_l_sofa', label: 'Sofá en L', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_l_sofa.glb', w: 2.6, h: 0.88, d: 1.8, targetH: 0.92, defaultMatId: 'cream_silk', cost: 650, emoji: '🛋️' },
  { id: 'furn_king_bed', label: 'Cama King', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_king_bed.glb', w: 2.1, h: 1.2, d: 2.2, targetH: 1.15, defaultMatId: 'cream_silk', cost: 780, emoji: '🛏️' },
  { id: 'furn_glass_table', label: 'Mesa Cristal', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_glass_table.glb', w: 1.4, h: 0.48, d: 0.85, targetH: 0.48, defaultMatId: 'glass_clear', cost: 320, emoji: '🪟' },
  { id: 'furn_dining_set', label: 'Comedor', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_dining_set.glb', w: 2.0, h: 0.95, d: 1.4, targetH: 0.92, defaultMatId: 'oak_light', cost: 690, emoji: '🍽️' },
  { id: 'furn_chandelier', label: 'Lámpara Cristal', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_chandelier.glb', w: 1.1, h: 1.1, d: 1.1, targetH: 0.95, defaultMatId: 'gold_leaf', cost: 890, emoji: '💡' },
  { id: 'furn_bathtub', label: 'Bañera Moderna', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_bathtub.glb', w: 1.7, h: 0.68, d: 0.9, targetH: 0.68, defaultMatId: 'plaster_white', cost: 740, emoji: '🛁' },
  { id: 'furn_fridge', label: 'Nevera Doble', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_fridge.glb', w: 0.95, h: 1.9, d: 0.8, targetH: 1.88, defaultMatId: 'charcoal_steel', cost: 620, emoji: '🧊' },
  { id: 'furn_bistro_table', label: 'Mesa Café', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_bistro_table.glb', w: 1.1, h: 0.78, d: 1.1, targetH: 0.8, defaultMatId: 'teak_wood', cost: 280, emoji: '☕' },
  { id: 'furn_cat_tree', label: 'Árbol Gatos', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_cat_tree.glb', w: 0.8, h: 1.35, d: 0.8, targetH: 1.35, defaultMatId: 'oak_light', cost: 290, emoji: '🐱' },
  { id: 'furn_pet_bowl', label: 'Plato Mascota', category: 'furniture', kind: 'glb', glbPath: 'assets/furniture/furn_pet_bowl.glb', w: 0.45, h: 0.22, d: 0.45, targetH: 0.22, defaultMatId: 'plaster_white', cost: 85, emoji: '🥣' },
  // Outdoor
  { id: 'furn_pool', label: 'Piscina', category: 'outdoor', kind: 'glb', glbPath: 'assets/furniture/furn_pool.glb', w: 4.5, h: 0.45, d: 3.0, targetH: 0.42, defaultMatId: 'water_pool', cost: 1850, emoji: '🏊' },
  { id: 'furn_rattan_swing', label: 'Columpio Ratán', category: 'outdoor', kind: 'glb', glbPath: 'assets/furniture/furn_rattan_swing.glb', w: 1.25, h: 1.85, d: 1.25, targetH: 1.85, defaultMatId: 'oak_light', cost: 520, emoji: '🪑' },
  { id: 'furn_bamboo_fence', label: 'Cerca Bambú', category: 'outdoor', kind: 'glb', glbPath: 'assets/furniture/furn_bamboo_fence.glb', w: 2.2, h: 1.5, d: 0.25, targetH: 1.48, defaultMatId: 'teak_wood', cost: 160, emoji: '🎋' },
];

export interface PlacedBuildPiece {
  uid: string;
  itemId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  heightScale: number;
  matId: string;
}

export interface LandLotInfo {
  id: string;
  name: string;
  district: string;
  sizeLabel: string;
  price: number;
  defaultTemplate: BuildTemplateId;
  description: string;
}

export const PURCHASABLE_LOTS: LandLotInfo[] = [
  {
    id: 'lot_sukhumvit',
    name: 'Lote Sukhumvit Soi 24',
    district: 'Bangkok · Zona Residencial Moderna',
    sizeLabel: '14 × 14 m',
    price: 4500,
    defaultTemplate: 'empty',
    description: 'Terreno vacío listo para diseñar tu villa, negocio o apartamento moderno desde cero.',
  },
  {
    id: 'lot_ari',
    name: 'Esquina Café Ari',
    district: 'Bangkok · Distrito Creativo',
    sizeLabel: '14 × 14 m',
    price: 6800,
    defaultTemplate: 'cafe',
    description: 'Incluye base moderna para cafetería con mesas bistro y ventanales de cristal.',
  },
  {
    id: 'lot_riverside',
    name: 'Solar Chao Phraya',
    district: 'Bangkok · Ribera Histórica',
    sizeLabel: '16 × 16 m',
    price: 9200,
    defaultTemplate: 'temple',
    description: 'Parcela premium junto al río ideal para un santuario o templo tailandés dorado.',
  },
  {
    id: 'lot_villa_moderna',
    name: 'Residencia Siam Villa',
    district: 'Bangkok · Condominio Privado',
    sizeLabel: '16 × 16 m',
    price: 0,
    defaultTemplate: 'modern_house',
    description: 'Tu lote principal con casa moderna editable: cambia muros, materiales, techos y muebles.',
  },
];

export type BuildTemplateId = 'empty' | 'modern_house' | 'temple' | 'cafe';

function mk(
  itemId: string,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  matId?: string,
  scale = 1,
  heightScale = 1
): PlacedBuildPiece {
  const spec = BUILD_CATALOG.find((c) => c.id === itemId)!;
  return {
    uid: `p_${itemId}_${x}_${y}_${z}_${Math.random().toString(36).slice(2, 6)}`,
    itemId,
    x,
    y,
    z,
    rotY,
    scale,
    heightScale,
    matId: matId ?? spec.defaultMatId,
  };
}

export function getBuildTemplatePieces(templateId: BuildTemplateId): PlacedBuildPiece[] {
  if (templateId === 'empty') return [];

  if (templateId === 'modern_house') {
    return [
      // Floors
      mk('floor_tile', -2, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', 0, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', 2, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', -2, 0, 0, 0, 'oak_light'),
      mk('floor_tile', 0, 0, 0, 0, 'oak_light'),
      mk('floor_tile', 2, 0, 0, 0, 'oak_light'),
      mk('floor_tile', -2, 0, 2, 0, 'warm_concrete'),
      mk('floor_tile', 0, 0, 2, 0, 'warm_concrete'),
      mk('floor_tile', 2, 0, 2, 0, 'warm_concrete'),
      // Back & side walls
      mk('wall_std', -2, 0, -3, 0, 'plaster_white'),
      mk('wall_std', 0, 0, -3, 0, 'warm_concrete'),
      mk('wall_std', 2, 0, -3, 0, 'plaster_white'),
      mk('wall_std', -3, 0, -2, Math.PI / 2, 'plaster_white'),
      mk('wall_std', -3, 0, 0, Math.PI / 2, 'plaster_white'),
      mk('wall_std', 3, 0, -2, Math.PI / 2, 'teak_wood'),
      mk('window_glass', 3, 0, 0, Math.PI / 2, 'glass_clear'),
      // Front glass & door
      mk('window_glass', -2, 0, 1, 0, 'glass_clear'),
      mk('door_mod', 0, 0, 1, 0, 'teak_wood'),
      mk('window_glass', 2, 0, 1, 0, 'glass_clear'),
      // Flat modern cantilevered roof
      mk('roof_flat', -2, 2.4, -1.5, 0, 'warm_concrete'),
      mk('roof_flat', 0, 2.4, -1.5, 0, 'warm_concrete'),
      mk('roof_flat', 2, 2.4, -1.5, 0, 'teak_wood'),
      mk('roof_flat', 0, 2.4, 0.5, 0, 'charcoal_steel'),
      // Real modern furniture
      mk('furn_l_sofa', -1.5, 0.16, -0.8, 0),
      mk('furn_glass_table', -0.2, 0.16, -0.2, 0),
      mk('furn_king_bed', 1.8, 0.16, -1.6, Math.PI),
      mk('furn_chandelier', 0, 1.5, -1, 0),
      mk('furn_pool', 0, 0, 4.6, 0),
      mk('furn_rattan_swing', -3.6, 0, 3.6, 0.5),
      mk('furn_bamboo_fence', -4.6, 0, -2, Math.PI / 2),
      mk('furn_bamboo_fence', -4.6, 0, 0.5, Math.PI / 2),
    ];
  }

  if (templateId === 'temple') {
    return [
      mk('floor_tile', -2, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', 0, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', 2, 0, -2, 0, 'marble_cream'),
      mk('floor_tile', -2, 0, 0, 0, 'jade_tile'),
      mk('floor_tile', 0, 0, 0, 0, 'marble_cream'),
      mk('floor_tile', 2, 0, 0, 0, 'jade_tile'),
      mk('pillar_round', -2.6, 0.16, 1, 0, 'gold_leaf'),
      mk('pillar_round', -1, 0.16, 1, 0, 'gold_leaf'),
      mk('pillar_round', 1, 0.16, 1, 0, 'gold_leaf'),
      mk('pillar_round', 2.6, 0.16, 1, 0, 'gold_leaf'),
      mk('wall_std', -2, 0.16, -3, 0, 'plaster_white'),
      mk('wall_std', 0, 0.16, -3, 0, 'gold_leaf'),
      mk('wall_std', 2, 0.16, -3, 0, 'plaster_white'),
      mk('wall_std', -3, 0.16, -1.5, Math.PI / 2, 'plaster_white'),
      mk('wall_std', 3, 0.16, -1.5, Math.PI / 2, 'plaster_white'),
      mk('door_mod', 0, 0.16, -2.85, 0, 'gold_leaf'),
      mk('roof_thai', -1.8, 2.55, -1, 0, 'terracotta'),
      mk('roof_thai', 0, 2.85, -1, 0, 'terracotta', 1.25),
      mk('roof_thai', 1.8, 2.55, -1, 0, 'terracotta'),
      mk('furn_chandelier', 0, 1.8, -0.5, 0),
    ];
  }

  // cafe
  return [
    mk('floor_tile', -2, 0, -2, 0, 'oak_light'),
    mk('floor_tile', 0, 0, -2, 0, 'oak_light'),
    mk('floor_tile', 2, 0, -2, 0, 'oak_light'),
    mk('floor_tile', -2, 0, 0, 0, 'warm_concrete'),
    mk('floor_tile', 0, 0, 0, 0, 'warm_concrete'),
    mk('floor_tile', 2, 0, 0, 0, 'warm_concrete'),
    mk('wall_std', -2, 0, -3, 0, 'brick_red'),
    mk('wall_std', 0, 0, -3, 0, 'jade_tile'),
    mk('wall_std', 2, 0, -3, 0, 'brick_red'),
    mk('wall_std', -3, 0, -1, Math.PI / 2, 'charcoal_steel'),
    mk('window_glass', 3, 0, -1, Math.PI / 2, 'glass_clear'),
    mk('window_glass', -2, 0, 1, 0, 'glass_clear'),
    mk('door_mod', 0, 0, 1, 0, 'charcoal_steel'),
    mk('window_glass', 2, 0, 1, 0, 'glass_clear'),
    mk('roof_flat', 0, 2.4, -1, 0, 'charcoal_steel', 2.6, 1),
    mk('furn_fridge', -2.2, 0.16, -2.1, 0),
    mk('furn_bistro_table', -1.8, 0.16, 2.8, 0),
    mk('furn_bistro_table', 0.2, 0.16, 2.8, 0),
    mk('furn_bistro_table', 2.2, 0.16, 2.8, 0),
    mk('furn_dining_set', 0.6, 0.16, -1.2, 0),
    mk('furn_chandelier', 0, 1.5, -0.8, 0),
  ];
}
