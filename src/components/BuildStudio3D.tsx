import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Copy,
  Home,
  Palette,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  BUILD_CATALOG,
  BUILD_MATERIALS,
  BuildCategory,
  BuildTemplateId,
  getBuildTemplatePieces,
  PlacedBuildPiece,
  PURCHASABLE_LOTS,
} from '../three/buildStudioCatalog';

interface BuildStudio3DProps {
  lotId: string;
  baht: number;
  ownedLotIds: string[];
  onBuyLot: (lotId: string, price: number) => boolean;
  onSelectLot: (lotId: string) => void;
  onExit: () => void;
}

const STORAGE_PREFIX = 'sawasdee.buildstudio.lot.';
const gltfLoader = new GLTFLoader();
const furnTemplateCache = new Map<string, Promise<THREE.Group | null>>();

function loadFurnitureGlb(glbPath: string, targetH: number): Promise<THREE.Group | null> {
  const key = `${glbPath}|${targetH}`;
  const cached = furnTemplateCache.get(key);
  if (cached) return cached;
  const req = gltfLoader
    .loadAsync(`${import.meta.env.BASE_URL}${glbPath}`)
    .then((gltf) => {
      const root = gltf.scene;
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = false;
          o.receiveShadow = false;
        }
      });
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const s = size.y > 0.001 ? targetH / size.y : 1;
      root.scale.setScalar(s);
      root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      const wrap = new THREE.Group();
      wrap.add(root);
      return wrap;
    })
    .catch(() => {
      furnTemplateCache.delete(key);
      return null;
    });
  furnTemplateCache.set(key, req);
  return req;
}

function makeBuildMat(matId: string, highlight = false): THREE.MeshStandardMaterial {
  const sw = BUILD_MATERIALS.find((m) => m.id === matId) ?? BUILD_MATERIALS[0];
  return new THREE.MeshStandardMaterial({
    color: sw.hex,
    roughness: sw.roughness,
    metalness: sw.metalness,
    transparent: (sw.opacity ?? 1) < 1,
    opacity: sw.opacity ?? 1,
    emissive: highlight ? '#0B6E69' : '#000000',
    emissiveIntensity: highlight ? 0.28 : 0,
  });
}

function createProceduralPiece(itemId: string, matId: string, heightScale: number, selected: boolean): THREE.Group {
  const spec = BUILD_CATALOG.find((c) => c.id === itemId)!;
  const mat = makeBuildMat(matId, selected);
  const g = new THREE.Group();
  const h = spec.h * heightScale;

  if (spec.kind === 'floor' || spec.kind === 'roof_flat') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(spec.w, h, spec.d), mat);
    m.position.y = h / 2;
    g.add(m);
  } else if (spec.kind === 'wall') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(spec.w, h, spec.d), mat);
    m.position.y = h / 2;
    g.add(m);
  } else if (spec.kind === 'pillar') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(spec.w / 2, spec.w / 2, h, 14), mat);
    m.position.y = h / 2;
    g.add(m);
  } else if (spec.kind === 'roof_pitched') {
    const m = new THREE.Mesh(new THREE.ConeGeometry(spec.w * 0.72, h, 4), mat);
    m.rotation.y = Math.PI / 4;
    m.position.y = h / 2;
    g.add(m);
  } else if (spec.kind === 'roof_thai') {
    const lower = new THREE.Mesh(new THREE.ConeGeometry(spec.w * 0.76, h * 0.65, 4), mat);
    lower.rotation.y = Math.PI / 4;
    lower.position.y = h * 0.32;
    const upper = new THREE.Mesh(new THREE.ConeGeometry(spec.w * 0.52, h * 0.62, 4), mat);
    upper.rotation.y = Math.PI / 4;
    upper.position.y = h * 0.68;
    const gold = makeBuildMat('gold_leaf', selected);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 6), gold);
    spire.position.y = h * 1.15;
    g.add(lower, upper, spire);
  } else if (spec.kind === 'door') {
    const frameMat = makeBuildMat('charcoal_steel', selected);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.16, h + 0.08, spec.d + 0.04), frameMat);
    frame.position.y = (h + 0.08) / 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.04, h - 0.02, spec.d * 0.7), mat);
    leaf.position.y = h / 2;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), makeBuildMat('gold_leaf'));
    knob.position.set(spec.w * 0.32, h * 0.48, spec.d * 0.55);
    g.add(frame, leaf, knob);
  } else if (spec.kind === 'window') {
    const frameMat = makeBuildMat('charcoal_steel', selected);
    const top = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.1, spec.d + 0.04), frameMat);
    top.position.y = h - 0.05;
    const bot = top.clone();
    bot.position.y = 0.05;
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, spec.d + 0.04), frameMat);
    left.position.set(-spec.w / 2 + 0.05, h / 2, 0);
    const right = left.clone();
    right.position.x = spec.w / 2 - 0.05;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.16, h - 0.16, 0.05), mat);
    glass.position.y = h / 2;
    g.add(top, bot, left, right, glass);
  } else if (spec.kind === 'stairs') {
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(spec.w, h / steps, spec.d / steps), mat);
      step.position.set(0, ((i + 0.5) * h) / steps, -spec.d / 2 + ((i + 0.5) * spec.d) / steps);
      g.add(step);
    }
  }
  return g;
}

