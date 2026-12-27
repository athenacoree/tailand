import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export type RealisticAvatarId = 'male' | 'female';

export const AVATAR_READY_EVENT = 'sawasdee:avatar-ready';

export interface LoadedRealisticAvatar {
  id: RealisticAvatarId;
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  play: (name: 'idle' | 'walk' | 'run') => boolean;
  update: (deltaSeconds: number) => void;
  stop: () => void;
}

// Re-enabled: both rigged humanoid GLB assets load smoothly with shared GPU buffers
// and realisticRigAnimator adds full face rig, hair cap, blinking, body sculpting morphs & living idle motion.
export const ENABLE_REALISTIC_MALE = true;

const MODEL_PATHS: Record<RealisticAvatarId, string> = {
  male: 'assets/avatars/man-base-character-rigged.glb',
  female: 'assets/avatars/woman-base-character-rigged.glb',
};
const MODEL_URLS: Record<RealisticAvatarId, string> = {
  male: `${import.meta.env.BASE_URL}${MODEL_PATHS.male}`,
  female: `${import.meta.env.BASE_URL}${MODEL_PATHS.female}`,
};
const MODEL_SIZES: Record<RealisticAvatarId, number> = {
  male: 584_704,
  female: 906_240,
};

type ReleaseAsset = { path: string; hash: string };
let releaseAssetsRequest: Promise<ReleaseAsset[]> | null = null;

async function getReleaseAssets(): Promise<ReleaseAsset[]> {
  if (!releaseAssetsRequest) {
    releaseAssetsRequest = (async () => {
      try {
        const manifestUrl = new URL(`${import.meta.env.BASE_URL}release-manifest.json`, document.baseURI);
        const response = await fetch(manifestUrl.href, { cache: 'no-store' });
        if (!response.ok) return [];
        const manifest = (await response.json()) as { assets?: ReleaseAsset[] };
        return Array.isArray(manifest.assets) ? manifest.assets : [];
      } catch {
        return [];
      }
    })();
  }
  return releaseAssetsRequest;
}

async function resolveVersionedModelUrl(id: RealisticAvatarId): Promise<string> {
  const path = MODEL_PATHS[id];
  let hash = '';
  try {
    hash = localStorage.getItem(`sawasdee-avatar-hash:${path}`) ?? '';
  } catch {
    /* storage may be disabled */
  }
  const assets = await getReleaseAssets();
  const currentHash = assets.find((asset) => asset.path === path)?.hash;
  if (currentHash) {
    hash = currentHash;
    try {
      localStorage.setItem(`sawasdee-avatar-hash:${path}`, currentHash);
    } catch {
      /* session cache remains usable */
    }
  }
  const url = new URL(MODEL_URLS[id], document.baseURI);
  if (hash) url.searchParams.set('v', hash.slice(0, 16));
  return url.href;
}

THREE.Cache.enabled = true;
const loader = new GLTFLoader();
const sourceCache = new Map<RealisticAvatarId, Promise<GLTF>>();
const loadedSources = new Map<RealisticAvatarId, GLTF>();

export interface AvatarPreparationProgress {
  loaded: number;
  total: number;
  percent: number;
  current: string;
}

let preparationProgress: AvatarPreparationProgress = {
  loaded: 0,
  total: 0,
  percent: 0,
  current: 'Preparando modelos…',
};
const progressListeners = new Set<(progress: AvatarPreparationProgress) => void>();

function publishProgress(next: AvatarPreparationProgress) {
  preparationProgress = next;
  progressListeners.forEach((listener) => listener(next));
}

export function subscribeAvatarPreparation(listener: (progress: AvatarPreparationProgress) => void) {
  progressListeners.add(listener);
  listener(preparationProgress);
  return () => {
    progressListeners.delete(listener);
  };
}

export function getAvatarPreparationProgress() {
  return preparationProgress;
}

export function isAvatarPrepared(id: RealisticAvatarId): boolean {
  return loadedSources.has(id);
}

/**
 * Prepares BOTH rigged avatar GLBs (female and male) during the splash screen
 * so every player, companion, waiter, and street NPC spawns directly with the
 * real 3D model and zero ugly placeholder mannequin ever flashes on screen.
 */
export async function prepareGameAvatars(primaryId: RealisticAvatarId): Promise<void> {
  const effectivePrimary: RealisticAvatarId =
    primaryId === 'male' && !ENABLE_REALISTIC_MALE ? 'female' : primaryId;
  const secondaryId: RealisticAvatarId = effectivePrimary === 'female' ? 'male' : 'female';
  const ids: RealisticAvatarId[] = ENABLE_REALISTIC_MALE ? [effectivePrimary, secondaryId] : [effectivePrimary];
  const total = ids.reduce((acc, id) => acc + MODEL_SIZES[id], 0);
  const loadedById: Record<RealisticAvatarId, number> = { male: 0, female: 0 };

  publishProgress({
    loaded: 0,
    total,
    percent: 0,
    current: 'Cargando personajes 3D…',
  });

  await Promise.all(
    ids.map((id) =>
      loadSource(id, (bytes) => {
        loadedById[id] = Math.min(MODEL_SIZES[id], bytes);
        const loaded = loadedById.male + loadedById.female;
        publishProgress({
          loaded,
          total,
          percent: Math.min(99, Math.round((loaded / total) * 100)),
          current: 'Cargando personajes 3D…',
        });
      })
    )
  );

  publishProgress({ loaded: total, total, percent: 100, current: 'Avatar listo' });
}

