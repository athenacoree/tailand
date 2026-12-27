import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FastForward,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActionCinematicId,
  ActionCinematicSpec,
  getActionCinematic,
} from '../three/actionCinematics';
import { loadRealisticAvatar } from '../three/realisticAvatarLoader';
import { createRealisticRigController } from '../three/realisticRigAnimator';
import type { CharacterAppearance } from '../types/game';

interface ActionCinematicOverlayProps {
  actionId: ActionCinematicId | null;
  playerAppearance: CharacterAppearance;
  partnerName?: string;
  initialPartnerGender?: 'female' | 'male';
  onComplete?: (actionId: ActionCinematicId, partnerGender: 'female' | 'male') => void;
  onClose: () => void;
}

function playCutsceneSound(kind: ActionCinematicSpec['soundKind'], enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const note = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', gainVal = 0.06) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    };

    if (kind === 'siren') {
      for (let i = 0; i < 4; i++) {
        note(i % 2 === 0 ? 640 : 470, i * 0.42, 0.36, 'sawtooth', 0.028);
      }
    } else if (kind === 'romance') {
      note(392, 0, 0.9, 'sine', 0.045);
      note(493.88, 0.25, 0.95, 'sine', 0.045);
      note(587.33, 0.5, 1.2, 'sine', 0.045);
      note(783.99, 0.9, 1.5, 'triangle', 0.032);
    } else if (kind === 'bell') {
      note(528, 0, 1.8, 'sine', 0.05);
      note(792, 0.12, 1.6, 'sine', 0.03);
      note(1056, 0.4, 1.5, 'sine', 0.022);
    } else if (kind === 'drama') {
      note(196, 0, 0.7, 'sawtooth', 0.035);
      note(185, 0.42, 1.1, 'sawtooth', 0.032);
      note(146.83, 0.85, 1.4, 'triangle', 0.045);
    } else if (kind === 'sad') {
      note(330, 0, 0.9, 'sine', 0.045);
      note(293.66, 0.5, 0.9, 'sine', 0.042);
      note(246.94, 1.0, 1.4, 'sine', 0.04);
    } else if (kind === 'confused') {
      note(360, 0, 0.25, 'triangle', 0.045);
      note(450, 0.2, 0.3, 'triangle', 0.045);
      note(310, 0.55, 0.4, 'triangle', 0.04);
    } else if (kind === 'bathroom') {
      note(520, 0.1, 0.18, 'sine', 0.03);
      note(660, 0.28, 0.18, 'sine', 0.03);
      note(880, 1.6, 0.4, 'sine', 0.04);
    } else if (kind === 'eat') {
      note(440, 0.1, 0.18, 'triangle', 0.035);
      note(554.37, 0.35, 0.22, 'triangle', 0.035);
    } else {
      note(261.63, 0, 0.9, 'triangle', 0.04);
      note(392.0, 0.2, 1.1, 'sine', 0.038);
      note(523.25, 0.45, 1.3, 'sine', 0.035);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 3500);
  } catch {
    // Web Audio not available — fail silently
  }
}

