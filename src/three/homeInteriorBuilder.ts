import * as THREE from 'three';
import artNeonMusic from '../assets/images/art_neon_music_1798173926694.jpg';
import artSunsetRiver from '../assets/images/art_sunset_river_1798173908282.jpg';
import artTropicsBotanical from '../assets/images/art_tropics_botanical_1798173908414.jpg';
import bathWallTilesImg from '../assets/images/bath_wall_tiles_1798176438434.jpg';
import marbleFloorImg from '../assets/images/marble_white_floor_1798176435683.jpg';
import posterSiamIdol from '../assets/images/poster_siam_idol_1798173296879.jpg';
import siamSofaFabricImg from '../assets/images/siam_sofa_fabric_1798176436236.jpg';
import { CharacterAppearance } from '../types/game';
import {
  ArticulatedCharacter,
  attachPlayerMarker,
  buildCompositeCharacter,
  makeMat,
  syncCharacterAppearance,
} from './characterBuilder';
import { BoxCollider, createBoxCollider } from './collision';

export type InteriorKind = 'house' | 'condo';
export type HomeRoomId = 'sala' | 'cuarto' | 'cocina' | 'comedor' | 'bano';

export type HomeFloorStyleId =
  | 'marble_white'
  | 'tile_black'
  | 'tile_yellow'
  | 'checker'
  | 'hex_slate'
  | 'terracotta'
  | 'wood';

export const HOME_FLOOR_STYLES: { id: HomeFloorStyleId; label: string; swatch: string }[] = [
  { id: 'marble_white', label: 'Mármol blanco', swatch: '#F2F4F7' },
  { id: 'tile_black', label: 'Losas negras', swatch: '#1E242E' },
  { id: 'tile_yellow', label: 'Losas amarillas', swatch: '#E8BE5A' },
  { id: 'checker', label: 'Ajedrez B/N', swatch: '#334155' },
  { id: 'hex_slate', label: 'Hexagonal', swatch: '#64748B' },
  { id: 'terracotta', label: 'Terracota', swatch: '#C06D4C' },
  { id: 'wood', label: 'Madera teca', swatch: '#A07046' },
];

export interface HomeRoomMeta {
  id: HomeRoomId;
  label: string;
  subtitle: string;
  roomW: number;
  roomD: number;
}

export const HOME_ROOMS: HomeRoomMeta[] = [
  { id: 'sala', label: 'Sala', subtitle: 'Smart TV YouTube · Galería de arte', roomW: 11.4, roomD: 8.8 },
  { id: 'cuarto', label: 'Cuarto', subtitle: 'Cama King · Clóset · Tocador', roomW: 10.2, roomD: 8.4 },
  { id: 'cocina', label: 'Cocina', subtitle: 'Isla central · Barra · Estufa', roomW: 9.8, roomD: 8.0 },
  { id: 'comedor', label: 'Comedor', subtitle: 'Mesa para 6 · Lámpara colgante', roomW: 9.8, roomD: 8.0 },
  { id: 'bano', label: 'Baño', subtitle: 'Ducha lluvia · Tina spa · Espejo LED', roomW: 8.8, roomD: 7.4 },
];

export interface InteriorArtworkMeta {
  id: string;
  title: string;
  artist: string;
  subtitle: string;
  imageUrl: string;
}

export const INTERIOR_ARTWORKS: InteriorArtworkMeta[] = [
  {
    id: 'art_neon',
    title: 'Noche de Verano Urbana',
    artist: 'Arte pop urbano latino',
    subtitle: 'Edición serigrafía neón · Colección del salón',
    imageUrl: artNeonMusic,
  },
  {
    id: 'art_siam',
    title: 'Estrella de Siam',
    artist: 'Pop contemporáneo del sudeste asiático',
    subtitle: 'Retrato de escenario · Orquídeas y luces',
    imageUrl: posterSiamIdol,
  },
  {
    id: 'art_river',
    title: 'Templos al Atardecer',
    artist: 'Galería del Río',
    subtitle: 'Óleo impasto sobre lienzo · Vista dorada',
    imageUrl: artSunsetRiver,
  },
  {
    id: 'art_botanical',
    title: 'Loto y Monstera',
    artist: 'Estudio Botánico Tropical',
    subtitle: 'Lámina minimalista · Lino natural y oro',
    imageUrl: artTropicsBotanical,
  },
];

export interface DoorTarget {
  mesh: THREE.Mesh;
  target: HomeRoomId | 'exit';
  label: string;
}

export interface FurnitureTransform {
  x: number;
  z: number;
  rotY: number;
}

export interface EditableFurnitureItem {
  id: string;
  label: string;
  group: THREE.Group;
  defaultPos: { x: number; z: number };
  defaultRotY: number;
  colliderIdx?: number;
  colliderW?: number;
  colliderD?: number;
}

export interface HomeInteriorHandles {
  root: THREE.Group;
  groundMesh: THREE.Mesh;
  colliders: BoxCollider[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; wallH: number };
  player: ArticulatedCharacter;
  tvHitMesh: THREE.Mesh | null;
  sofaHitMeshes: THREE.Object3D[];
  switchHitMeshes: THREE.Object3D[];
  bathHitMeshes: THREE.Object3D[];
  laundryHitMeshes: THREE.Object3D[];
  windowHitMeshes: THREE.Object3D[];
  closetHitMeshes: THREE.Object3D[];
  showerDroplets: THREE.Points | null;
  bathTowelWrap: THREE.Group | null;
  foldedClothesProp: THREE.Group | null;
  sofaAnchor: { x: number; z: number };
  artworkTargets: Map<string, THREE.Object3D>;
  doorTargets: DoorTarget[];
  editableFurniture: EditableFurnitureItem[];
  setFurnitureTransform: (id: string, x: number, z: number, rotY: number) => void;
  resetFurniture: (id?: string) => void;
  selectFurnitureRing: (id: string | null) => void;
  setLightsOn: (on: boolean) => void;
  setTvPowered: (on: boolean) => void;
  setFloorStyle: (style: HomeFloorStyleId) => void;
  updatePlayerAppearance: (appearance: CharacterAppearance) => void;
  dispose: () => void;
}

function createFloorPatternTexture(style: HomeFloorStyleId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (style === 'marble_white') {
    return createSeamlessPhotoTexture(marbleFloorImg, 4, 3, '#F2F4F7', 'marble');
  }

  if (style === 'tile_black') {
    ctx.fillStyle = '#181C24';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = (x + y) % 256 === 0 ? '#1F2530' : '#171C24';
        ctx.fillRect(x + 3, y + 3, 122, 122);
        // Subtle glossy sheen vein
        ctx.strokeStyle = 'rgba(203,213,225,0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 90);
        ctx.quadraticCurveTo(x + 62, y + 40, x + 114, y + 72);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  } else if (style === 'tile_yellow') {
    ctx.fillStyle = '#D9B14A';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctx.fillStyle = (x + y) % 256 === 0 ? '#F2CE6D' : '#E7BC52';
        ctx.fillRect(x + 3, y + 3, 122, 122);
        ctx.fillStyle = 'rgba(255,250,220,0.28)';
        ctx.fillRect(x + 10, y + 10, 48, 12);
      }
    }
    ctx.strokeStyle = '#B88D2A';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  } else if (style === 'checker') {
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = ((x / 64 + y / 64) % 2 === 0) ? '#F8FAFC' : '#1E293B';
        ctx.fillRect(x, y, 64, 64);
      }
    }
  } else if (style === 'hex_slate') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, 512, 512);
    const r = 42;
    const h = Math.sin(Math.PI / 3) * r;
    for (let row = -1; row < 10; row++) {
      for (let col = -1; col < 10; col++) {
        const cx = col * r * 1.5;
        const cy = row * h * 2 + (col % 2 === 0 ? 0 : h);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i;
          const px = cx + (r - 2) * Math.cos(ang);
          const py = cy + (r - 2) * Math.sin(ang);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = (row + col) % 3 === 0 ? '#64748B' : (row + col) % 2 === 0 ? '#94A3B8' : '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  } else if (style === 'terracotta') {
    ctx.fillStyle = '#8F4E35';
    ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) {
      const off = r % 2 === 0 ? 0 : 64;
      for (let x = -64; x <= 512; x += 128) {
        ctx.fillStyle = ((x + r * 31) % 3 === 0) ? '#C97553' : '#B96342';
        ctx.fillRect(x + off + 3, r * 64 + 3, 122, 58);
      }
    }
  } else {
    // warm teak wood planks
    ctx.fillStyle = '#6D482B';
    ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) {
      ctx.fillStyle = r % 2 === 0 ? '#A47148' : '#96653E';
      ctx.fillRect(0, r * 64 + 2, 512, 60);
      ctx.fillStyle = 'rgba(70,40,18,0.22)';
      ctx.fillRect((r * 130) % 460, r * 64 + 2, 3, 60);
      ctx.fillRect(0, r * 64 + 22, 512, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 2.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Loads an ES-imported seamless photo texture onto a 512x512 CanvasTexture with RepeatWrapping.
 * Works 100% offline in PWA, GitHub Pages (base './'), and software WebGL without distortion.
 */
function createSeamlessPhotoTexture(
  imageUrl: string,
  repeatX: number,
  repeatY: number,
  fallbackHex: string,
  fallbackStyle: 'marble' | 'tile' | 'fabric'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = fallbackHex;
  ctx.fillRect(0, 0, 512, 512);
  if (fallbackStyle === 'marble') {
    // Clean white marble with black mineral speckles & soft veins fallback while decoding
    ctx.strokeStyle = 'rgba(100,116,139,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(15,23,42,0.52)';
    for (let i = 0; i < 65; i++) {
      const sx = (i * 97) % 512;
      const sy = (i * 173) % 512;
      ctx.fillRect(sx, sy, 2 + (i % 3), 2 + ((i * 3) % 3));
    }
  } else if (fallbackStyle === 'tile') {
    ctx.strokeStyle = 'rgba(148,163,184,0.38)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    for (let r = 0; r < 8; r++) {
      const offset = r % 2 === 0 ? 0 : 64;
      for (let x = -64; x <= 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x + offset, r * 64);
        ctx.lineTo(x + offset, (r + 1) * 64);
        ctx.stroke();
      }
    }
  } else {
    ctx.strokeStyle = 'rgba(217,160,51,0.35)';
    ctx.lineWidth = 4;
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.strokeRect(x + 8, y + 8, 48, 48);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(img, 0, 0, 512, 512);
    tex.needsUpdate = true;
  };
  img.src = imageUrl;

  return tex;
}

function createTvPreviewTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(0.5, '#0B6E69');
  grad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 20; i++) {
    const h = 22 + Math.sin(i * 0.7) * 20 + ((i * 19) % 45);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(56 + i * 20, 240 - h, 10, h);
  }
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.roundRect(210, 94, 92, 62, 16);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(246, 108);
  ctx.lineTo(276, 125);
  ctx.lineTo(246, 142);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Smart TV · Toca para abrir YouTube', 256, 192);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createTvOffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#0C1118');
  grad.addColorStop(0.45, '#05070B');
  grad.addColorStop(1, '#090D13');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);
  // Subtle diagonal glass sheen
  const sheen = ctx.createLinearGradient(60, 0, 320, 288);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.045)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 288);
  // Faint standby LED dot in lower right corner
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(482, 272, 3.2, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createDoorSignTexture(label: string, accent = '#0B6E69'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(4, 4, 248, 56, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/**
 * Reliable full-bleed artwork loader drawn into an explicit CanvasTexture.
 * Prevents z-fighting, NPOT WebGL2 issues, and blank frames in software WebGL / PWA offline mode!
 */
function createReliableArtworkTexture(imageUrl: string, title: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // Warm gallery linen base while decoding
  ctx.fillStyle = '#EAE2D3';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#0B6E69';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    // Cover-crop cleanly to fill 100% of frame with zero distortion
    const iw = img.naturalWidth || 512;
    const ih = img.naturalHeight || 512;
    const scale = Math.max(512 / iw, 512 / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(img, (512 - dw) / 2, (512 - dh) / 2, dw, dh);
    tex.needsUpdate = true;
  };
  img.src = imageUrl;

  return tex;
}

/** Builds strictly ONE isolated 3D room at a time with solid 4-wall enclosure + ceiling. */
export function buildHomeInterior(
  kind: InteriorKind,
  roomId: HomeRoomId,
  initialAppearance: CharacterAppearance
): HomeInteriorHandles {
  const isCondo = kind === 'condo';
  const meta = HOME_ROOMS.find((r) => r.id === roomId) ?? HOME_ROOMS[0];
  const { roomW, roomD } = meta;
  const wallH = 3.85;

  const root = new THREE.Group();
  const artworkTargets = new Map<string, THREE.Object3D>();
  const doorTargets: DoorTarget[] = [];
  const sofaHitMeshes: THREE.Object3D[] = [];
  const switchHitMeshes: THREE.Object3D[] = [];
  const bathHitMeshes: THREE.Object3D[] = [];
  const laundryHitMeshes: THREE.Object3D[] = [];
  const windowHitMeshes: THREE.Object3D[] = [];
  const closetHitMeshes: THREE.Object3D[] = [];
  const lampEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const switchPaddles: THREE.Mesh[] = [];
  const switchLedMats: THREE.MeshBasicMaterial[] = [];
  const textures: THREE.Texture[] = [];
  const colliders: BoxCollider[] = [];
  let tvHitMesh: THREE.Mesh | null = null;
  let tvOnTex: THREE.CanvasTexture | null = null;
  let tvOffTex: THREE.CanvasTexture | null = null;
  let showerDroplets: THREE.Points | null = null;
  let bathTowelWrap: THREE.Group | null = null;
  let foldedClothesProp: THREE.Group | null = null;
  const sofaAnchor = { x: 0, z: 0.92 };

  // Customizable floor tile material (defaults to white marble with black mineral speckles)
  let currentFloorTex: THREE.CanvasTexture = createFloorPatternTexture('marble_white');
  const floorMat = makeMat('#FFFFFF', 0.28, 0.06, {
    map: currentFloorTex,
  });
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    floorMat
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Full 4 solid enclosing walls + ceiling slab so player can NEVER see through walls or out into void!
  const wallColor =
    roomId === 'cuarto'
      ? isCondo
        ? '#DDE3EA'
        : '#F7EFE4'
      : roomId === 'bano'
        ? '#FFFFFF'
        : roomId === 'cocina'
          ? '#F1F5F9'
          : isCondo
            ? '#E6EBF0'
            : '#FAF6EE';
  const accentColor =
    roomId === 'cuarto'
      ? isCondo
        ? '#1E293B'
        : '#2C4A47'
      : roomId === 'bano'
        ? '#FFFFFF'
        : isCondo
          ? '#1F2937'
          : '#D8CEBD';

  // Glossy ceramic wall tiles for the Bathroom!
  let wallMat: THREE.MeshStandardMaterial;
  let accentMat: THREE.MeshStandardMaterial;
  if (roomId === 'bano') {
    const bathTileLong = createSeamlessPhotoTexture(bathWallTilesImg, 4.5, 2.2, '#E8EFF1', 'tile');
    const bathTileSide = createSeamlessPhotoTexture(bathWallTilesImg, 3.8, 2.2, '#E8EFF1', 'tile');
    textures.push(bathTileLong, bathTileSide);
    wallMat = makeMat('#FFFFFF', 0.22, 0.08, { map: bathTileSide });
    accentMat = makeMat('#FFFFFF', 0.2, 0.1, { map: bathTileLong });
  } else {
    wallMat = makeMat(wallColor, 0.9, 0.02);
    accentMat = makeMat(accentColor, 0.84, 0.03);
  }
  const ceilingMat = makeMat('#FDFBF7', 0.95, 0.0);

  const wallT = 0.24;
  const backWall = new THREE.Group();
  const backZ = -roomD / 2 - wallT / 2;
  // Shared outdoor Thailand city/sky panorama texture for real interactive windows
  const outsideCanvas = document.createElement('canvas');
  outsideCanvas.width = 768; outsideCanvas.height = 432;
  const outsideCtx = outsideCanvas.getContext('2d')!;
  const sky = outsideCtx.createLinearGradient(0, 0, 0, 432);
  sky.addColorStop(0, '#67B9E8'); sky.addColorStop(0.68, '#D5E9D8'); sky.addColorStop(1, '#7DAA76');
  outsideCtx.fillStyle = sky; outsideCtx.fillRect(0, 0, 768, 432);
  outsideCtx.fillStyle = '#F8D58A'; outsideCtx.beginPath(); outsideCtx.arc(625, 82, 38, 0, Math.PI * 2); outsideCtx.fill();
  for (let i = 0; i < 11; i++) {
    const x = i * 76 - 12; const h = 90 + ((i * 47) % 145);
    outsideCtx.fillStyle = i % 3 === 0 ? '#6B8F9A' : '#A6B8B3';
    outsideCtx.fillRect(x, 320 - h, 54, h);
    outsideCtx.fillStyle = 'rgba(255,244,190,0.7)';
    for (let wy = 0; wy < h - 18; wy += 24) for (let wx = 0; wx < 3; wx++) outsideCtx.fillRect(x + 9 + wx * 14, 330 - h + wy, 6, 9);
  }
  outsideCtx.fillStyle = '#3D8060'; outsideCtx.fillRect(0, 330, 768, 102);
  const outsideTex = new THREE.CanvasTexture(outsideCanvas); outsideTex.colorSpace = THREE.SRGBColorSpace; textures.push(outsideTex);

  // Keep rear wall 100% SOLID wherever TV, artwork, headboard, vanity mirror, or cabinets sit!
  // Only leave open daylight windows on clean unobstructed walls so windows NEVER show behind TV or paintings.
  const solidBackWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + wallT, wallH, wallT), accentMat);
  solidBackWall.position.set(0, wallH / 2, backZ);
  backWall.add(solidBackWall);
  backWall.position.set(0, 0, 0);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + wallT, wallH, wallT), accentMat);
  frontWall.position.set(0, wallH / 2, roomD / 2 + wallT / 2);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, roomD + wallT), wallMat);
  leftWall.position.set(-roomW / 2 - wallT / 2, wallH / 2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, roomD + wallT), wallMat);
  rightWall.position.set(roomW / 2 + wallT / 2, wallH / 2, 0);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW + 0.5, roomD + 0.5), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;

  // Baseboard molding trim for polished interior look
  const trimMat = makeMat(roomId === 'bano' ? '#94A3B8' : isCondo ? '#334155' : '#8D5F3C', 0.45, 0.1);
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.14, 0.05), trimMat);
  baseB.position.set(0, 0.07, -roomD / 2 + 0.025);
  const baseF = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.14, 0.05), trimMat);
  baseF.position.set(0, 0.07, roomD / 2 - 0.025);
  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, roomD), trimMat);
  baseL.position.set(-roomW / 2 + 0.025, 0.07, 0);
  const baseR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, roomD), trimMat);
  baseR.position.set(roomW / 2 - 0.025, 0.07, 0);

  // Controllable ceiling cove light panel + warm interior point light
  const ceilingLightMat = makeMat('#FFFDF5', 0.2, 0.0, {
    emissive: '#FEF3C7',
    emissiveIntensity: 1.05,
  });
  lampEmissiveMats.push(ceilingLightMat);
  const lightStrip = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(4.6, roomW * 0.45), 0.06, 0.36),
    ceilingLightMat
  );
  lightStrip.position.set(0, wallH - 0.04, 0);

  const roomPointLight = new THREE.PointLight('#FFF3D1', 18, 16, 1.45);
  roomPointLight.position.set(0, wallH - 0.45, 0);

  root.add(
    backWall,
    frontWall,
    leftWall,
    rightWall,
    ceiling,
    baseB,
    baseF,
    baseL,
    baseR,
    lightStrip,
    roomPointLight
  );

  // Solid perimeter colliders (player stays comfortably inside the walls)
  colliders.push(
    { minX: -25, maxX: -roomW / 2 + 0.12, minZ: -25, maxZ: 25 },
    { minX: roomW / 2 - 0.12, maxX: 25, minZ: -25, maxZ: 25 },
    { minX: -25, maxX: 25, minZ: -25, maxZ: -roomD / 2 + 0.12 },
    { minX: -25, maxX: 25, minZ: roomD / 2 - 0.12, maxZ: 25 }
  );

  // Helper: framed full-bleed art poster with ZERO z-fighting
  const addFramedArt = (
    art: InteriorArtworkMeta,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY = 0
  ) => {
    const tex = createReliableArtworkTexture(art.imageUrl, art.title);
    textures.push(tex);
    const frameGrp = new THREE.Group();
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.08),
      makeMat('#1C2532', 0.38, 0.38)
    );
    const goldEdge = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.095),
      makeMat('#D9A033', 0.25, 0.78)
    );
    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    // Placed clearly in front of the goldEdge front face (0.0475) so z-fighting is IMPOSSIBLE
    artPlane.position.z = 0.078;
    artPlane.userData.artId = art.id;
    border.userData.artId = art.id;
    frameGrp.add(border, goldEdge, artPlane);
    frameGrp.position.set(x, y, z);
    frameGrp.rotation.y = rotY;
    root.add(frameGrp);
    artworkTargets.set(art.id, frameGrp);
  };

  // Helper: clickable doorway portal with crisp floating sign plaque
  const addDoorPortal = (
    target: HomeRoomId | 'exit',
    label: string,
    wall: 'left' | 'right' | 'front' | 'back',
    offset: number,
    accent = '#0B6E69'
  ) => {
    const grp = new THREE.Group();
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 2.34, 0.1),
      makeMat('#1E293B', 0.45, 0.25)
    );
    doorFrame.position.y = 1.17;
    const doorLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 2.2, 0.12),
      makeMat(target === 'exit' ? '#7C4D2B' : isCondo ? '#334155' : '#8D5F3C', 0.55, 0.12)
    );
    doorLeaf.position.set(0, 1.1, 0.02);
    doorLeaf.userData.doorTarget = target;
    doorFrame.userData.doorTarget = target;

    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      makeMat('#EAB308', 0.2, 0.88)
    );
    knob.position.set(0.38, 1.05, 0.11);

    const signTex = createDoorSignTexture(label, target === 'exit' ? '#B91C1C' : accent);
    textures.push(signTex);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.3),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    signMesh.position.set(0, 2.58, 0.1);
    signMesh.userData.doorTarget = target;

    grp.add(doorFrame, doorLeaf, knob, signMesh);
    if (wall === 'left') {
      grp.position.set(-roomW / 2 + 0.08, 0, offset);
      grp.rotation.y = Math.PI / 2;
    } else if (wall === 'right') {
      grp.position.set(roomW / 2 - 0.08, 0, offset);
      grp.rotation.y = -Math.PI / 2;
    } else if (wall === 'front') {
      grp.position.set(offset, 0, roomD / 2 - 0.08);
      grp.rotation.y = Math.PI;
    } else {
      grp.position.set(offset, 0, -roomD / 2 + 0.08);
    }
    root.add(grp);
    doorTargets.push({ mesh: doorLeaf, target, label });
    doorTargets.push({ mesh: signMesh, target, label });
  };

  // Helper: potted indoor monstera/tropical plant
  const addPlant = (px: number, pz: number, scale = 1) => {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.18 * scale, 0.42 * scale, 12),
      makeMat('#EAE7E1', 0.72, 0.04)
    );
    pot.position.y = 0.21 * scale;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21 * scale, 0.21 * scale, 0.04 * scale, 10),
      makeMat('#4E3629', 0.95, 0.0)
    );
    soil.position.y = 0.41 * scale;
    const leafMat = makeMat('#2E8B57', 0.65, 0.02);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 8, 8), leafMat);
      leaf.scale.set(0.65, 1.35, 0.3);
      leaf.position.set(Math.cos(a) * 0.18 * scale, (0.62 + (i % 2) * 0.12) * scale, Math.sin(a) * 0.18 * scale);
      leaf.rotation.z = Math.cos(a) * 0.45;
      leaf.rotation.x = Math.sin(a) * 0.45;
      g.add(leaf);
    }
    g.add(pot, soil);
    g.position.set(px, 0, pz);
    root.add(g);
  };

  // Helper: interactive daylight panorama window on unobstructed wall (never overlaps TV or paintings)
  const addWindow = (wall: 'left' | 'right' | 'back', offset: number, w = 3.2, h = 2.15) => {
    const winGrp = new THREE.Group();
    const frameMat = makeMat('#F8FAFC', 0.28, 0.28);
    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.08),
      frameMat
    );
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: outsideTex })
    );
    pane.position.z = 0.048;
    pane.userData.interact = 'window';
    windowHitMeshes.push(pane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.055, h, 0.09), frameMat);
    mullionV.position.z = 0.055;
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.09), frameMat);
    mullionH.position.z = 0.055;
    winGrp.add(outerFrame, pane, mullionV, mullionH);
    if (wall === 'right') {
      winGrp.position.set(roomW / 2 - 0.05, 1.98, offset);
      winGrp.rotation.y = -Math.PI / 2;
    } else if (wall === 'left') {
      winGrp.position.set(-roomW / 2 + 0.05, 1.98, offset);
      winGrp.rotation.y = Math.PI / 2;
    } else {
      winGrp.position.set(offset, 1.98, -roomD / 2 + 0.05);
    }
    root.add(winGrp);
  };

  // Helper: clickable 3D wall light switch ("encendedor") with tilting rocker & pilot LED
  const addLightSwitch = (
    wall: 'left' | 'right' | 'front' | 'back',
    offset: number,
    y = 1.28
  ) => {
    const grp = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.36, 0.04),
      makeMat('#F8FAFC', 0.3, 0.08)
    );
    const frameRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.39, 0.022),
      makeMat('#CBD5E1', 0.35, 0.2)
    );
    frameRim.position.z = -0.01;
    const paddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.2, 0.036),
      makeMat('#FFFFFF', 0.24, 0.04)
    );
    paddle.position.set(0, 0, 0.028);
    paddle.rotation.x = -0.22; // ON position tilted up

    const ledMat = new THREE.MeshBasicMaterial({ color: '#10B981' });
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.016, 10), ledMat);
    led.position.set(0, 0.135, 0.022);

    // Subtle larger invisible tap pad for easy mobile tapping
    const hitPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.54, 0.14),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitPad.position.z = 0.05;
    [plate, paddle, hitPad].forEach((m) => {
      m.userData.interact = 'switch';
      switchHitMeshes.push(m);
    });
    switchPaddles.push(paddle);
    switchLedMats.push(ledMat);

    grp.add(frameRim, plate, paddle, led, hitPad);
    if (wall === 'front') {
      grp.position.set(offset, y, roomD / 2 - 0.02);
      grp.rotation.y = Math.PI;
    } else if (wall === 'left') {
      grp.position.set(-roomW / 2 + 0.02, y, offset);
      grp.rotation.y = Math.PI / 2;
    } else if (wall === 'right') {
      grp.position.set(roomW / 2 - 0.02, y, offset);
      grp.rotation.y = -Math.PI / 2;
    } else {
      grp.position.set(offset, y, -roomD / 2 + 0.02);
    }
    root.add(grp);
  };

  // Helper: wall-mounted Inverter Air Conditioner split unit
  const addSplitAC = (wall: 'left' | 'right' | 'back', offset: number) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.34, 0.28),
      makeMat('#F8FAFC', 0.26, 0.08)
    );
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.05, 0.06),
      makeMat('#334155', 0.4, 0.3)
    );
    vent.position.set(0, -0.12, 0.13);
    const acLed = new THREE.Mesh(
      new THREE.CircleGeometry(0.018, 8),
      new THREE.MeshBasicMaterial({ color: '#38BDF8' })
    );
    acLed.position.set(0.56, 0.04, 0.145);
    g.add(body, vent, acLed);
    if (wall === 'left') {
      g.position.set(-roomW / 2 + 0.15, 3.02, offset);
      g.rotation.y = Math.PI / 2;
    } else if (wall === 'right') {
      g.position.set(roomW / 2 - 0.15, 3.02, offset);
      g.rotation.y = -Math.PI / 2;
    } else {
      g.position.set(offset, 3.02, -roomD / 2 + 0.15);
    }
    root.add(g);
  };

  // Helper: warm brass floor lamp controlled by wall light switches
  const addFloorLamp = (lx: number, lz: number) => {
    const g = new THREE.Group();
    const brass = makeMat('#D9A033', 0.24, 0.84);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 16), brass);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.56, 12), brass);
    pole.position.y = 0.81;
    const shadeMat = makeMat('#FFFBEB', 0.42, 0.0, {
      emissive: '#FDE68A',
      emissiveIntensity: 1.05,
    });
    lampEmissiveMats.push(shadeMat);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.34, 16), shadeMat);
    shade.position.y = 1.66;
    g.add(base, pole, shade);
    g.position.set(lx, 0, lz);
    root.add(g);
  };

  const editableFurniture: EditableFurnitureItem[] = [];
  const registerFurniture = (
    id: string,
    label: string,
    group: THREE.Group,
    opts?: { colliderIdx?: number; colliderW?: number; colliderD?: number }
  ) => {
    group.traverse((child) => {
      child.userData.furnitureId = id;
    });
    editableFurniture.push({
      id,
      label,
      group,
      defaultPos: { x: group.position.x, z: group.position.z },
      defaultRotY: group.rotation.y,
      colliderIdx: opts?.colliderIdx,
      colliderW: opts?.colliderW,
      colliderD: opts?.colliderD,
    });
  };

  let spawnX = 0;
  let spawnZ = 2.2;

  // =====================================================
  // ROOM 1: SALA (Living Room + Smart TV YouTube + Woven Silk Sofa + Gallery)
  // =====================================================
  if (roomId === 'sala') {
    const tvConsole = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.52, 0.58),
      makeMat(isCondo ? '#111827' : '#8D5F3C', 0.44, 0.16)
    );
    tvConsole.position.set(0, 0.26, -roomD / 2 + 0.46);
    tvConsole.castShadow = true;

    // Wi-Fi 7 Router & sleek Bluetooth soundbar on TV console
    const soundbar = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.09, 0.14),
      makeMat('#1E293B', 0.3, 0.5)
    );
    soundbar.position.set(0, 0.56, -roomD / 2 + 0.5);
    const router = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.06, 0.18),
      makeMat('#0F172A', 0.32, 0.4)
    );
    router.position.set(1.25, 0.55, -roomD / 2 + 0.46);
    const routerLed = new THREE.Mesh(
      new THREE.CircleGeometry(0.014, 8),
      new THREE.MeshBasicMaterial({ color: '#10B981' })
    );
    routerLed.position.set(1.25, 0.56, -roomD / 2 + 0.555);
    root.add(soundbar, router, routerLed);

    const tvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(isCondo ? 3.3 : 2.9, isCondo ? 1.88 : 1.66, 0.09),
      makeMat('#0B0F17', 0.26, 0.65)
    );
    tvFrame.position.set(0, 1.92, -roomD / 2 + 0.14);
    tvOnTex = createTvPreviewTexture();
    tvOffTex = createTvOffTexture();
    textures.push(tvOnTex, tvOffTex);
    tvHitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isCondo ? 3.12 : 2.74, isCondo ? 1.72 : 1.52),
      new THREE.MeshBasicMaterial({ map: tvOffTex, side: THREE.DoubleSide })
    );
    tvHitMesh.position.set(0, 1.92, -roomD / 2 + 0.21);
    tvHitMesh.userData.interact = 'tv';
    root.add(tvConsole, tvFrame, tvHitMesh);

    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.025, 3.2),
      makeMat(isCondo ? '#CBD5E1' : '#EFE5D1', 0.96, 0.0)
    );
    rug.position.set(0, 0.015, -0.2);
    root.add(rug);

    // AUTHENTIC CARVED TEAK & WOVEN TEAL-EMERALD / GOLD SILK SOFA (interactive: sit or lie!)
    const silkTex = createSeamlessPhotoTexture(siamSofaFabricImg, 3, 2, '#0B6E69', 'fabric');
    const silkCushionTex = createSeamlessPhotoTexture(siamSofaFabricImg, 1.5, 1, '#0B6E69', 'fabric');
    textures.push(silkTex, silkCushionTex);

    const sofaGrp = new THREE.Group();
    const teakMat = makeMat('#6E4224', 0.36, 0.14);
    const goldTrimMat = makeMat('#D9A033', 0.22, 0.84);
    const silkMat = makeMat('#FFFFFF', 0.72, 0.08, { map: silkTex });
    const silkCushionMat = makeMat('#FFFFFF', 0.7, 0.1, { map: silkCushionTex });
    const goldPillowMat = makeMat('#EAB308', 0.65, 0.14);
    const coralPillowMat = makeMat('#C65341', 0.68, 0.08);

    // Turned carved teak base deck & 4 tapered legs with brass caps
    const teakBase = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.16, 1.06), teakMat);
    teakBase.position.set(0, 0.22, 0);
    teakBase.castShadow = true;
    sofaGrp.add(teakBase);

    const goldBaseStrip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.035, 1.08), goldTrimMat);
    goldBaseStrip.position.set(0, 0.17, 0);
    sofaGrp.add(goldBaseStrip);

    [
      [-1.52, -0.4],
      [1.52, -0.4],
      [-1.52, 0.4],
      [1.52, 0.4],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.034, 0.16, 10), teakMat);
      leg.position.set(lx, 0.08, lz);
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.045, 10), goldTrimMat);
      ferrule.position.set(lx, 0.022, lz);
      sofaGrp.add(leg, ferrule);
    });

    // Flared sculpted teak armrests
    [-1.62, 1.62].forEach((ax) => {
      const armSide = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 1.06), teakMat);
      armSide.position.set(ax, 0.48, 0);
      armSide.castShadow = true;
      const armCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 1.12), teakMat);
      armCap.position.set(ax, 0.72, 0);
      armCap.rotation.z = ax < 0 ? 0.12 : -0.12;
      const goldInlay = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.96), goldTrimMat);
      goldInlay.position.set(ax, 0.66, 0);
      sofaGrp.add(armSide, armCap, goldInlay);
    });

    // Carved teak backrest crown rail
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 0.14), teakMat);
    backRail.position.set(0, 0.68, 0.46);
    const backCrown = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.07, 0.18), goldTrimMat);
    backCrown.position.set(0, 1.01, 0.46);
    sofaGrp.add(backRail, backCrown);

    // 3 Plump woven silk seat cushions
    [-1.0, 0, 1.0].forEach((cx) => {
      const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.2, 0.88), silkCushionMat);
      seatCushion.position.set(cx, 0.39, -0.02);
      seatCushion.castShadow = true;
      const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.5, 0.22), silkMat);
      backCushion.position.set(cx, 0.72, 0.32);
      backCushion.rotation.x = -0.12;
      sofaGrp.add(seatCushion, backCushion);
    });

    // Signature triangular silk bolster cushions ("mon khit") on each armrest!
    const triGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.42, 3);
    [-1.28, 1.28].forEach((bx) => {
      const monKhit = new THREE.Mesh(triGeo, silkCushionMat);
      monKhit.rotation.x = Math.PI / 2;
      monKhit.rotation.z = Math.PI / 2;
      monKhit.position.set(bx, 0.62, -0.04);
      sofaGrp.add(monKhit);
    });

    // Gold & terracotta accent silk throw pillows
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.12), goldPillowMat);
    p1.position.set(-0.88, 0.66, 0.16);
    p1.rotation.z = 0.16;
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.12), coralPillowMat);
    p2.position.set(0.88, 0.66, 0.16);
    p2.rotation.z = -0.16;
    sofaGrp.add(p1, p2);

    sofaGrp.position.set(0, 0, 1.0);
    sofaGrp.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData.interact = 'sofa';
        sofaHitMeshes.push(obj);
      }
    });
    root.add(sofaGrp);

    // Coffee table with ceramic tea set (editable group)
    const coffeeTableGrp = new THREE.Group();
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.08, 0.86),
      makeMat(isCondo ? '#93C5FD' : '#A9764E', 0.18, 0.3, {
        transparent: isCondo,
        opacity: isCondo ? 0.72 : 1,
      })
    );
    tableTop.position.set(0, 0.42, 0);
    const tableBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.38, 0.48),
      makeMat('#1E293B', 0.4, 0.42)
    );
    tableBase.position.set(0, 0.19, 0);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 14), goldTrimMat);
    tray.position.set(-0.22, 0.475, 0);
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), makeMat('#F8FAFC', 0.2, 0.1));
    teapot.position.set(-0.22, 0.56, 0);
    coffeeTableGrp.add(tableTop, tableBase, tray, teapot);
    coffeeTableGrp.position.set(0, 0, -0.52);
    root.add(coffeeTableGrp);

    // Tower Fan & Floor Speaker (editable groups)
    const towerFanGrp = new THREE.Group();
    const towerFanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 14), makeMat('#334155', 0.35, 0.4));
    towerFanBase.position.set(0, 0.025, 0);
    const towerFanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.08, 12), makeMat('#E2E8F0', 0.3, 0.3));
    towerFanBody.position.set(0, 0.58, 0);
    towerFanGrp.add(towerFanBase, towerFanBody);
    towerFanGrp.position.set(3.25, 0, -0.4);
    root.add(towerFanGrp);

    const speakerGrp = new THREE.Group();
    const btSpeaker = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.3), makeMat('#0F172A', 0.35, 0.45));
    btSpeaker.position.set(0, 0.44, 0);
    const spkRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 18), makeMat('#38BDF8', 0.2, 0.3, { emissive: '#38BDF8', emissiveIntensity: 0.7 }));
    spkRing.position.set(0, 0.6, 0.16);
    speakerGrp.add(btSpeaker, spkRing);
    speakerGrp.position.set(-2.35, 0, -roomD / 2 + 0.52);
    root.add(speakerGrp);

    // Clean ceiling-LED lighting only (removed unnecessary floor lamps for uncluttered luxury look)
    addSplitAC('left', 0.1);

    addFramedArt(INTERIOR_ARTWORKS[0], -3.65, 2.02, -roomD / 2 + 0.1, 1.45, 1.85, 0);
    addFramedArt(INTERIOR_ARTWORKS[1], 3.65, 2.02, -roomD / 2 + 0.1, 1.45, 1.85, 0);
    addPlant(-4.6, -3.2, 1.15);
    addPlant(4.6, -3.2, 1.1);
    addWindow('right', 1.2, 2.6, 2.0);

    // Doors connecting Sala to ALL other independent rooms + city exit + working wall light switch
    addDoorPortal('cuarto', 'Cuarto', 'left', -1.8, '#6D28D9');
    addDoorPortal('bano', 'Baño', 'left', 1.8, '#0284C7');
    addDoorPortal('cocina', 'Cocina', 'right', -1.8, '#D97706');
    addDoorPortal('comedor', 'Comedor', 'front', 2.4, '#0B6E69');
    addDoorPortal('exit', 'Salir', 'front', -2.4, '#B91C1C');
    addLightSwitch('front', -1.35);

    colliders.push(
      createBoxCollider(0, 1.0, 3.45, 1.12, 0.1),
      createBoxCollider(0, -0.52, 1.65, 0.88, 0.12),
      createBoxCollider(0, -roomD / 2 + 0.46, 3.4, 0.65, 0.12)
    );
    registerFurniture('sala_sofa', 'Sofá principal', sofaGrp, { colliderIdx: 0, colliderW: 3.45, colliderD: 1.12 });
    registerFurniture('sala_table', 'Mesa de centro', coffeeTableGrp, { colliderIdx: 1, colliderW: 1.65, colliderD: 0.88 });
    registerFurniture('sala_fan', 'Ventilador torre', towerFanGrp);
    registerFurniture('sala_speaker', 'Altavoz Bluetooth', speakerGrp);
    spawnX = 0;
    spawnZ = 2.65;
  }

  // =====================================================
  // ROOM 2: CUARTO (Upgraded Luxury Master Bedroom & Bed!)
  // =====================================================
  else if (roomId === 'cuarto') {
    // Plush wide woven bedroom rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.025, 3.4),
      makeMat(isCondo ? '#CBD5E1' : '#EDE4D5', 0.96, 0.0)
    );
    rug.position.set(0, 0.015, -1.35);
    root.add(rug);

    // Sculpted upholstered King Platform Bed with brass legs, tufted velvet headboard & layered bedding!
    const bedGrp = new THREE.Group();
    const frameMat = makeMat(isCondo ? '#1E293B' : '#5C3A21', 0.46, 0.12);
    const velvetMat = makeMat(isCondo ? '#334155' : '#0B6E69', 0.92, 0.0);
    const brassMat = makeMat('#D9A033', 0.24, 0.82);

    const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.34, 2.55), frameMat);
    bedBase.position.set(0, 0.22, 0);
    bedBase.castShadow = true;

    // Brass tapered legs
    [
      [-1.2, -1.15],
      [1.2, -1.15],
      [-1.2, 1.15],
      [1.2, 1.15],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.16, 10), brassMat);
      leg.position.set(lx, 0.08, lz);
      bedGrp.add(leg);
    });

    // Deep tufted velvet headboard + brass inlay bars
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.38, 0.18), velvetMat);
    headboard.position.set(0, 0.82, -1.26);
    headboard.castShadow = true;
    const hbFrame = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.06, 0.2), brassMat);
    hbFrame.position.set(0, 1.52, -1.26);
    bedGrp.add(headboard, hbFrame);
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.88, 6, 10), velvetMat);
      tuft.scale.set(1.1, 1.0, 0.35);
      tuft.position.set(i * 0.52, 0.82, -1.15);
      bedGrp.add(tuft);
    }

    // Thick hotel mattress
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.28, 2.34),
      makeMat('#FFFFFF', 0.9, 0.0)
    );
    mattress.position.set(0, 0.52, 0.02);

    // Layered quilted comforter + turned-back crisp sheet + folded terracotta throw blanket
    const sheetFold = new THREE.Mesh(
      new THREE.BoxGeometry(2.48, 0.12, 0.42),
      makeMat('#F8FAFC', 0.92, 0.0)
    );
    sheetFold.position.set(0, 0.65, -0.46);
    const duvet = new THREE.Mesh(
      new THREE.BoxGeometry(2.54, 0.2, 1.62),
      makeMat(isCondo ? '#0B6E69' : '#E07A5F', 0.9, 0.0)
    );
    duvet.position.set(0, 0.6, 0.42);
    duvet.castShadow = true;
    const throwBlanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.56, 0.09, 0.58),
      makeMat(isCondo ? '#D9A033' : '#1E3A5F', 0.92, 0.0)
    );
    throwBlanket.position.set(0, 0.69, 0.86);

    // 4 Plump layered pillows + central gold lumbar cushion
    const pillowWhite = makeMat('#F8FAFC', 0.92, 0.0);
    const pillowAccent = makeMat(isCondo ? '#CBD5E1' : '#F4D35E', 0.88, 0.0);
    [-0.64, 0.64].forEach((px) => {
      const backP = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.48), pillowWhite);
      backP.scale.set(1, 0.85, 1);
      backP.position.set(px, 0.78, -0.86);
      backP.rotation.x = 0.26;
      const frontP = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.36), pillowAccent);
      frontP.position.set(px, 0.74, -0.58);
      frontP.rotation.x = 0.28;
      bedGrp.add(backP, frontP);
    });
    const lumbar = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.48, 6, 12), makeMat('#0B6E69', 0.9, 0.0));
    lumbar.rotation.z = Math.PI / 2;
    lumbar.position.set(0, 0.75, -0.42);
    bedGrp.add(bedBase, mattress, sheetFold, duvet, throwBlanket, lumbar);

    bedGrp.position.set(0, 0, -roomD / 2 + 1.55);
    root.add(bedGrp);

    // Twin modern floating nightstands + switch-controlled warm glowing brass bedside lamps + digital clock
    [-2.05, 2.05].forEach((nx, idx) => {
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.48, 0.56),
        makeMat(isCondo ? '#334155' : '#6F492C', 0.5, 0.1)
      );
      stand.position.set(nx, 0.24, -roomD / 2 + 0.52);
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12), brassMat);
      lampBase.position.set(nx, 0.59, -roomD / 2 + 0.52);
      const shadeMat = makeMat('#FFFBEB', 0.5, 0.0, { emissive: '#FDE68A', emissiveIntensity: 1.0 });
      lampEmissiveMats.push(shadeMat);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.26, 14), shadeMat);
      shade.position.set(nx, 0.84, -roomD / 2 + 0.52);
      root.add(stand, lampBase, shade);
      if (idx === 1) {
        const clock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.08), makeMat('#0F172A', 0.25, 0.4));
        clock.position.set(nx - 0.16, 0.52, -roomD / 2 + 0.68);
        const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.055), new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
        clockFace.position.set(nx - 0.16, 0.52, -roomD / 2 + 0.725);
        root.add(clock, clockFace);
      }
    });

    // Large full-height mirrored Wardrobe Closet on the left wall (interactive: realistic clothes changing!)
    const closetBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 2.7, 2.9),
      makeMat(isCondo ? '#1E293B' : '#7C4D2B', 0.48, 0.12)
    );
    closetBody.position.set(-roomW / 2 + 0.42, 1.35, -0.6);
    const mirrorL = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 2.25),
      makeMat('#E2E8F0', 0.08, 0.88)
    );
    mirrorL.rotation.y = Math.PI / 2;
    mirrorL.position.set(-roomW / 2 + 0.77, 1.36, -1.28);
    const mirrorR = mirrorL.clone();
    mirrorR.position.z = 0.08;
    [closetBody, mirrorL, mirrorR].forEach((m) => {
      m.userData.interact = 'closet';
      closetHitMeshes.push(m);
    });
    const closetSignTex = createDoorSignTexture('Clóset · Ropa', '#6D28D9');
    textures.push(closetSignTex);
    const closetSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.3),
      new THREE.MeshBasicMaterial({ map: closetSignTex, side: THREE.DoubleSide })
    );
    closetSign.rotation.y = Math.PI / 2;
    closetSign.position.set(-roomW / 2 + 0.78, 2.86, -0.6);
    closetSign.userData.interact = 'closet';
    closetHitMeshes.push(closetSign);
    root.add(closetBody, mirrorL, mirrorR, closetSign);

    // Stylish Vanity Desk with round glowing backlit mirror & plush stool on the right wall
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 1.65), makeMat('#F8FAFC', 0.35, 0.1));
    desk.position.set(roomW / 2 - 0.42, 0.76, -0.5);
    const deskLeg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.74, 0.14), brassMat);
    deskLeg.position.set(roomW / 2 - 0.42, 0.37, -1.18);
    const deskLeg2 = deskLeg.clone();
    deskLeg2.position.z = 0.18;
    const vMirror = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 24),
      makeMat('#E0F2FE', 0.08, 0.85, { emissive: '#FEF3C7', emissiveIntensity: 0.42 })
    );
    vMirror.rotation.y = -Math.PI / 2;
    vMirror.position.set(roomW / 2 - 0.08, 1.56, -0.5);
    const stoolGrp = new THREE.Group();
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.46, 14), velvetMat);
    stool.position.set(0, 0.23, 0);
    stoolGrp.add(stool);
    stoolGrp.position.set(roomW / 2 - 1.1, 0, -0.5);
    root.add(desk, deskLeg, deskLeg2, vMirror, stoolGrp);

    // Gorgeous framed artwork right above the tufted headboard + window
    addFramedArt(INTERIOR_ARTWORKS[3], -2.8, 2.08, -roomD / 2 + 0.1, 1.32, 1.72, 0);
    addFramedArt(INTERIOR_ARTWORKS[2], 0, 2.25, -roomD / 2 + 0.1, 1.95, 1.36, 0);
    addSplitAC('left', 1.8);
    addWindow('right', 1.8, 2.5, 2.0);
    addPlant(-4.1, 2.8, 1.15);
    addPlant(3.8, 2.9, 0.95);

    addDoorPortal('sala', 'Sala', 'front', -1.8, '#0B6E69');
    addDoorPortal('bano', 'Baño', 'front', 1.8, '#0284C7');
    addLightSwitch('front', -0.65);

    colliders.push(
      createBoxCollider(0, -roomD / 2 + 1.55, 2.8, 2.6, 0.1),
      createBoxCollider(-2.05, -roomD / 2 + 0.52, 0.78, 0.62, 0.08),
      createBoxCollider(2.05, -roomD / 2 + 0.52, 0.78, 0.62, 0.08),
      createBoxCollider(-roomW / 2 + 0.42, -0.6, 0.75, 2.95, 0.08),
      createBoxCollider(roomW / 2 - 0.42, -0.5, 0.72, 1.68, 0.08)
    );
    registerFurniture('cuarto_bed', 'Cama King', bedGrp, { colliderIdx: 0, colliderW: 2.8, colliderD: 2.6 });
    registerFurniture('cuarto_stool', 'Taburete tocador', stoolGrp);
    spawnX = 0;
    spawnZ = 2.0;
  }

  // =====================================================
  // ROOM 3: COCINA (Modern Marble Kitchen + Island Bar)
  // =====================================================
  else if (roomId === 'cocina') {
    const cabMat = makeMat(isCondo ? '#1E293B' : '#0B6E69', 0.42, 0.12);
    const marbleMat = makeMat('#F8FAFC', 0.22, 0.15);

    // Back counter + upper cabinets + backsplash
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.88, 0.78), cabMat);
    baseCab.position.set(-0.6, 0.44, -roomD / 2 + 0.45);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(6.72, 0.08, 0.84), marbleMat);
    counterTop.position.set(-0.6, 0.92, -roomD / 2 + 0.45);
    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.78, 0.42), makeMat('#F1F5F9', 0.45, 0.08));
    upperCab.position.set(-1.6, 2.28, -roomD / 2 + 0.26);
    root.add(baseCab, counterTop, upperCab);

    // Induction stovetop + glowing rings + steel range hood
    const stove = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.56), makeMat('#0F172A', 0.16, 0.6));
    stove.position.set(0.6, 0.97, -roomD / 2 + 0.45);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.56), makeMat('#CBD5E1', 0.25, 0.78));
    hood.position.set(0.6, 2.35, -roomD / 2 + 0.38);
    root.add(stove, hood);

    // Stainless Steel French-Door Fridge
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 2.25, 0.88),
      makeMat('#CBD5E1', 0.24, 0.82)
    );
    fridge.position.set(3.45, 1.125, -roomD / 2 + 0.52);
    const fLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.1, 0.9), makeMat('#334155', 0.4, 0.5));
    fLine.position.set(3.45, 1.15, -roomD / 2 + 0.52);
    root.add(fridge, fLine);

    // Central Marble Kitchen Island + 2 Barstools (editable group)
    const islandGrp = new THREE.Group();
    const island = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.15), cabMat);
    island.position.set(0, 0.45, 0);
    const islandTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 1.32), marbleMat);
    islandTop.position.set(0, 0.94, 0);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 14), makeMat('#D9A033', 0.3, 0.6));
    bowl.position.set(-0.4, 1.04, 0);
    islandGrp.add(island, islandTop, bowl);
    [-0.7, 0.7].forEach((bx) => {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.08, 12), makeMat('#E07A5F', 0.7, 0.05));
      seat.position.set(bx, 0.66, 0.92);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.64, 10), makeMat('#1E293B', 0.4, 0.6));
      leg.position.set(bx, 0.32, 0.92);
      islandGrp.add(seat, leg);
    });
    islandGrp.position.set(-0.2, 0, 0);
    root.add(islandGrp);
    registerFurniture('cocina_island', 'Isla central', islandGrp, { colliderIdx: 2, colliderW: 3.4, colliderD: 1.38 });

    // Glossy ceramic backsplash strip behind kitchen counter
    const kBackTileTex = createSeamlessPhotoTexture(bathWallTilesImg, 4, 0.85, '#E8EFF1', 'tile');
    textures.push(kBackTileTex);
    const backsplash = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 0.98),
      makeMat('#FFFFFF', 0.2, 0.08, { map: kBackTileTex })
    );
    backsplash.position.set(-0.6, 1.44, -roomD / 2 + 0.025);
    root.add(backsplash);

    // Full kitchen electrical appliances: Microwave, Espresso Coffee Maker, Digital Rice Cooker & Blender
    const microwave = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.44), makeMat('#334155', 0.28, 0.52));
    microwave.position.set(-2.65, 1.15, -roomD / 2 + 0.42);
    const mwDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.28), makeMat('#0F172A', 0.1, 0.7));
    mwDoor.position.set(-2.72, 1.15, -roomD / 2 + 0.645);
    const coffeeMaker = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), makeMat('#1E293B', 0.25, 0.55));
    coffeeMaker.position.set(-1.6, 1.18, -roomD / 2 + 0.42);
    const riceCooker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.28, 16), makeMat('#F8FAFC', 0.25, 0.15));
    riceCooker.position.set(-0.65, 1.1, -roomD / 2 + 0.42);
    const blenderBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), makeMat('#94A3B8', 0.25, 0.65));
    blenderBase.position.set(2.1, 1.05, -roomD / 2 + 0.42);
    const blenderJar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.28, 12), makeMat('#BAE6FD', 0.1, 0.1, { transparent: true, opacity: 0.62 }));
    blenderJar.position.set(2.1, 1.28, -roomD / 2 + 0.42);
    root.add(microwave, mwDoor, coffeeMaker, riceCooker, blenderBase, blenderJar);

    // Warm pendant lights over kitchen island
    [-0.95, 0.55].forEach((px) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), makeMat('#1E293B', 0.5, 0.4));
      cord.position.set(px, 3.38, 0);
      const globeMat = makeMat('#FFFBEB', 0.25, 0.0, { emissive: '#FDE68A', emissiveIntensity: 1.0 });
      lampEmissiveMats.push(globeMat);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), globeMat);
      globe.position.set(px, 2.86, 0);
      root.add(cord, globe);
    });

    addFramedArt(INTERIOR_ARTWORKS[3], -3.6, 1.98, 0.2, 1.1, 1.4, Math.PI / 2);
    addWindow('right', -0.4, 2.6, 1.8);
    addPlant(3.9, 2.6, 0.95);

    addDoorPortal('sala', 'Sala', 'front', -1.8, '#0B6E69');
    addDoorPortal('comedor', 'Comedor', 'front', 1.8, '#C88A1E');
    addLightSwitch('front', -0.65);

    colliders.push(
      createBoxCollider(-0.6, -roomD / 2 + 0.45, 6.7, 0.85, 0.1),
      createBoxCollider(3.45, -roomD / 2 + 0.52, 1.25, 0.92, 0.1),
      createBoxCollider(-0.2, 0.0, 3.4, 1.38, 0.12)
    );
    spawnX = 0;
    spawnZ = 2.1;
  }

  // =====================================================
  // ROOM 4: COMEDOR (Warm 6-Seat Dining Room)
  // =====================================================
  else if (roomId === 'comedor') {
    const woodMat = makeMat(isCondo ? '#1E293B' : '#7C4D2B', 0.48, 0.12);
    const diningGrp = new THREE.Group();
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.5), woodMat);
    tableTop.position.set(0, 0.78, 0);
    tableTop.castShadow = true;
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.74, 0.95), makeMat('#1E293B', 0.4, 0.4));
    pedL.position.set(-1.1, 0.37, 0);
    const pedR = pedL.clone();
    pedR.position.x = 1.1;
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 12), makeMat('#F8FAFC', 0.3, 0.1));
    vase.position.set(0, 0.98, 0);
    const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), makeMat('#F472B6', 0.7, 0.0));
    flower.position.set(0, 1.22, 0);
    diningGrp.add(tableTop, pedL, pedR, vase, flower);

    // 6 Sculpted dining chairs
    const chairMat = makeMat(isCondo ? '#475569' : '#0B6E69', 0.75, 0.04);
    [-1.05, 0, 1.05].forEach((cx) => {
      [-0.98, 0.98].forEach((cz) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.48), chairMat);
        seat.position.set(cx, 0.46, cz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.08), chairMat);
        back.position.set(cx, 0.72, cz + (cz > 0 ? 0.2 : -0.2));
        diningGrp.add(seat, back);
      });
    });
    diningGrp.position.set(0, 0, -0.2);
    root.add(diningGrp);

    // Sideboard credenza
    const sideboard = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.8, 0.56), woodMat);
    sideboard.position.set(0, 0.4, -roomD / 2 + 0.38);
    root.add(sideboard);

    // Linear brass pendant light suspended over dining table (switch-controlled)
    const dinLightMat = makeMat('#FEF3C7', 0.2, 0.4, {
      emissive: '#FDE68A',
      emissiveIntensity: 1.05,
    });
    lampEmissiveMats.push(dinLightMat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.16), dinLightMat);
    bar.position.set(0, 2.75, -0.2);
    root.add(bar);

    // Chilled water dispenser & fruit bowl on credenza
    const dispenserGrp = new THREE.Group();
    const dispenser = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.42), makeMat('#F8FAFC', 0.25, 0.1));
    dispenser.position.set(0, 0.525, 0);
    const waterJug = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 14), makeMat('#7DD3FC', 0.12, 0.08, { transparent: true, opacity: 0.72 }));
    waterJug.position.set(0, 1.26, 0);
    dispenserGrp.add(dispenser, waterJug);
    dispenserGrp.position.set(3.2, 0, -roomD / 2 + 0.42);
    const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.12, 14), makeMat('#D9A033', 0.3, 0.6));
    fruitBowl.position.set(0.85, 0.86, -roomD / 2 + 0.38);
    root.add(dispenserGrp, fruitBowl);
    registerFurniture('comedor_table', 'Mesa comedor', diningGrp, { colliderIdx: 0, colliderW: 3.5, colliderD: 2.25 });
    registerFurniture('comedor_dispenser', 'Dispensador', dispenserGrp);

    addFramedArt(INTERIOR_ARTWORKS[2], 0, 2.05, -roomD / 2 + 0.1, 2.35, 1.55, 0);
    addWindow('right', -0.2, 2.8, 2.05);
    addPlant(-3.8, -2.9, 1.15);

    addDoorPortal('sala', 'Sala', 'front', -1.8, '#0B6E69');
    addDoorPortal('cocina', 'Cocina', 'front', 1.8, '#D97706');
    addLightSwitch('front', -0.65);

    colliders.push(
      createBoxCollider(0, -0.2, 3.5, 2.25, 0.1),
      createBoxCollider(0, -roomD / 2 + 0.38, 3.2, 0.65, 0.08)
    );
    spawnX = 0;
    spawnZ = 2.2;
  }

  // =====================================================
  // ROOM 5: BAÑO (Spa Rain Shower + Deep Soaking Tub)
  // =====================================================
  else {
    const stoneMat = makeMat('#F8FAFC', 0.2, 0.1);
    const chromeMat = makeMat('#E2E8F0', 0.14, 0.9);

    // Interactive spa controls and clothing basket.
    const addBathTarget = (mesh: THREE.Mesh, action: 'shower' | 'tub' | 'basket') => {
      mesh.userData.bathAction = action;
      if (action === 'basket') laundryHitMeshes.push(mesh);
      else bathHitMeshes.push(mesh);
      return mesh;
    };

    // Freestanding soaking tub
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 0.96), stoneMat);
    tub.position.set(-2.3, 0.31, -roomD / 2 + 0.78);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 0.74),
      makeMat('#38BDF8', 0.12, 0.15, { transparent: true, opacity: 0.72 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(-2.3, 0.58, -roomD / 2 + 0.78);
    root.add(tub, water);
    const tubRim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 1.02), chromeMat);
    tubRim.position.set(-2.3, 0.61, -roomD / 2 + 0.78);
    root.add(tubRim);
    addBathTarget(tub, 'tub');

    // Walk-in rain shower with glass partition
    const tray = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 1.75), makeMat('#CBD5E1', 0.4, 0.1));
    tray.position.set(2.9, 0.04, -roomD / 2 + 1.0);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 2.2, 1.75),
      makeMat('#E0F2FE', 0.05, 0.15, { transparent: true, opacity: 0.32 })
    );
    glass.position.set(1.9, 1.1, -roomD / 2 + 1.0);
    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), chromeMat);
    showerHead.position.set(2.9, 2.38, -roomD / 2 + 0.72);
    root.add(tray, glass, showerHead);
    const showerControl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 16), chromeMat);
    showerControl.position.set(1.94, 1.05, -roomD / 2 + 1.72);
    root.add(showerControl);
    addBathTarget(tray, 'shower');

    // Double vanity sink + backlit LED mirror
    const vanity = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.78, 0.64),
      makeMat(isCondo ? '#1E293B' : '#8D5F3C', 0.48, 0.1)
    );
    vanity.position.set(0, 0.39, -roomD / 2 + 0.42);
    const sinkTop = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.08, 0.68), stoneMat);
    sinkTop.position.set(0, 0.81, -roomD / 2 + 0.42);
    const ledMirrorMat = makeMat('#E0F2FE', 0.08, 0.85, {
      emissive: '#BAE6FD',
      emissiveIntensity: 0.6,
    });
    lampEmissiveMats.push(ledMirrorMat);
    const ledMirror = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.05, 0.06), ledMirrorMat);
    ledMirror.position.set(0, 1.72, -roomD / 2 + 0.08);
    root.add(vanity, sinkTop, ledMirror);

    // Warm wall vanity sconces flanking mirror (switch-controlled)
    [-1.18, 1.18].forEach((sx) => {
      const sconceMat = makeMat('#FFFBEB', 0.25, 0.0, { emissive: '#FDE68A', emissiveIntensity: 1.0 });
      lampEmissiveMats.push(sconceMat);
      const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 12), sconceMat);
      sconce.position.set(sx, 1.72, -roomD / 2 + 0.14);
      root.add(sconce);
    });

    // Modern front-load automatic washing machine & heated chrome towel rack
    const washer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.72), stoneMat);
    washer.position.set(roomW / 2 - 0.56, 0.46, 1.45);
    const washerDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18),
      makeMat('#1E293B', 0.12, 0.7)
    );
    washerDrum.rotation.z = Math.PI / 2;
    washerDrum.position.set(roomW / 2 - 0.94, 0.48, 1.45);
    const washerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.62), makeMat('#CBD5E1', 0.3, 0.6));
    washerPanel.position.set(roomW / 2 - 0.94, 0.82, 1.45);
    const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 8), chromeMat);
    towelBar.rotation.x = Math.PI / 2;
    towelBar.position.set(-roomW / 2 + 0.14, 1.38, 1.6);
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.48), makeMat('#0B6E69', 0.92, 0.0));
    towel.position.set(-roomW / 2 + 0.17, 1.12, 1.6);
    root.add(washer, washerDrum, washerPanel, towelBar, towel);
    const basketGroup = new THREE.Group();
    const basketMat = makeMat('#B88958', 0.9, 0.02);
    const basketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.48, 12, 1, true), basketMat);
    basketBody.position.y = 0.24;
    const basketBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 12), basketMat);
    basketBase.position.y = 0.04;
    basketGroup.add(basketBody, basketBase);
    basketGroup.position.set(roomW / 2 - 1.55, 0, 2.55);
    basketGroup.userData.bathAction = 'basket';
    laundryHitMeshes.push(basketBody, basketBase);
    root.add(basketGroup);
    registerFurniture('bano_basket', 'Cesta de ropa', basketGroup);
    const foldedLaundry = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.3), makeMat('#0B6E69', 0.95, 0));
    foldedLaundry.position.set(roomW / 2 - 1.55, 0.1, 1.9);
    foldedLaundry.userData.bathAction = 'basket';
    laundryHitMeshes.push(foldedLaundry);
    root.add(foldedLaundry);

    // High-definition bathroom ceramic sink basins + gooseneck faucets + drains
    [-0.62, 0.62].forEach((bx) => {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.11, 20), stoneMat);
      basin.position.set(bx, 0.89, -roomD / 2 + 0.44);
      const drain = new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), makeMat('#334155', 0.3, 0.85));
      drain.rotation.x = -Math.PI / 2;
      drain.position.set(bx, 0.948, -roomD / 2 + 0.44);
      const spoutV = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.2, 10), chromeMat);
      spoutV.position.set(bx, 0.95, -roomD / 2 + 0.22);
      const spoutH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.024, 0.16), chromeMat);
      spoutH.position.set(bx, 1.04, -roomD / 2 + 0.28);
      root.add(basin, drain, spoutV, spoutH);
    });

    // Animated falling rain-shower water droplets (shown during 3s shower sequence)
    const dropCount = 90;
    const dropPos = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      dropPos[i * 3] = 2.9 + (Math.random() - 0.5) * 0.52;
      dropPos[i * 3 + 1] = 0.25 + Math.random() * 2.05;
      dropPos[i * 3 + 2] = -roomD / 2 + 0.78 + (Math.random() - 0.5) * 0.52;
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
    showerDroplets = new THREE.Points(
      dropGeo,
      new THREE.PointsMaterial({ color: '#BAE6FD', size: 0.065, transparent: true, opacity: 0.85 })
    );
    showerDroplets.visible = false;
    root.add(showerDroplets);

    // Folded clothes neatly placed on bathroom teak bench during shower (PG-13 realism)
    const benchGrp = new THREE.Group();
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.36), makeMat('#8D5F3C', 0.65, 0.08));
    bench.position.set(0, 0.21, 0);
    benchGrp.add(bench);
    benchGrp.position.set(1.38, 0, -roomD / 2 + 1.15);
    root.add(benchGrp);
    registerFurniture('bano_bench', 'Banco de teca', benchGrp);
    foldedClothesProp = new THREE.Group();
    const fcShirt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.26), makeMat('#0B6E69', 0.9, 0.0));
    fcShirt.position.set(0, 0.04, 0);
    const fcPants = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.24), makeMat('#334155', 0.92, 0.0));
    fcPants.position.set(0, 0.11, 0);
    foldedClothesProp.add(fcShirt, fcPants);
    foldedClothesProp.position.set(1.38, 0.42, -roomD / 2 + 1.15);
    foldedClothesProp.visible = false;
    root.add(foldedClothesProp);

    // High-definition sculpted porcelain toilet (pedestal, oval bowl, seat lid, tank, chrome flush button)
    const wcPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 16), stoneMat);
    wcPedestal.position.set(-roomW / 2 + 0.56, 0.19, 0.45);
    const wcBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.14, 18), stoneMat);
    wcBowl.scale.set(1.18, 1, 0.9);
    wcBowl.position.set(-roomW / 2 + 0.6, 0.42, 0.45);
    const wcSeat = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 20), makeMat('#FFFFFF', 0.18, 0.05));
    wcSeat.rotation.x = Math.PI / 2;
    wcSeat.scale.set(1.15, 0.92, 1);
    wcSeat.position.set(-roomW / 2 + 0.6, 0.49, 0.45);
    const wcLid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.36), stoneMat);
    wcLid.position.set(-roomW / 2 + 0.38, 0.69, 0.45);
    const wcTank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.46), stoneMat);
    wcTank.position.set(-roomW / 2 + 0.24, 0.64, 0.45);
    const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), chromeMat);
    flushBtn.position.set(-roomW / 2 + 0.24, 0.895, 0.45);
    root.add(wcPedestal, wcBowl, wcSeat, wcLid, wcTank, flushBtn);

    addFramedArt(INTERIOR_ARTWORKS[3], roomW / 2 - 0.1, 1.9, 0.4, 0.96, 1.28, -Math.PI / 2);
    addPlant(-3.4, 2.2, 0.95);

    addDoorPortal('sala', 'Sala', 'front', -1.6, '#0B6E69');
    addDoorPortal('cuarto', 'Cuarto', 'front', 1.6, '#6D28D9');
    addLightSwitch('front', -0.45);

    colliders.push(
      createBoxCollider(-2.3, -roomD / 2 + 0.78, 1.95, 1.02, 0.1),
      createBoxCollider(0, -roomD / 2 + 0.42, 2.4, 0.7, 0.1),
      createBoxCollider(1.9, -roomD / 2 + 1.0, 0.18, 1.8, 0.1),
      createBoxCollider(roomW / 2 - 0.56, 1.45, 0.8, 0.76, 0.08)
    );
    spawnX = 0;
    spawnZ = 1.6;
  }

  // Player avatar standing cleanly inside the room WITH bright overhead emerald/gold identity beacon!
  const player = buildCompositeCharacter(initialAppearance, 1.06);
  attachPlayerMarker(player);
  player.group.position.set(spawnX, 0, spawnZ);
  player.group.rotation.y = Math.PI;
  root.add(player.group);

  // Tasteful PG-13 white bath towel wrap attached to player torso (visible only during shower/tub)
  bathTowelWrap = new THREE.Group();
  const towelBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.62, 16),
    makeMat('#F8FAFC', 0.94, 0.0)
  );
  towelBody.position.set(0, 0.84, 0);
  const towelHem = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.022, 8, 18),
    makeMat('#0B6E69', 0.88, 0.0)
  );
  towelHem.rotation.x = Math.PI / 2;
  towelHem.position.set(0, 1.14, 0);
  bathTowelWrap.add(towelBody, towelHem);
  bathTowelWrap.visible = false;
  player.group.add(bathTowelWrap);

  // Glowing emerald floor ring that highlights the currently selected furniture piece in Edit mode
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.92, 32),
    new THREE.MeshBasicMaterial({
      color: '#10B981',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.04;
  selectionRing.visible = false;
  root.add(selectionRing);

  const setFurnitureTransform = (id: string, x: number, z: number, rotY: number) => {
    const item = editableFurniture.find((f) => f.id === id);
    if (!item) return;
    const clampedX = THREE.MathUtils.clamp(x, -roomW / 2 + 0.65, roomW / 2 - 0.65);
    const clampedZ = THREE.MathUtils.clamp(z, -roomD / 2 + 0.65, roomD / 2 - 0.65);
    item.group.position.set(clampedX, item.group.position.y, clampedZ);
    item.group.rotation.y = rotY;
    if (
      item.colliderIdx !== undefined &&
      item.colliderW !== undefined &&
      item.colliderD !== undefined &&
      colliders[item.colliderIdx]
    ) {
      const c = Math.abs(Math.cos(rotY));
      const s = Math.abs(Math.sin(rotY));
      const wRot = item.colliderW * c + item.colliderD * s;
      const dRot = item.colliderW * s + item.colliderD * c;
      colliders[item.colliderIdx] = createBoxCollider(clampedX, clampedZ, wRot, dRot, 0.1);
    }
    if (selectionRing.visible) {
      selectionRing.position.set(clampedX, 0.04, clampedZ);
      const rad = item.colliderW ? Math.max(0.72, Math.max(item.colliderW, item.colliderD ?? 0.8) * 0.56) : 0.62;
      selectionRing.scale.set(rad, rad, 1);
    }
  };

  const resetFurniture = (id?: string) => {
    editableFurniture.forEach((item) => {
      if (!id || item.id === id) {
        setFurnitureTransform(item.id, item.defaultPos.x, item.defaultPos.z, item.defaultRotY);
      }
    });
  };

  const selectFurnitureRing = (id: string | null) => {
    if (!id) {
      selectionRing.visible = false;
      return;
    }
    const item = editableFurniture.find((f) => f.id === id);
    if (!item) {
      selectionRing.visible = false;
      return;
    }
    selectionRing.visible = true;
    selectionRing.position.set(item.group.position.x, 0.04, item.group.position.z);
    const rad = item.colliderW ? Math.max(0.72, Math.max(item.colliderW, item.colliderD ?? 0.8) * 0.56) : 0.62;
    selectionRing.scale.set(rad, rad, 1);
  };

  const setLightsOn = (on: boolean) => {
    roomPointLight.intensity = on ? 20 : 0.0;
    lampEmissiveMats.forEach((m) => {
      m.emissiveIntensity = on ? 1.12 : 0.015;
    });
    switchPaddles.forEach((p) => {
      p.rotation.x = on ? -0.22 : 0.22;
    });
    switchLedMats.forEach((lm) => {
      lm.color.set(on ? '#10B981' : '#EF4444');
    });
  };

  const setFloorStyle = (style: HomeFloorStyleId) => {
    const nextTex = createFloorPatternTexture(style);
    floorMat.map = nextTex;
    floorMat.roughness = style === 'wood' ? 0.56 : style === 'terracotta' ? 0.68 : 0.24;
    floorMat.needsUpdate = true;
    currentFloorTex.dispose();
    currentFloorTex = nextTex;
  };

  const updatePlayerAppearance = (app: CharacterAppearance) => {
    syncCharacterAppearance(player, app);
  };

  const dispose = () => {
    currentFloorTex.dispose();
    textures.forEach((t) => t.dispose());
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        if (!obj.userData.sharedGeometry) obj.geometry.dispose();
        if (!obj.userData.sharedMaterial) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      }
    });
  };

  return {
    root,
    groundMesh,
    colliders,
    bounds: {
      minX: -roomW / 2 + 0.42,
      maxX: roomW / 2 - 0.42,
      minZ: -roomD / 2 + 0.42,
      maxZ: roomD / 2 - 0.42,
      wallH,
    },
    player,
    tvHitMesh,
    sofaHitMeshes,
    switchHitMeshes,
    bathHitMeshes,
    laundryHitMeshes,
    windowHitMeshes,
    closetHitMeshes,
    showerDroplets,
    bathTowelWrap,
    foldedClothesProp,
    sofaAnchor,
    artworkTargets,
    doorTargets,
    editableFurniture,
    setFurnitureTransform,
    resetFurniture,
    selectFurnitureRing,
    setLightsOn,
    setTvPowered: (on: boolean) => {
      if (!tvHitMesh) return;
      const mat = tvHitMesh.material as THREE.MeshBasicMaterial;
      const nextMap = on ? tvOnTex : tvOffTex;
      if (nextMap && mat.map !== nextMap) {
        mat.map = nextMap;
        mat.needsUpdate = true;
      }
    },
    setFloorStyle,
    updatePlayerAppearance,
    dispose,
  };
}