/**
 * Shared rig normalization used by BOTH world scenes and AvatarPreview3D.
 * Geometries are SHARED across clones (zero GPU buffer duplication) and flagged
 * with userData.sharedGeometry / userData.sharedMaterial so disposal stays safe.
 */
function prepareAvatarInstance(gltf: GLTF, id: RealisticAvatarId, targetHeight = 1.82): THREE.Group | null {
  const root = clone(gltf.scene) as THREE.Group;
  root.visible = true;

  let armature: THREE.Object3D | undefined;
  const skinnedMeshes: THREE.SkinnedMesh[] = [];

  root.traverse((object) => {
    object.visible = true;
    if (!armature && object.name.toLowerCase().includes('armature')) armature = object;
    if (object instanceof THREE.Mesh) {
      // Share geometry across all instances to cut VRAM usage and GC spikes.
      object.userData.sharedGeometry = true;
      // Male model has no embedded textures (repaired PBR material); clone material
      // so skinColor tinting works independently per player without affecting others.
      if (id === 'male') {
        object.material = Array.isArray(object.material)
          ? object.material.map((m) => m.clone())
          : object.material.clone();
        object.userData.sharedMaterial = false;
      } else {
        object.userData.sharedMaterial = true;
      }
      // Mobile-friendly rendering: skip expensive skinned shadow passes.
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = false;
      if (object instanceof THREE.SkinnedMesh) {
        skinnedMeshes.push(object);
      }
    }
  });

  if (
    skinnedMeshes.length === 0 ||
    skinnedMeshes.some((mesh) => !mesh.skeleton || mesh.skeleton.bones.length === 0)
  ) {
    console.warn('[Sawasdee avatar] El GLB no contiene una malla esquelética válida:', id);
    return null;
  }

  // Both GLBs store the Armature at 0.01 scale while vertices are authored in metres.
  // Apply unit correction to skinned mesh nodes only so joint translations remain intact.
  const armatureScale = armature?.scale;
  const unitCorrection = armatureScale
    ? 1 /
      Math.max(
        0.0001,
        Math.min(
          Math.abs(armatureScale.x),
          Math.abs(armatureScale.y),
          Math.abs(armatureScale.z)
        )
      )
    : 1;

  if (unitCorrection !== 1) {
    skinnedMeshes.forEach((mesh) => {
      mesh.scale.multiplyScalar(unitCorrection);
      mesh.updateMatrix();
    });
  }

  root.scale.setScalar(1);
  root.updateMatrixWorld(true);

  skinnedMeshes.forEach((mesh) => {
    mesh.bind(mesh.skeleton, mesh.matrixWorld);
    mesh.skeleton.update();
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.visible = true;
    mesh.frustumCulled = false;
  });

  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const fitScale = size.y > 0.001 && Number.isFinite(size.y) ? targetHeight / size.y : 1;

  root.scale.setScalar(fitScale);
  root.position.set(
    -center.x * fitScale,
    -bounds.min.y * fitScale,
    -center.z * fitScale
  );
  root.updateMatrixWorld(true);
  root.userData.animationClips = gltf.animations;
  root.userData.avatarId = id;
  return root;
}

export function createPreparedAvatar(id: RealisticAvatarId): THREE.Group | null {
  if (id === 'male' && !ENABLE_REALISTIC_MALE) return null;
  const gltf = loadedSources.get(id);
  if (!gltf) return null;
  return prepareAvatarInstance(gltf, id, 1.82);
}

function loadSource(id: RealisticAvatarId, onProgress?: (loadedBytes: number) => void): Promise<GLTF> {
  const cached = sourceCache.get(id);
  if (cached) return cached;

  let modelUrl = new URL(MODEL_URLS[id], document.baseURI).href;
  const request = resolveVersionedModelUrl(id)
    .then((versionedUrl) => {
      modelUrl = versionedUrl;
      return loader.loadAsync(modelUrl, (event) => onProgress?.(event.loaded));
    })
    .then((gltf) => {
      loadedSources.set(id, gltf);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AVATAR_READY_EVENT, { detail: { id } }));
      }
      return gltf;
    })
    .catch((error: unknown) => {
      sourceCache.delete(id);
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `No se pudo cargar ${id === 'male' ? 'el modelo masculino' : 'el modelo femenino'} desde ${modelUrl}. ${detail}`
      );
    });
  sourceCache.set(id, request);
  return request;
}

/**
 * Loads one of the optimized rigged models with unified rig normalization
 * and shared geometry buffers. Used for standalone previews.
 */
export async function loadRealisticAvatar(id: RealisticAvatarId): Promise<LoadedRealisticAvatar> {
  const gltf = await loadSource(id);
  const root = prepareAvatarInstance(gltf, id, 1.88);
  if (!root) {
    throw new Error(`Modelo de avatar inválido: ${id}`);
  }

  const mixer = new THREE.AnimationMixer(root);
  const clips = gltf.animations.slice();
  const actions = new Map<string, THREE.AnimationAction>();

  for (const clip of clips) {
    const key = clip.name.trim().toLowerCase();
    if (key.includes('walk')) actions.set('walk', mixer.clipAction(clip));
    if (key.includes('run')) actions.set('run', mixer.clipAction(clip));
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
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !obj.userData.sharedMaterial) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
    },
  };
}

/** Releases cached avatar GLTF promises (call only on explicit reset/unload). */
export function clearRealisticAvatarSourceCache(): void {
  sourceCache.clear();
  loadedSources.clear();
}