function addPropsForAction(
  stage: THREE.Group,
  actionId: ActionCinematicId
): { animatables: { mesh: THREE.Object3D; role: string }[] } {
  const animatables: { mesh: THREE.Object3D; role: string }[] = [];

  if (actionId === 'eat') {
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.62, 0.06, 28),
      new THREE.MeshStandardMaterial({ color: 0x7c4c2a, roughness: 0.45 })
    );
    table.position.set(0, 0.78, 0.55);
    stage.add(table);

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, 0.78, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.6 })
    );
    leg.position.set(0, 0.39, 0.55);
    stage.add(leg);

    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 22, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25, side: THREE.DoubleSide })
    );
    bowl.position.set(0, 0.89, 0.48);
    bowl.rotation.x = Math.PI;
    stage.add(bowl);

    const padThai = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 })
    );
    padThai.scale.set(1, 0.42, 1);
    padThai.position.set(0, 0.9, 0.48);
    stage.add(padThai);

    const chopsticks = new THREE.Group();
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xf1d5a8, roughness: 0.5 });
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.32, 8), stickMat);
    s1.rotation.z = 0.25;
    s1.position.x = -0.02;
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.32, 8), stickMat);
    s2.rotation.z = 0.16;
    s2.position.x = 0.02;
    chopsticks.add(s1, s2);
    chopsticks.position.set(0.16, 1.05, 0.44);
    stage.add(chopsticks);
    animatables.push({ mesh: chopsticks, role: 'chopsticks' });
  }

  if (actionId === 'bathroom') {
    // Sleek modern privacy stall + pedestal toilet + spinning toilet paper roll
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xdbecef, roughness: 0.35, metalness: 0.08 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 0.12), wallMat);
    backWall.position.set(0, 1.2, -0.82);
    stage.add(backWall);

    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 1.5), new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.32, transparent: true, opacity: 0.55 }));
    sideWall.position.set(-0.92, 1.0, 0.05);
    stage.add(sideWall);

    const privacyScreen = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.96, 0.06),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, transmission: 0.45, opacity: 0.88, transparent: true })
    );
    privacyScreen.position.set(0, 0.54, 0.44);
    stage.add(privacyScreen);

    // Pedestal bowl
    const ceramic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.05 });
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.24), ceramic);
    tank.position.set(0, 0.72, -0.52);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20), ceramic);
    seat.position.set(0, 0.24, -0.18);
    stage.add(tank, seat);

    // TP Holder & spinning paper roll with hanging tear strip
    const tpGroup = new THREE.Group();
    tpGroup.position.set(0.62, 0.86, 0.06);
    const holderBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 })
    );
    holderBar.rotation.z = Math.PI / 2;
    tpGroup.add(holderBar);

    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.88 })
    );
    roll.rotation.z = Math.PI / 2;
    tpGroup.add(roll);

    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide })
    );
    sheet.position.set(0, -0.18, 0.095);
    tpGroup.add(sheet);

    stage.add(tpGroup);
    animatables.push({ mesh: roll, role: 'tp_roll' });
    animatables.push({ mesh: sheet, role: 'tp_sheet' });
  }

  if (actionId === 'robbery') {
    const bag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({ color: 0x3b3022, roughness: 0.85 })
    );
    bag.position.set(0.45, 0.26, 0.24);
    stage.add(bag);
    animatables.push({ mesh: bag, role: 'loot_bag' });

    const goldBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xf5b841, metalness: 0.85, roughness: 0.2 })
    );
    goldBar.position.set(0.45, 0.52, 0.24);
    stage.add(goldBar);
    animatables.push({ mesh: goldBar, role: 'loot_bag' });
  }

  if (actionId === 'intimacy') {
    // Romantic silk canopy curtain + glowing candles (tasteful PG-13 The Sims vibe)
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xf5c8d6,
      roughness: 0.65,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.8), canopyMat);
    curtainL.position.set(-1.3, 1.4, 0.72);
    const curtainR = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.8), canopyMat);
    curtainR.position.set(1.3, 1.4, 0.72);
    stage.add(curtainL, curtainR);
    animatables.push({ mesh: curtainL, role: 'curtain_l' });
    animatables.push({ mesh: curtainR, role: 'curtain_r' });

    const candlePositions = [[-0.95, 0.0, 0.3], [0.95, 0.0, 0.25], [-0.5, 0.0, -0.55], [0.5, 0.0, -0.55]];
    for (const [cx, cy, cz] of candlePositions) {
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 0.22, 14),
        new THREE.MeshStandardMaterial({ color: 0xfff3df, roughness: 0.6 })
      );
      wax.position.set(cx, cy + 0.11, cz);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.032, 0.09, 10),
        new THREE.MeshBasicMaterial({ color: 0xffb347 })
      );
      flame.position.set(cx, cy + 0.27, cz);
      stage.add(wax, flame);
    }
  }

  if (actionId === 'marry') {
    // Golden Thai arch & ring halo
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.065, 16, 48, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xf5b841, metalness: 0.72, roughness: 0.22 })
    );
    arch.position.set(0, 0.9, -0.55);
    stage.add(arch);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.03, 16, 36),
      new THREE.MeshStandardMaterial({ color: 0xffdf7e, metalness: 0.95, roughness: 0.1, emissive: 0x8f6210, emissiveIntensity: 0.45 })
    );
    ring.position.set(0, 1.48, 0.15);
    stage.add(ring);
    animatables.push({ mesh: ring, role: 'wedding_ring' });
  }

  return { animatables };
}

