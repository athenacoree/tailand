import { useEffect, useRef } from 'react';
import {
  ArticulatedCharacter,
  replaceCharacterAvatarModel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';
import type { CharacterAppearance } from '../types/game';

/** Upgrades the active player avatar in place when a background GLB download completes. */
export function useAvatarReadyUpgrade(
  getPlayer: () => ArticulatedCharacter | null | undefined,
  appearance: CharacterAppearance
) {
  const appRef = useRef(appearance);
  appRef.current = appearance;

  useEffect(() => {
    const onReady = () => {
      const player = getPlayer();
      if (!player) return;
      replaceCharacterAvatarModel(player, appRef.current.gender);
      syncCharacterAppearance(player, appRef.current);
    };
    window.addEventListener(AVATAR_READY_EVENT, onReady);
    return () => window.removeEventListener(AVATAR_READY_EVENT, onReady);
  }, []);
}
