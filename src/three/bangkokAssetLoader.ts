import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Shared cached GLB loader exclusively for Bangkok's authentic Thai & modern
 * high-detail PBR assets under `public/assets/bangkok/`.
 * Streamed asynchronously ONLY when entering Bangkok and cached via CacheFirst.
 */

export type BangkokAssetKey =
  // Extracted directly from the user's own bangkok-city-district.glb (zero pedestal!)
  | 'bkk_boat'
  | 'bkk_bts_train'
  | 'bkk_seven_eleven'
  | 'bkk_hotel_house'
  | 'bkk_shophouse'
  | 'bkk_food_cart'
  | 'bkk_streetlight'
  | 'bkk_tree'
  | 'bkk_bush'
  // Authentic CC0 Thai architecture & modern Bangkok high-detail GLBs
  | 'th_thai_temple'
  | 'th_wat_arun'
  | 'th_thai_stilt_house'
  | 'th_asian_shophouse'
  | 'th_university'
  | 'th_school'
  | 'th_shopping_mall'
  | 'th_office_tower'
  | 'th_glass_tower'
  | 'th_condo_tower'
  | 'th_modern_villa'
  | 'th_modern_house'
  | 'th_modern_townhouse'
  | 'th_police'
  | 'th_hospital'
  | 'th_bank'
  | 'th_cafe'
  | 'th_restaurant'
  | 'th_museum'
  | 'th_market'
  | 'th_bts_station'
  | 'th_lumpini_park'
  | 'th_dock_pier'
  | 'th_tuk_tuk'
  | 'th_longtail_boat'
  | 'th_taxi'
  | 'th_sedan'
  | 'th_bus'
  | 'th_police_suv'
  | 'th_ambulance'
  | 'th_street_lamp'
  | 'th_traffic_light'
  | 'th_bus_stop'
  | 'th_banyan_tree'
  | 'th_coconut_palm'
  | 'th_bamboo';

const gltfLoader = new GLTFLoader();
const sourceCache = new Map<BangkokAssetKey, Promise<THREE.Group>>();

function resolveAssetUrl(key: BangkokAssetKey): string {
  return new URL(`${import.meta.env.BASE_URL}assets/bangkok/${key}.glb`, document.baseURI).href;
}

export function loadBangkokAssetSource(key: BangkokAssetKey): Promise<THREE.Group> {
  const existing = sourceCache.get(key);
  if (existing) return existing;

  const url = resolveAssetUrl(key);
  const promise = gltfLoader
    .loadAsync(url)
    .then((gltf) => {
      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.userData.sharedBangkokAsset = true;
          obj.userData.sharedGeometry = true;
          obj.userData.sharedMaterial = true;
          obj.castShadow = false;
          obj.receiveShadow = false;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 0.88;
              if (mat.roughness > 0.96) mat.roughness = 0.92;
            }
          });
        }
      });
      return root;
    })
    .catch((err) => {
      sourceCache.delete(key);
      throw err;
    });

  sourceCache.set(key, promise);
  return promise;
}

export interface FitOptions {
  /** Target footprint box width (X) and depth (Z) for buildings/props. */
  fitW?: number;
  fitD?: number;
  /** Optional ceiling cap so tall towers stay in crisp miniature proportion. */
  maxH?: number;
  /** Exact height target (overrides footprint fit when specified). */
  fitH?: number;
  /** Exact longest horizontal span (great for boats, trains, cars). */
  fitLength?: number;
  /** Rotate model around Y *before* measuring footprint so oriented pieces fit squarely. */
  innerRotY?: number;
  /** Fine vertical nudge after flushing min.y to 0. */
  yOffset?: number;
}

export function instantiateFittedAsset(source: THREE.Group, opts: FitOptions): THREE.Group {
  const clone = source.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, opts.innerRotY ?? 0, 0);
  clone.scale.setScalar(1);
  clone.updateMatrixWorld(true);

  const innerPivot = new THREE.Group();
  innerPivot.add(clone);
  innerPivot.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(innerPivot);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());

  let scale = 1;
  if (opts.fitH !== undefined && size.y > 0.001) {
    scale = opts.fitH / size.y;
  } else if (opts.fitLength !== undefined) {
    const horizMax = Math.max(size.x, size.z, 0.001);
    scale = opts.fitLength / horizMax;
  } else if (opts.fitW !== undefined || opts.fitD !== undefined) {
    const sx = opts.fitW !== undefined && size.x > 0.001 ? opts.fitW / size.x : Infinity;
    const sz = opts.fitD !== undefined && size.z > 0.001 ? opts.fitD / size.z : Infinity;
    const sh = opts.maxH !== undefined && size.y > 0.001 ? opts.maxH / size.y : Infinity;
    const chosen = Math.min(sx, sz, sh);
    scale = Number.isFinite(chosen) && chosen > 0 ? chosen : 1;
  }

  innerPivot.scale.setScalar(scale);
  innerPivot.position.set(
    -center.x * scale,
    -bounds.min.y * scale + (opts.yOffset ?? 0),
    -center.z * scale
  );

  const holder = new THREE.Group();
  holder.add(innerPivot);
  return holder;
}

export function mountBangkokAsset(
  key: BangkokAssetKey,
  target: THREE.Object3D,
  opts: FitOptions & { x?: number; y?: number; z?: number; rotY?: number; buildingId?: string },
  signal: { cancelled: boolean },
  onReady?: (holder: THREE.Group) => void
): void {
  void loadBangkokAssetSource(key)
    .then((source) => {
      if (signal.cancelled) return;
      const holder = instantiateFittedAsset(source, opts);
      holder.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
      if (opts.rotY) holder.rotation.y = opts.rotY;
      if (opts.buildingId) {
        holder.traverse((obj) => {
          obj.userData.buildingId = opts.buildingId;
        });
      }
      target.add(holder);
      onReady?.(holder);
    })
    .catch((err: unknown) => {
      if (signal.cancelled) return;
      console.warn(`[Sawasdee Bangkok] No se pudo cargar ${key}.glb:`, err);
    });
}