function loadLotPieces(lotId: string, defaultTemplate: BuildTemplateId): PlacedBuildPiece[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${lotId}`);
    if (raw) {
      const arr = JSON.parse(raw) as PlacedBuildPiece[];
      if (Array.isArray(arr)) return arr;
    }
  } catch {}
  return getBuildTemplatePieces(defaultTemplate);
}

export const BuildStudio3D: React.FC<BuildStudio3DProps> = ({
  lotId,
  baht,
  ownedLotIds,
  onBuyLot,
  onSelectLot,
  onExit,
}) => {
  const lotMeta = PURCHASABLE_LOTS.find((l) => l.id === lotId) ?? PURCHASABLE_LOTS[3];
  const isOwned = lotMeta.price === 0 || ownedLotIds.includes(lotMeta.id);

  const [pieces, setPieces] = useState<PlacedBuildPiece[]>(() => loadLotPieces(lotMeta.id, lotMeta.defaultTemplate));
  const [history, setHistory] = useState<PlacedBuildPiece[][]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<BuildCategory>('structure');
  const [placeItemId, setPlaceItemId] = useState<string | null>(null);
  const [activeMatId, setActiveMatId] = useState<string>('plaster_white');
  const [lotsOpen, setLotsOpen] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const piecesGroupRef = useRef<THREE.Group | null>(null);
  const placeItemRef = useRef<string | null>(placeItemId);
  const activeMatRef = useRef<string>(activeMatId);
  const piecesRef = useRef<PlacedBuildPiece[]>(pieces);

  placeItemRef.current = placeItemId;
  activeMatRef.current = activeMatId;
  piecesRef.current = pieces;

  // Reload pieces whenever active lot switches
  useEffect(() => {
    setPieces(loadLotPieces(lotMeta.id, lotMeta.defaultTemplate));
    setSelectedUid(null);
    setHistory([]);
  }, [lotMeta.id, lotMeta.defaultTemplate]);

  // Persist current lot automatically
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${lotMeta.id}`, JSON.stringify(pieces));
    } catch {}
  }, [lotMeta.id, pieces]);

  const mutatePieces = (updater: (prev: PlacedBuildPiece[]) => PlacedBuildPiece[]) => {
    setPieces((prev) => {
      setHistory((h) => [...h.slice(-15), prev]);
      return updater(prev);
    });
  };

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setPieces(last);
      return h.slice(0, -1);
    });
  };

  const applyTemplate = (tpl: BuildTemplateId) => {
    mutatePieces(() => getBuildTemplatePieces(tpl));
    setSelectedUid(null);
    setPlaceItemId(null);
  };

  const selectedPiece = pieces.find((p) => p.uid === selectedUid) ?? null;

  // Sync 3D meshes in scene whenever pieces / selection change
  useEffect(() => {
    const group = piecesGroupRef.current;
    if (!group) return;
    let alive = true;
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    for (const p of pieces) {
      const spec = BUILD_CATALOG.find((c) => c.id === p.itemId);
      if (!spec) continue;
      const selected = p.uid === selectedUid;
      if (spec.kind === 'glb' && spec.glbPath) {
        const holder = new THREE.Group();
        holder.position.set(p.x, p.y, p.z);
        holder.rotation.y = p.rotY;
        holder.scale.set(p.scale, p.scale * p.heightScale, p.scale);
        holder.userData.pieceUid = p.uid;
        if (selected) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(Math.max(spec.w, spec.d) * 0.45, Math.max(spec.w, spec.d) * 0.56, 24),
            new THREE.MeshBasicMaterial({ color: '#0B6E69', side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.05;
          holder.add(ring);
        }
        group.add(holder);
        void loadFurnitureGlb(spec.glbPath, spec.targetH ?? spec.h).then((tpl) => {
          if (!alive || !tpl) return;
          const clone = tpl.clone(true);
          clone.traverse((o) => {
            o.userData.pieceUid = p.uid;
          });
          holder.add(clone);
        });
      } else {
        const obj = createProceduralPiece(p.itemId, p.matId, p.heightScale, selected);
        obj.position.set(p.x, p.y, p.z);
        obj.rotation.y = p.rotY;
        obj.scale.set(p.scale, 1, p.scale);
        obj.traverse((o) => {
          o.userData.pieceUid = p.uid;
        });
        group.add(obj);
      }
    }
    return () => {
      alive = false;
    };
  }, [pieces, selectedUid]);

  // Mount Three.js builder viewport
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#DCEEF2');
    scene.fog = new THREE.Fog('#DCEEF2', 36, 90);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      140
    );
    camera.position.set(11.5, 11.5, 13.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.2, 0);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minDistance = 4;
    controls.maxDistance = 32;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.25);
    const sun = new THREE.DirectionalLight('#FFF6E5', 1.9);
    sun.position.set(12, 20, 10);
    scene.add(hemi, sun);

    // Lush modern lawn surround + crisp buildable plot grid
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ color: '#8FB07C', roughness: 0.94 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.04;
    scene.add(grass);

    const plotFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshStandardMaterial({ color: '#E8E4DA', roughness: 0.88 })
    );
    plotFloor.rotation.x = -Math.PI / 2;
    scene.add(plotFloor);

    const grid = new THREE.GridHelper(16, 16, '#0B6E69', '#94A3B8');
    grid.position.y = 0.01;
    scene.add(grid);

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);
    piecesGroupRef.current = piecesGroup;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const toPlace = placeItemRef.current;
      if (toPlace) {
        const hits = raycaster.intersectObject(plotFloor, false);
        if (hits.length > 0) {
          const pt = hits[0].point;
          const snapX = Math.round(pt.x);
          const snapZ = Math.round(pt.z);
          const spec = BUILD_CATALOG.find((c) => c.id === toPlace);
          if (spec) {
            const newPiece: PlacedBuildPiece = {
              uid: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              itemId: toPlace,
              x: THREE.MathUtils.clamp(snapX, -7, 7),
              y: 0,
              z: THREE.MathUtils.clamp(snapZ, -7, 7),
              rotY: 0,
              scale: 1,
              heightScale: 1,
              matId: activeMatRef.current || spec.defaultMatId,
            };
            mutatePieces((prev) => [...prev, newPiece]);
            setSelectedUid(newPiece.uid);
          }
        }
        return;
      }

      const hits = raycaster.intersectObjects(piecesGroup.children, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.pieceUid) obj = obj.parent;
        const uid = obj?.userData.pieceUid as string | undefined;
        setSelectedUid(uid ?? null);
      } else {
        setSelectedUid(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let alive = true;
    let frameId = 0;
    const animate = () => {
      if (!alive) return;
      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      piecesGroupRef.current = null;
    };
  }, []);

  const updateSelected = (patch: Partial<PlacedBuildPiece>) => {
    if (!selectedUid) return;
    mutatePieces((prev) => prev.map((p) => (p.uid === selectedUid ? { ...p, ...patch } : p)));
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Top compact bar */}
      <div className="fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-white/80 bg-white/92 px-3 py-1.5 shadow">
          <Building2 className="h-4 w-4 text-[#0B6E69]" />
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-slate-900">{lotMeta.name}</div>
            <div className="text-[9.5px] text-slate-500">{lotMeta.sizeLabel} · ฿{baht.toLocaleString()}</div>
          </div>
          <button
            type="button"
            onClick={() => setLotsOpen((v) => !v)}
            className="ml-1 rounded-full bg-[#0B6E69] px-2.5 py-0.5 text-[10px] font-bold text-white"
          >
            Lotes
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/92 text-slate-700 shadow disabled:opacity-40"
            aria-label="Deshacer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-slate-900 px-3.5 text-xs font-bold text-white shadow"
          >
            <Home className="h-3.5 w-3.5" /> Salir
          </button>
        </div>
      </div>

      {/* Lots selector sheet */}
      {lotsOpen && (
        <div className="fixed top-16 left-3 z-40 w-80 max-w-[92vw] space-y-2 rounded-3xl border border-white/80 bg-white/96 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Terrenos y Residencias</span>
            <button type="button" onClick={() => setLotsOpen(false)} className="rounded-full bg-slate-100 p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {PURCHASABLE_LOTS.map((l) => {
            const own = l.price === 0 || ownedLotIds.includes(l.id);
            const active = l.id === lotMeta.id;
            return (
              <div
                key={l.id}
                className={`rounded-2xl border p-2.5 ${active ? 'border-[#0B6E69] bg-emerald-50/70' : 'border-slate-200 bg-slate-50'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-slate-900">{l.name}</div>
                    <div className="text-[9.5px] text-slate-500">{l.district} · {l.sizeLabel}</div>
                  </div>
                  {own ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLot(l.id);
                        setLotsOpen(false);
                      }}
                      className="rounded-full bg-[#0B6E69] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      {active ? 'Aquí' : 'Ir'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (onBuyLot(l.id, l.price)) {
                          onSelectLot(l.id);
                          setLotsOpen(false);
                        }
                      }}
                      className="rounded-full bg-[#C88A1E] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Comprar ฿{l.price.toLocaleString()}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <div className="border-t border-slate-200 pt-2">
            <div className="mb-1 text-[10px] font-bold text-slate-500">Cargar Plantilla en este lote</div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['modern_house', 'Casa Moderna'],
                  ['temple', 'Templo'],
                  ['cafe', 'Cafetería'],
                  ['empty', 'Vaciar Lote'],
                ] as [BuildTemplateId, string][]
              ).map(([tpl, lbl]) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => {
                    applyTemplate(tpl);
                    setLotsOpen(false);
                  }}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-800 hover:bg-emerald-100"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Selected piece quick toolbar */}
      {selectedPiece && (
        <div className="fixed bottom-[168px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/80 bg-white/95 px-2.5 py-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => updateSelected({ rotY: selectedPiece.rotY - Math.PI / 4 })}
            className="rounded-full bg-slate-100 p-1.5 text-slate-700"
            title="Rotar izquierda"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ rotY: selectedPiece.rotY + Math.PI / 4 })}
            className="rounded-full bg-slate-100 p-1.5 text-slate-700"
            title="Rotar derecha"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ y: Math.max(0, Number((selectedPiece.y + 0.5).toFixed(2))) })}
            className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
          >
            ↑Y
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ y: Math.max(0, Number((selectedPiece.y - 0.5).toFixed(2))) })}
            className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
          >
            ↓Y
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ heightScale: THREE.MathUtils.clamp(selectedPiece.heightScale + 0.2, 0.5, 2.2) })}
            className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
          >
            +Alto
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ scale: THREE.MathUtils.clamp(selectedPiece.scale + 0.15, 0.5, 2.2) })}
            className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700"
          >
            +Esc
          </button>
          <button
            type="button"
            onClick={() => {
              const copy: PlacedBuildPiece = {
                ...selectedPiece,
                uid: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                x: THREE.MathUtils.clamp(selectedPiece.x + 1, -7, 7),
              };
              mutatePieces((prev) => [...prev, copy]);
              setSelectedUid(copy.uid);
            }}
            className="rounded-full bg-slate-100 p-1.5 text-slate-700"
            title="Duplicar"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              mutatePieces((prev) => prev.filter((p) => p.uid !== selectedPiece.uid));
              setSelectedUid(null);
            }}
            className="rounded-full bg-rose-100 p-1.5 text-rose-700"
            title="Eliminar"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom collapsible builder dock */}
      <div className="fixed inset-x-2 bottom-3 z-30 mx-auto max-w-4xl space-y-1.5 rounded-[26px] border border-white/80 bg-white/94 p-2.5 shadow-2xl">
        {!isOwned ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <span className="text-xs font-semibold text-slate-800">
              Este terreno cuesta ฿{lotMeta.price.toLocaleString()}.
            </span>
            <button
              type="button"
              onClick={() => onBuyLot(lotMeta.id, lotMeta.price)}
              className="rounded-full bg-[#C88A1E] px-4 py-1.5 text-xs font-bold text-white"
            >
              Comprar Lote
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1">
                {(
                  [
                    ['structure', 'Muros/Techos'],
                    ['openings', 'Puertas/Vidrio'],
                    ['furniture', 'Muebles 3D'],
                    ['outdoor', 'Exterior'],
                  ] as [BuildCategory, string][]
                ).map(([c, lbl]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveCat(c)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      activeCat === c ? 'bg-[#0B6E69] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 overflow-x-auto">
                <Palette className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                {BUILD_MATERIALS.slice(0, 12).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={m.label}
                    onClick={() => {
                      setActiveMatId(m.id);
                      if (selectedPiece) updateSelected({ matId: m.id });
                    }}
                    className={`h-5 w-5 shrink-0 rounded-full border ${
                      activeMatId === m.id ? 'scale-110 ring-2 ring-[#0B6E69]' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: m.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setPlaceItemId(null)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-[10.5px] font-bold ${
                  placeItemId === null ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                ✋ Seleccionar
              </button>
              {BUILD_CATALOG.filter((item) => item.category === activeCat).map((item) => {
                const active = placeItemId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlaceItemId(active ? null : item.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold ${
                      active
                        ? 'border-[#0B6E69] bg-emerald-50 text-[#0B6E69]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-white'
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
