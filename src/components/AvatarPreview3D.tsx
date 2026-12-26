import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  animateCharacterIdle,
  ArticulatedCharacter,
  buildCompositeCharacter,
  setCharacterNameLabel,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import avatarStudioBg from '../assets/images/avatar_studio_bg_1798172556824.jpg';
import { CharacterAppearance } from '../types/game';
import { GameLanguage, translate } from '../i18n';
import { LoadedRealisticAvatar, loadRealisticAvatar } from '../three/realisticAvatarLoader';

interface AvatarPreview3DProps {
  appearance: CharacterAppearance;
  focusMode?: 'full' | 'face';
  displayName?: string;
  className?: string;
  language?: GameLanguage;
}

/** Studio 3D avatar preview turntable supporting full-body & close-up face zoom plus live kawaii poses */
export const AvatarPreview3D: React.FC<AvatarPreview3DProps> = ({
  appearance,
  focusMode = 'full',
  displayName,
  className = '',
  language = 'es',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const charRef = useRef<ArticulatedCharacter | null>(null);
  const appRef = useRef(appearance);
  const focusRef = useRef(focusMode);
  const nameRef = useRef(displayName);
  const lastGenderRef = useRef(appearance.gender);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const realisticRef = useRef<LoadedRealisticAvatar | null>(null);
  const realisticLoadToken = useRef(0);

  appRef.current = appearance;
  focusRef.current = focusMode;
  nameRef.current = displayName;

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (lastGenderRef.current !== appearance.gender) {
      const token = ++realisticLoadToken.current;
      const previousRealistic = realisticRef.current;
      if (previousRealistic) {
        scene.remove(previousRealistic.root);
        previousRealistic.stop();
        realisticRef.current = null;
      }
      loadRealisticAvatar(appearance.gender === 'female' ? 'female' : 'male')
        .then((loaded) => {
          if (token !== realisticLoadToken.current || sceneRef.current !== scene) {
            loaded.stop();
            return;
          }
          const bounds = new THREE.Box3().setFromObject(loaded.root);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const scale = size.y > 0 ? 1.9 / size.y : 1;
          loaded.root.scale.setScalar(scale);
          loaded.root.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
          if (charRef.current) charRef.current.group.visible = false;
          scene.add(loaded.root);
          realisticRef.current = loaded;
        })
        .catch(() => {
          // Keep the procedural avatar visible if the external model cannot load.
        });
  
    if (lastGenderRef.current !== appearance.gender) {
      lastGenderRef.current = appearance.gender;
      if (charRef.current) {
        scene.remove(charRef.current.group);
        charRef.current.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
      const next = buildCompositeCharacter(appearance, 1.05);
      if (displayName) setCharacterNameLabel(next, displayName);
      scene.add(next.group);
      charRef.current = next;
    } else if (charRef.current) {
      syncCharacterAppearance(charRef.current, appearance);
      if (displayName !== undefined) setCharacterNameLabel(charRef.current, displayName);
    }
  }, [appearance, displayName]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.15,
      20
    );
    camera.position.set(0.45, 1.38, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.96, 0);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.minDistance = 0.72;
    controls.maxDistance = 5.0;
    controls.minPolarAngle = 0.7;
    controls.maxPolarAngle = Math.PI / 1.98;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.2);
    const key = new THREE.DirectionalLight('#FFF6E5', 1.65);
    key.position.set(2.5, 4.0, 3.0);
    const rim = new THREE.DirectionalLight('#99F6E4', 0.7);
    rim.position.set(-2.5, 2.2, -2.5);
    scene.add(hemi, key, rim);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: '#E2ECEB', roughness: 0.55, metalness: 0.08 })
    );
    pedestal.position.y = -0.04;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.69, 0.014, 8, 36),
      new THREE.MeshStandardMaterial({ color: '#0B6E69', roughness: 0.35, metalness: 0.45 })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.002;
    scene.add(pedestal, pedRing);

    const avatar = buildCompositeCharacter(appRef.current, 1.05);
    if (nameRef.current) setCharacterNameLabel(avatar, nameRef.current);
    charRef.current = avatar;
    scene.add(avatar.group);
    const initialLoadToken = ++realisticLoadToken.current;
    loadRealisticAvatar(appRef.current.gender === 'female' ? 'female' : 'male')
      .then((loaded) => {
        if (initialLoadToken !== realisticLoadToken.current || !alive) {
          loaded.stop();
          return;
        }
        const bounds = new THREE.Box3().setFromObject(loaded.root);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const scale = size.y > 0 ? 1.9 / size.y : 1;
        loaded.root.scale.setScalar(scale);
        loaded.root.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        avatar.group.visible = false;
        scene.add(loaded.root);
        realisticRef.current = loaded;
      })
      .catch(() => {
        // Procedural avatar remains available if remote loading is blocked.
      });

    let lastFocus = focusRef.current;
    let userDragging = false;
    const onStart = () => { userDragging = true; };
    const onEnd = () => { userDragging = false; };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    let frameId = 0;
    let alive = true;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    let transitionTimer = 0;

    function tick() {
      if (!alive) return;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      if (focusRef.current !== lastFocus) {
        lastFocus = focusRef.current;
        transitionTimer = 0.65;
      }

      const scaleY = charRef.current?.bodyScaleY ?? 1;
      if (transitionTimer > 0 && !userDragging) {
        transitionTimer -= delta;
        if (focusRef.current === 'face') {
          targetLook.set(0, 1.56 * scaleY, 0);
          targetPos.set(0.08, 1.58 * scaleY, 1.06);
        } else {
          targetLook.set(0, 0.96 * scaleY, 0);
          targetPos.set(0.45, 1.38 * scaleY, 3.6);
        }
        controls.target.lerp(targetLook, Math.min(1, delta * 8));
        camera.position.lerp(targetPos, Math.min(1, delta * 8));
      }

      if (realisticRef.current) realisticRef.current.update(delta);
      if (charRef.current) {
        animateCharacterIdle(charRef.current, elapsed, delta, appRef.current.handPose ?? 'none');
        if (focusRef.current === 'face') {
          charRef.current.group.rotation.y = THREE.MathUtils.damp(
            charRef.current.group.rotation.y,
            Math.sin(elapsed * 0.5) * 0.14,
            6,
            delta
          );
        } else {
          charRef.current.group.rotation.y = Math.sin(elapsed * 0.45) * 0.35;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      alive = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      charRef.current = null;
      realisticLoadToken.current += 1;
      realisticRef.current?.stop();
      realisticRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  if (failed) {
    return (
      <div className="flex h-64 items-center justify-center rounded-3xl bg-slate-100 text-xs text-slate-600">
        {translate(language, 'previewUnavailable')}
      </div>
    );
  }

  return (
    <div
      className={`relative h-72 w-full overflow-hidden rounded-3xl bg-cover bg-center ring-1 ring-[#0B6E69]/12 sm:h-80 ${className}`}
      style={{ backgroundImage: `url(${avatarStudioBg})` }}
    >
      <div ref={mountRef} className="h-full w-full touch-none" />
      <div className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-white/85 px-2.5 py-1 text-[10.5px] font-medium text-slate-700 shadow-sm">
        {translate(language, 'dragToRotate')}
      </div>
    </div>
  );
};
