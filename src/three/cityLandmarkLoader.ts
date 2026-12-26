import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { ThailandCityId } from '../data/thailandCities';

export interface CityLandmarkPlacement {
  id: string;
  cityId: ThailandCityId;
  title: string;
  thaiName: string;
  path: string;
  sizeBytes: number;
  position: { x: number; y: number; z: number };
  rotationY: number;
  /** Target largest dimension (world units) for automatic Box3 scaling. */
  fitSize: number;
  /** Optional subtle ground sink or lift after grounding min.y = 0. */
  groundOffsetY?: number;
  /** Height of floating clickable label above ground. */
  labelHeight?: number;
  /** Category badge shown when tapping the landmark label. */
  category?: 'temple' | 'district' | 'university';
  /** Whether to place it as scenic horizon architecture (no player collider). */
  backdropOnly?: boolean;
  /** Optional extra note shown in the resource download panel. */
  description: string;
}

/**
 * Strictly city-scoped real Thailand 3D landmarks.
 * Each asset is downloaded and mounted ONLY when visiting its matching city.
 * All files are pre-optimized with WebP textures and KHR_mesh_quantization.
 */
export const CITY_LANDMARKS: CityLandmarkPlacement[] = [
  {
    id: 'bangkok_wat_borom_niwat',
    cityId: 'bangkok',
    title: 'Wat Borom Niwat',
    thaiName: 'วัดบรมนิวาสราชวรวิหาร',
    path: 'assets/landmarks/bangkok-wat-borom-niwat.glb',
    sizeBytes: 4_186_000,
    position: { x: -31.2, y: 0, z: -10.8 },
    rotationY: Math.PI / 2,
    fitSize: 10.8,
    groundOffsetY: 0.06,
    labelHeight: 6.4,
    category: 'temple',
    backdropOnly: true,
    description: 'Templo real histórico del distrito Pathum Wan, conectado por la avenida ribereña junto a Wat Arun.',
  },
  {
    id: 'chiangmai_step_building',
    cityId: 'chiang_mai',
    title: 'CMU STeP (Universidad)',
    thaiName: 'อุทยานวิทยาศาสตร์ฯ มช.',
    path: 'assets/landmarks/chiangmai-step-building.glb',
    sizeBytes: 1_551_000,
    position: { x: -19.5, y: 0, z: 2.5 },
    rotationY: Math.PI / 2,
    fitSize: 17,
    groundOffsetY: -0.02,
    labelHeight: 6.2,
    category: 'university',
    backdropOnly: true,
    description: 'Edificio real Science & Technology Park de la Universidad de Chiang Mai (CMU).',
  },
];

export function getLandmarksForCity(cityId: ThailandCityId): CityLandmarkPlacement[] {
  return CITY_LANDMARKS.filter((entry) => entry.cityId === cityId);
}

const landmarkLoader = new GLTFLoader();
const landmarkCache = new Map<string, Promise<THREE.Group>>();

function resolveLandmarkUrl(relativePath: string): string {
  return new URL(`${import.meta.env.BASE_URL}${relativePath}`, document.baseURI).href;
}

function loadLandmarkSource(spec: CityLandmarkPlacement): Promise<THREE.Group> {
  const cached = landmarkCache.get(spec.id);
  if (cached) return cached;

  const url = resolveLandmarkUrl(spec.path);
  const promise = landmarkLoader
    .loadAsync(url)
    .then((gltf) => {
      const source = gltf.scene;
      source.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
          obj.frustumCulled = false;
          obj.userData.sharedLandmarkAsset = true;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 0.72;
            }
          });
        }
      });
      return source;
    })
    .catch((err) => {
      landmarkCache.delete(spec.id);
      throw err;
    });

  landmarkCache.set(spec.id, promise);
  return promise;
}

export interface MountedCityLandmarks {
  group: THREE.Group;
  loadedIds: string[];
  dispose: () => void;
}

/**
 * Loads ONLY the landmarks assigned to `cityId` asynchronously after the scene
 * is already interactive so city entry stays instantaneous.
 */
export function mountCityLandmarks(
  cityId: ThailandCityId,
  parent: THREE.Object3D,
  onStatus?: (status: { loading: boolean; loaded: number; total: number; label: string }) => void,
  signal?: { cancelled: boolean }
): MountedCityLandmarks {
  const specs = getLandmarksForCity(cityId);
  const group = new THREE.Group();
  group.name = `city-landmarks-${cityId}`;
  parent.add(group);

  const mounted: MountedCityLandmarks = {
    group,
    loadedIds: [],
    dispose: () => {
      parent.remove(group);
      // Geometries/materials/textures stay cached for instant revisits.
      group.clear();
    },
  };

  if (specs.length === 0) {
    onStatus?.({ loading: false, loaded: 0, total: 0, label: '' });
    return mounted;
  }

  let completed = 0;
  onStatus?.({
    loading: true,
    loaded: 0,
    total: specs.length,
    label: specs[0].title,
  });

  specs.forEach((spec) => {
    void loadLandmarkSource(spec)
      .then((source) => {
        if (signal?.cancelled) return;
        const instance = source.clone(true);
        instance.updateMatrixWorld(true);
        const rawBounds = new THREE.Box3().setFromObject(instance);
        const size = rawBounds.getSize(new THREE.Vector3());
        const center = rawBounds.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const fitScale = spec.fitSize / maxDim;

        const wrapper = new THREE.Group();
        wrapper.name = spec.id;
        instance.scale.setScalar(fitScale);
        instance.position.set(
          -center.x * fitScale,
          -rawBounds.min.y * fitScale + (spec.groundOffsetY ?? 0),
          -center.z * fitScale
        );
        wrapper.add(instance);
        wrapper.position.set(spec.position.x, spec.position.y, spec.position.z);
        wrapper.rotation.y = spec.rotationY;

        group.add(wrapper);
        mounted.loadedIds.push(spec.id);
        completed += 1;
        onStatus?.({
          loading: completed < specs.length,
          loaded: completed,
          total: specs.length,
          label: completed < specs.length ? specs[completed]?.title ?? '' : spec.title,
        });
      })
      .catch((error: unknown) => {
        if (signal?.cancelled) return;
        console.warn(`[Sawasdee] No se pudo cargar el monumento ${spec.id}:`, error);
        completed += 1;
        onStatus?.({
          loading: completed < specs.length,
          loaded: completed,
          total: specs.length,
          label: '',
        });
      });
  });

  return mounted;
}