export const ActionCinematicOverlay: React.FC<ActionCinematicOverlayProps> = ({
  actionId,
  playerAppearance,
  partnerName,
  initialPartnerGender = 'female',
  onComplete,
  onClose,
}) => {
  const spec = useMemo(() => (actionId ? getActionCinematic(actionId) : null), [actionId]);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [partnerGender, setPartnerGender] = useState<'female' | 'male'>(initialPartnerGender);
  const [replayNonce, setReplayNonce] = useState(0);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const completedOnceRef = useRef(false);

  useEffect(() => {
    setPartnerGender(initialPartnerGender);
  }, [initialPartnerGender, actionId]);

  useEffect(() => {
    if (!spec || !mountRef.current) return;
    setProgress(0);
    setFinished(false);
    completedOnceRef.current = false;
    playCutsceneSound(spec.soundKind, soundOn);

    const container = mountRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(spec.bgTop);
    scene.fog = new THREE.FogExp2(spec.fogColor, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 1.55, 4.1);

    // Stage lighting
    const hemi = new THREE.HemisphereLight(0xfff8f0, new THREE.Color(spec.groundColor).getHex(), 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(spec.keyColor, 2.2);
    keyLight.position.set(3.2, 4.8, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(spec.rimColor, 1.65);
    rimLight.position.set(-3.0, 2.8, -2.5);
    scene.add(rimLight);

    const sirenLight = new THREE.PointLight(0xef4444, spec.effect === 'siren' ? 6 : 0, 12);
    sirenLight.position.set(-1.8, 2.2, 1.6);
    scene.add(sirenLight);

    // Stage disc floor & gradient backdrop wall
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 48),
      new THREE.MeshStandardMaterial({ color: spec.groundColor, roughness: 0.55, metalness: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ringGlow = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.84, 64),
      new THREE.MeshBasicMaterial({ color: spec.accentColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ringGlow.rotation.x = -Math.PI / 2;
    ringGlow.position.y = 0.01;
    scene.add(ringGlow);

    const backdrop = new THREE.Mesh(
      new THREE.SphereGeometry(14, 24, 16),
      new THREE.MeshBasicMaterial({ color: spec.bgBottom, side: THREE.BackSide, fog: true })
    );
    scene.add(backdrop);

    const props = addPropsForAction(scene as unknown as THREE.Group, spec.id);

    // Load Player Avatar & optional Partner/Officer
    let disposed = false;
    const playerHolder = new THREE.Group();
    const partnerHolder = new THREE.Group();
    scene.add(playerHolder, partnerHolder);

    let playerCtrl: ReturnType<typeof createRealisticRigController> | null = null;
    let partnerCtrl: ReturnType<typeof createRealisticRigController> | null = null;
    let playerMixUpdate: ((dt: number) => void) | null = null;
    let partnerMixUpdate: ((dt: number) => void) | null = null;

    const pId = playerAppearance.gender === 'male' ? 'male' : 'female';
    loadRealisticAvatar(pId)
      .then((av) => {
        if (disposed) return;
        const box = new THREE.Box3().setFromObject(av.root);
        const h = Math.max(0.1, box.max.y - box.min.y);
        const s = 1.68 / h;
        av.root.scale.setScalar(s);
        const box2 = new THREE.Box3().setFromObject(av.root);
        av.root.position.y -= box2.min.y;
        playerHolder.add(av.root);
        playerCtrl = createRealisticRigController(
          av.root,
          playerAppearance.gender === 'male',
          playerAppearance.skinColor
        );
        playerCtrl.syncAppearance(playerAppearance);
        playerMixUpdate = av.update;
        av.play('idle');
      })
      .catch(() => undefined);

    if (spec.hasPartner) {
      const otherGender: 'male' | 'female' = spec.id === 'arrest' ? 'male' : partnerGender;
      const otherApp: CharacterAppearance = {
        ...playerAppearance,
        gender: otherGender,
        skinColor: spec.id === 'arrest' ? '#C99870' : '#E2B48D',
        hairColor: spec.id === 'arrest' ? '#171a24' : otherGender === 'female' ? '#2c1e1a' : '#252630',
        outfitId: spec.id === 'arrest' ? 'out_office' : 'out_casual',
        accessoryId: 'acc_none',
        facePixelPaint: undefined,
        bodyPixelPaint: undefined,
        bodyPixelBackPaint: undefined,
      };
      loadRealisticAvatar(otherGender)
        .then((av) => {
          if (disposed) return;
          const box = new THREE.Box3().setFromObject(av.root);
          const h = Math.max(0.1, box.max.y - box.min.y);
          const s = (otherGender === 'male' ? 1.74 : 1.66) / h;
          av.root.scale.setScalar(s);
          const box2 = new THREE.Box3().setFromObject(av.root);
          av.root.position.y -= box2.min.y;
          partnerHolder.add(av.root);
          partnerCtrl = createRealisticRigController(
            av.root,
            otherGender === 'male',
            otherApp.skinColor
          );
          partnerCtrl.syncAppearance(otherApp);
          partnerMixUpdate = av.update;
          av.play('idle');
        })
        .catch(() => undefined);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let prevTime = startTime;
    let raf = 0;

    const animate = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;
      const t = Math.min(1, elapsed / spec.durationSec);

      setProgress(t);
      if (t >= 1 && !completedOnceRef.current) {
        completedOnceRef.current = true;
        setFinished(true);
        onComplete?.(spec.id, partnerGender);
      }

      // Update GLB idle mixers
      playerMixUpdate?.(dt);
      partnerMixUpdate?.(dt);
      playerCtrl?.update({ mode: spec.id === 'robbery' && t > 0.65 ? 'run' : 'idle', elapsed, delta: dt, isFemale: playerAppearance.gender !== 'male' });
      partnerCtrl?.update({ mode: 'idle', elapsed: elapsed + 0.5, delta: dt, isFemale: partnerGender === 'female' && spec.id !== 'arrest' });

      // Siren strobe lighting
      if (spec.effect === 'siren') {
        const isRed = Math.floor(elapsed * 4.5) % 2 === 0;
        sirenLight.color.setHex(isRed ? 0xef4444 : 0x3b82f6);
        sirenLight.position.x = isRed ? -2.2 : 2.2;
      }

      // Reset poses each frame
      playerHolder.position.set(0, 0, 0);
      playerHolder.rotation.set(0, 0, 0);
      partnerHolder.position.set(0, 0, 0);
      partnerHolder.rotation.set(0, 0, 0);
      camera.rotation.order = 'YXZ';

      // Per-action avatar choreography + GTA camera motion
      if (spec.id === 'kiss') {
        const closeIn = Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5);
        const kissHold = t > 0.35 && t < 0.8 ? 1 : 0;
        const dist = 0.72 - closeIn * 0.42;
        playerHolder.position.set(-dist, 0, 0);
        playerHolder.rotation.y = Math.PI / 2;
        playerHolder.rotation.z = kissHold ? -0.09 * Math.sin(elapsed * 2) - 0.1 : -0.04;
        partnerHolder.position.set(dist, 0, 0);
        partnerHolder.rotation.y = -Math.PI / 2;
        partnerHolder.rotation.z = kissHold ? 0.1 : 0.04;
        playerCtrl?.setLookAngles(0.05, kissHold ? -0.06 : 0);
        partnerCtrl?.setLookAngles(-0.05, kissHold ? -0.06 : 0);

        const angle = -0.35 + t * 1.05;
        camera.position.set(Math.sin(angle) * 2.1, 1.42, Math.cos(angle) * 2.1);
        camera.lookAt(0, 1.38, 0);
      } else if (spec.id === 'marry') {
        playerHolder.position.set(-0.46, 0, 0);
        playerHolder.rotation.y = Math.PI * 0.4;
        partnerHolder.position.set(0.46, 0, 0);
        partnerHolder.rotation.y = -Math.PI * 0.4;
        const bow = Math.sin(Math.min(1, Math.max(0, (t - 0.25) * 2.2)) * Math.PI) * 0.28;
        playerHolder.rotation.x = bow;
        partnerHolder.rotation.x = bow;
        if (t > 0.7) {
          const hop = Math.abs(Math.sin((t - 0.7) * 18)) * 0.09;
          playerHolder.position.y = hop;
          partnerHolder.position.y = hop;
        }
        const angle = -0.75 + t * 1.5;
        camera.position.set(Math.sin(angle) * (3.6 - t * 0.8), 1.65 - t * 0.15, Math.cos(angle) * (3.6 - t * 0.8));
        camera.lookAt(0, 1.25, 0);
      } else if (spec.id === 'intimacy') {
        const pull = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5);
        playerHolder.position.set(-0.22 - (1 - pull) * 0.4, 0, 0);
        playerHolder.rotation.y = Math.PI / 2;
        playerHolder.rotation.z = -0.08 * pull;
        partnerHolder.position.set(0.22 + (1 - pull) * 0.4, 0, 0);
        partnerHolder.rotation.y = -Math.PI / 2;
        partnerHolder.rotation.z = 0.08 * pull;

        const angle = -0.2 + t * 0.45;
        camera.position.set(Math.sin(angle) * (2.6 + t * 0.9), 1.44, Math.cos(angle) * (2.6 + t * 0.9));
        camera.lookAt(0, 1.32, 0);

        for (const a of props.animatables) {
          if (a.role === 'curtain_l') a.mesh.position.x = -1.7 + Math.min(1, Math.max(0, (t - 0.35) * 1.8)) * 1.2;
          if (a.role === 'curtain_r') a.mesh.position.x = 1.7 - Math.min(1, Math.max(0, (t - 0.35) * 1.8)) * 1.2;
        }
      } else if (spec.id === 'betray') {
        const recoil = Math.min(1, Math.max(0, (t - 0.25) * 2.1));
        playerHolder.position.set(-0.42 - recoil * 0.6, 0, recoil * 0.25);
        playerHolder.rotation.y = Math.PI * 0.4 - recoil * 1.4;
        partnerHolder.position.set(0.42 + recoil * 0.4, 0, -recoil * 0.2);
        partnerHolder.rotation.y = -Math.PI * 0.5 + recoil * 0.6;
        camera.position.set(Math.sin(t * 2.6) * 0.3 + recoil * 0.8, 1.55, 2.7 + recoil * 0.9);
        camera.lookAt(0, 1.3, 0);
        camera.rotation.z = Math.sin(t * Math.PI) * 0.08;
      } else if (spec.id === 'apologize') {
        // Traditional Thai Wai bow
        const bow = Math.sin(Math.min(1, t * 1.2) * Math.PI) * 0.42;
        playerHolder.rotation.x = bow;
        playerCtrl?.setSelfieState(true, 'heart', false);
        playerCtrl?.setLookAngles(0, -bow * 0.4);
        const angle = -0.35 + t * 0.7;
        camera.position.set(Math.sin(angle) * 2.5, 1.42 - bow * 0.2, Math.cos(angle) * 2.5);
        camera.lookAt(0, 1.18, 0);
      } else if (spec.id === 'cry_fear') {
        playerHolder.position.set(Math.sin(elapsed * 22) * 0.018, -0.14 * Math.min(1, t * 1.8), 0);
        playerHolder.rotation.x = 0.28;
        playerHolder.rotation.z = Math.sin(elapsed * 16) * 0.025;
        playerCtrl?.setLookAngles(Math.sin(elapsed * 2) * 0.14, -0.22);
        camera.position.set(Math.sin(t * 1.6) * 0.65, 1.85, 2.35 - t * 0.35);
        camera.lookAt(0, 1.05, 0);
      } else if (spec.id === 'confused') {
        playerCtrl?.setLookAngles(Math.sin(elapsed * 2.7) * 0.48, 0.08);
        playerHolder.rotation.y = Math.sin(elapsed * 1.6) * 0.24;
        camera.position.set(Math.sin(t * 1.4) * 0.85, 1.56, 2.3);
        camera.lookAt(0, 1.38, 0);
        camera.rotation.z = 0.12 * Math.sin(elapsed * 1.4);
      } else if (spec.id === 'eat') {
        const chew = Math.sin(elapsed * 4.5);
        playerHolder.position.set(0, -0.04, 0);
        playerHolder.rotation.x = 0.08 + Math.max(0, chew) * 0.09;
        for (const a of props.animatables) {
          if (a.role === 'chopsticks') {
            a.mesh.position.y = 1.0 + Math.abs(Math.sin(elapsed * 2.8)) * 0.35;
            a.mesh.position.z = 0.48 - Math.abs(Math.sin(elapsed * 2.8)) * 0.24;
          }
        }
        camera.position.set(0.75 - t * 1.3, 1.42, 2.05);
        camera.lookAt(0, 1.18, 0.22);
      } else if (spec.id === 'bathroom') {
        // Modest seated posture behind frosted partition + spinning toilet paper roll
        playerHolder.position.set(0, -0.32, -0.14);
        playerHolder.rotation.y = 0;
        const reach = t > 0.28 && t < 0.7 ? Math.sin((t - 0.28) * Math.PI / 0.42) : 0;
        playerHolder.rotation.z = -reach * 0.14;
        for (const a of props.animatables) {
          if (a.role === 'tp_roll') a.mesh.rotation.x = t > 0.28 && t < 0.7 ? elapsed * 9 : 0;
          if (a.role === 'tp_sheet') {
            const stretch = t > 0.28 && t < 0.7 ? 1 + Math.sin((t - 0.28) * Math.PI / 0.42) * 1.2 : 0.45;
            a.mesh.scale.y = stretch;
          }
        }
        const angle = -0.35 + t * 0.85;
        camera.position.set(Math.sin(angle) * 2.65, 1.48, Math.cos(angle) * 2.65);
        camera.lookAt(0.12, 0.96, 0);
      } else if (spec.id === 'robbery') {
        if (t < 0.65) {
          playerHolder.position.set(Math.sin(t * 9) * 0.14, -0.1, 0);
          playerHolder.rotation.x = 0.24;
          playerHolder.rotation.y = 0.45 + Math.sin(t * 8) * 0.3;
        } else {
          const runT = (t - 0.65) / 0.35;
          playerHolder.position.set(-runT * 1.6, Math.abs(Math.sin(elapsed * 14)) * 0.08, runT * 1.2);
          playerHolder.rotation.y = -0.7;
        }
        for (const a of props.animatables) {
          if (a.role === 'loot_bag' && t > 0.45) a.mesh.visible = false;
        }
        const angle = t * Math.PI * 1.35;
        camera.position.set(Math.sin(angle) * 3.1, 1.35 + Math.sin(t * 3) * 0.25, Math.cos(angle) * 3.1);
        camera.lookAt(playerHolder.position.x, 1.0, playerHolder.position.z);
      } else if (spec.id === 'arrest') {
        playerHolder.position.set(-0.45, -Math.min(0.28, Math.max(0, (t - 0.45) * 0.65)), 0);
        playerHolder.rotation.y = Math.PI * 0.3;
        playerCtrl?.setSelfieState(true, 'wave', false);
        partnerHolder.position.set(0.65 - t * 0.22, 0, 0.15);
        partnerHolder.rotation.y = -Math.PI * 0.45;
        camera.position.set(-0.9 + t * 2.1, 1.15 + t * 0.45, 3.0 - t * 0.5);
        camera.lookAt(0, 1.0, 0);
      } else {
        // GTA Reveal orbit
        const angle = 2.4 - t * 2.5;
        camera.position.set(Math.sin(angle) * (4.1 - t * 1.4), 2.1 - t * 0.65, Math.cos(angle) * (4.1 - t * 1.4));
        camera.lookAt(0, 1.18, 0);
      }

      // Spin wedding ring if present
      for (const a of props.animatables) {
        if (a.role === 'wedding_ring') {
          a.mesh.rotation.y = elapsed * 2.1;
          a.mesh.position.y = 1.52 + Math.sin(elapsed * 2.4) * 0.08;
        }
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      pmrem.dispose();
      renderer.dispose();
    };
  }, [spec, playerAppearance, partnerGender, replayNonce, soundOn, onComplete]);

  if (!spec) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex flex-col justify-between overflow-hidden bg-slate-950 select-none"
      role="dialog"
      aria-label={`Escena cinematográfica: ${spec.title}`}
    >
      {/* Live 3D WebGL Stage */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Siren strobe / Mood tint overlays */}
      {spec.effect === 'siren' && (
        <div aria-hidden="true" className="anim-siren pointer-events-none absolute inset-0" />
      )}
      {spec.effect === 'rain' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="anim-rain absolute top-0 h-16 w-[1.5px] rounded-full bg-sky-200/45"
              style={{
                left: `${(i * 6.1) % 100}%`,
                animationDelay: `${(i * 0.13) % 1.4}s`,
                animationDuration: `${0.9 + (i % 4) * 0.16}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating stylized particles (hearts, lotus, tears, ???, steam, bubbles) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => {
          const sym = spec.particles[i % spec.particles.length];
          return (
            <span
              key={i}
              className="anim-cinema-float absolute text-xl sm:text-2xl"
              style={{
                left: `${12 + ((i * 7.8) % 76)}%`,
                bottom: `${16 + ((i * 11) % 34)}%`,
                animationDelay: `${(i * 0.35) % 2.8}s`,
                ['--drift-x' as string]: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6)}px`,
              }}
            >
              {sym}
            </span>
          );
        })}
      </div>

      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-10 flex h-16 shrink-0 items-center justify-between bg-gradient-to-b from-black/85 via-black/65 to-transparent px-4 sm:h-20 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-lg ring-1 ring-white/25">
            {spec.emoji}
          </span>
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              {spec.thaiLabel}
            </div>
            <h2 className="text-base font-extrabold text-white sm:text-lg">{spec.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Inclusive Partner Gender Switcher */}
          {spec.allowPartnerGender && (
            <div className="hidden items-center gap-1 rounded-full bg-white/12 p-1 ring-1 ring-white/20 sm:flex">
              {(['female', 'male'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setPartnerGender(g)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    partnerGender === g ? 'bg-white text-slate-900' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {g === 'female' ? 'Mujer' : 'Hombre'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Silenciar escena' : 'Activar audio'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-white ring-1 ring-white/25 hover:bg-white/22"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escena"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/28"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Cinema Letterbox Bar + Captions & Progress */}
      <div className="relative z-10 flex flex-col gap-3 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-5 pt-6 pb-5 sm:px-8 sm:pb-7">
        {/* Progress bar */}
        <div className="mx-auto h-1 w-full max-w-2xl overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{ width: `${Math.round(progress * 100)}%`, background: spec.accentColor }}
          />
        </div>

        <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <div className="text-center sm:text-left">
            <p className="text-sm font-semibold text-white">
              {partnerName && spec.hasPartner && spec.id !== 'arrest'
                ? `${spec.subtitle} (${partnerName})`
                : spec.subtitle}
            </p>
            <span className="mt-1 inline-block rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-white/20">
              {spec.statBadge}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {spec.allowPartnerGender && (
              <div className="flex items-center gap-1 rounded-full bg-white/12 p-1 ring-1 ring-white/20 sm:hidden">
                {(['female', 'male'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setPartnerGender(g)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      partnerGender === g ? 'bg-white text-slate-900' : 'text-white/80'
                    }`}
                  >
                    {g === 'female' ? 'M' : 'H'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setReplayNonce((n) => n + 1)}
              className="tap-spring flex h-9 items-center gap-1.5 rounded-full bg-white/14 px-3.5 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-white/24"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Repetir
            </button>

            <button
              type="button"
              onClick={onClose}
              className="tap-spring flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-slate-900 shadow-lg hover:bg-slate-100"
            >
              {finished ? (
                'Continuar'
              ) : (
                <>
                  <FastForward className="h-3.5 w-3.5" /> Saltar
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
