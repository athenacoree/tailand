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

// Keep the parsed source in memory so multiple players of the same model do not
// trigger duplicate network requests. Each player receives an independent rig.
const MODEL_URLS: Record<RealisticAvatarId, string> = {
  male: 'https://grab3d.com/dl/man-base-character-rigged/man-base-character-rigged.glb',
  female: 'https://grab3d.com/dl/woman-base-character-rigged/woman-base-character-rigged.glb',
};

const loader = new GLTFLoader();
const sourceCache = new Map<RealisticAvatarId, Promise<GLTF>>();

function loadSource(id: RealisticAvatarId): Promise<GLTF> {
  const cached = sourceCache.get(id);
  if (cached) return cached;

  const request = loader.loadAsync(MODEL_URLS[id]).catch((error: unknown) => {
    // A failed request must not poison the cache; a later retry can succeed.
    sourceCache.delete(id);
    throw error;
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
