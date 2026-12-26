import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export type RealisticAvatarId = 'male' | 'female';

export interface LoadedRealisticAvatar {
  id: RealisticAvatarId;
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  play: (name: 'idle' | 'walk' | 'run') => boolean;
  update: (deltaSeconds: number) => void;
  stop: () => void;
}

// These filenames match the rigged GLB assets committed under public/assets/avatars.
const MODEL_URLS: Record<RealisticAvatarId, string> = {
  male: `${import.meta.env.BASE_URL}assets/avatars/man-base-character-rigged.glb`,
  female: `${import.meta.env.BASE_URL}assets/avatars/woman-base-character-rigged.glb`,
};

const loader = new GLTFLoader();
const sourceCache = new Map<RealisticAvatarId, Promise<GLTF>>();
const loadedSources = new Map<RealisticAvatarId, GLTF>();
export interface AvatarPreparationProgress { loaded: number; total: number; percent: number; current: string; }
let preparationProgress: AvatarPreparationProgress = { loaded: 0, total: 0, percent: 0, current: 'Preparando modelos…' };
const progressListeners = new Set<(progress: AvatarPreparationProgress) => void>();
function publishProgress(next: AvatarPreparationProgress) {
  preparationProgress = next;
  progressListeners.forEach((listener) => listener(next));
}
export function subscribeAvatarPreparation(listener: (progress: AvatarPreparationProgress) => void) {
  progressListeners.add(listener); listener(preparationProgress);
  return () => progressListeners.delete(listener);
}
export function getAvatarPreparationProgress() { return preparationProgress; }
export async function prepareGameAvatars(): Promise<void> {
  const ids: RealisticAvatarId[] = ['male', 'female'];
  const sizes: Record<RealisticAvatarId, number> = { male: 11354468, female: 12902608 };
  const total = ids.reduce((sum, id) => sum + sizes[id], 0);
  let loaded = 0;
  publishProgress({ loaded, total, percent: 0, current: 'Preparando avatares…' });
  for (const id of ids) {
    publishProgress({ loaded, total, percent: Math.round(loaded / total * 100), current: id === 'male' ? 'Cargando avatar masculino…' : 'Cargando avatar femenino…' });
    const completedBefore = loaded;
    const gltf = await loadSource(id, (bytes) => {
      const currentLoaded = Math.min(total, completedBefore + bytes);
      publishProgress({ loaded: currentLoaded, total, percent: Math.min(99, Math.round(currentLoaded / total * 100)), current: id === 'male' ? 'Descargando avatar masculino…' : 'Descargando avatar femenino…' });
    });
    loadedSources.set(id, gltf);
    loaded += sizes[id];
    publishProgress({ loaded, total, percent: Math.round(loaded / total * 100), current: 'Finalizando modelos…' });
  }
  publishProgress({ loaded: total, total, percent: 100, current: '¡El mundo está listo!' });
}
export function createPreparedAvatar(id: RealisticAvatarId): THREE.Group | null {
  const gltf = loadedSources.get(id);
  if (!gltf) return null;
  const root = clone(gltf.scene) as THREE.Group;
  root.visible = true;
  root.traverse((object) => {
    object.visible = true;
    if (object instanceof THREE.Mesh) {
      object.geometry = object.geometry.clone();
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();
      object.castShadow = true;
      object.receiveShadow = true;
      // Rigged GLB bounds can be incomplete before the first skeleton update.
      // Disable frustum culling so the avatar cannot disappear from the world
      // while Three.js is still calculating its animated bounds.
      object.frustumCulled = false;
    }
  });
  root.userData.animationClips = gltf.animations;

  // These two source GLBs store vertex positions in metres but export the
  // Armature node with an extra 0.01 scale. Compensate that unit mismatch
  // before measuring the skinned mesh; otherwise the world can receive a
  // character roughly 100x too small depending on when bounds are evaluated.
  const armature = root.children.find((child) =>
    child.name.toLowerCase().includes('armature')
  );
  const armatureScale = armature?.scale;
  const unitCorrection = armatureScale
    ? 1 / Math.max(0.0001, Math.min(
        Math.abs(armatureScale.x),
        Math.abs(armatureScale.y),
        Math.abs(armatureScale.z)
      ))
    : 1;
  root.scale.setScalar(unitCorrection);
  root.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const fitScale = size.y > 0.001 ? 1.82 / size.y : 1;
  root.scale.multiplyScalar(fitScale);
  root.position.set(
    -center.x * fitScale,
    -bounds.min.y * fitScale,
    -center.z * fitScale
  );
  root.updateMatrixWorld(true);
  return root;
}

function loadSource(id: RealisticAvatarId, onProgress?: (loadedBytes: number) => void): Promise<GLTF> {
  const cached = sourceCache.get(id);
  if (cached) return cached;

  const modelUrl = new URL(MODEL_URLS[id], document.baseURI).href;
  const request = loader.loadAsync(modelUrl, (event) => onProgress?.(event.loaded)).then((gltf) => { loadedSources.set(id, gltf); return gltf; }).catch((error: unknown) => {
    // A failed request must not poison the cache; a later retry can succeed.
    sourceCache.delete(id);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error("No se pudo cargar " + (id === 'male' ? 'el modelo masculino' : 'el modelo femenino') + " desde " + modelUrl + ". " + detail);
  });
  sourceCache.set(id, request);
  return request;
}

/**
 * Loads one of the optional rigged models. The caller owns the returned root
 * and must remove it from its scene and call stop() when the avatar is removed.
 * Geometry and materials are cloned per preview so scene cleanup cannot
 * dispose the cached source resources used by future avatars.
 */
export async function loadRealisticAvatar(id: RealisticAvatarId): Promise<LoadedRealisticAvatar> {
  const gltf = await loadSource(id);
  const root = clone(gltf.scene) as THREE.Group;

  root.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry = object.geometry.clone();
      if (Array.isArray(object.material)) {
        object.material = object.material.map((material) => material.clone());
      } else {
        object.material = object.material.clone();
      }
      object.frustumCulled = true;
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });

  const mixer = new THREE.AnimationMixer(root);
  const clips = gltf.animations.slice();
  const actions = new Map<string, THREE.AnimationAction>();

  for (const clip of clips) {
    const key = clip.name.trim().toLowerCase();
    if (key === 'walk' || key === 'run') {
      actions.set(key, mixer.clipAction(clip));
    }
  }

  let activeAction: THREE.AnimationAction | null = null;

  const play = (name: 'idle' | 'walk' | 'run'): boolean => {
    if (name === 'idle') {
      activeAction?.fadeOut(0.18);
      activeAction = null;
      return true;
    }

    const next = actions.get(name);
    if (!next) return false;
    if (activeAction !== next) {
      next.reset().fadeIn(0.18).play();
      activeAction?.fadeOut(0.18);
      activeAction = next;
    }
    return true;
  };

  return {
    id,
    root,
    mixer,
    clips,
    play,
    update: (deltaSeconds) => mixer.update(Math.max(0, Math.min(deltaSeconds, 0.1))),
    stop: () => {
      activeAction?.stop();
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}

/** Clears parsed source references when the app explicitly releases its avatar cache. */
export function clearRealisticAvatarSourceCache(): void {
  sourceCache.clear();
}
