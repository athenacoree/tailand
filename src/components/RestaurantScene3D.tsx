import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  BellRing,
  Check,
  ChefHat,
  Coffee,
  DoorOpen,
  Receipt,
  Utensils,
  X,
} from 'lucide-react';
import { CharacterAppearance } from '../types/game';
import {
  animateCharacterIdle,
  animateCharacterWalk,
  attachPlayerMarker,
  buildCompositeCharacter,
  dampAngle,
  disposeCharacter,
  replaceCharacterAvatarModel,
  setCharacterSeated,
  syncCharacterAppearance,
} from '../three/characterBuilder';
import { AVATAR_READY_EVENT } from '../three/realisticAvatarLoader';

export interface CafeMenuItem {
  id: string;
  name: string;
  thaiName: string;
  category: 'plato' | 'postre' | 'bebida';
  price: number;
  hungerRelief: number;
  energyGain: number;
  sanukGain: number;
  color: string;
  description: string;
}

const CAFE_MENU: CafeMenuItem[] = [
  {
    id: 'pad_thai',
    name: 'Pad Thai de Langostinos',
    thaiName: 'ผัดไทยกุ้งสด',
    category: 'plato',
    price: 160,
    hungerRelief: 42,
    energyGain: 18,
    sanukGain: 14,
    color: '#D98A3C',
    description: 'Fideos salteados al wok con tamarindo, cacahuate y lima.',
  },
  {
    id: 'tom_yum',
    name: 'Tom Yum Goong',
    thaiName: 'ต้มยำกุ้ง',
    category: 'plato',
    price: 210,
    hungerRelief: 38,
    energyGain: 20,
    sanukGain: 16,
    color: '#D44D32',
    description: 'Sopa picante aromática con limoncillo, galanga y camarones.',
  },
  {
    id: 'green_curry',
    name: 'Curry Verde con Jazmín',
    thaiName: 'แกงเขียวหวาน',
    category: 'plato',
    price: 185,
    hungerRelief: 48,
    energyGain: 22,
    sanukGain: 12,
    color: '#4F9E64',
    description: 'Pollo tierno en leche de coco con albahaca tailandesa.',
  },
  {
    id: 'khao_pad',
    name: 'Arroz Frito Tailandés',
    thaiName: 'ข้าวผัด',
    category: 'plato',
    price: 130,
    hungerRelief: 36,
    energyGain: 16,
    sanukGain: 10,
    color: '#E5B45D',
    description: 'Arroz jazmín salteado con huevo, cilantro y lima fresca.',
  },
  {
    id: 'mango_rice',
    name: 'Mango Sticky Rice',
    thaiName: 'ข้าวเหนียวมะม่วง',
    category: 'postre',
    price: 140,
    hungerRelief: 24,
    energyGain: 15,
    sanukGain: 22,
    color: '#F5C13B',
    description: 'Mango maduro con arroz glutinoso y crema de coco tibia.',
  },
  {
    id: 'cha_yen',
    name: 'Cha Yen Helado',
    thaiName: 'ชาเย็น',
    category: 'bebida',
    price: 75,
    hungerRelief: 10,
    energyGain: 20,
    sanukGain: 16,
    color: '#E07A2E',
    description: 'Té tailandés clásico con leche condensada sobre hielo.',
  },
  {
    id: 'matcha_latte',
    name: 'Matcha Latte Cremoso',
    thaiName: 'มัทฉะลาเต้',
    category: 'bebida',
    price: 95,
    hungerRelief: 8,
    energyGain: 24,
    sanukGain: 14,
    color: '#5B9A5D',
    description: 'Matcha ceremonial japonés batido con leche sedosa.',
  },
];

interface TableSpot {
  id: string;
  label: string;
  x: number;
  z: number;
  seatX: number;
  seatZ: number;
  seatRotY: number;
}

const DINING_TABLES: TableSpot[] = [
  { id: 't1', label: 'Mesa Ventana', x: 1.0, z: 1.05, seatX: 1.0, seatZ: 1.82, seatRotY: Math.PI },
  { id: 't2', label: 'Mesa Centro', x: 2.55, z: 0.75, seatX: 2.55, seatZ: 1.52, seatRotY: Math.PI },
  { id: 't3', label: 'Mesa Barra', x: 0.9, z: -1.15, seatX: 0.9, seatZ: -0.38, seatRotY: Math.PI },
];

const WORK_TASKS = [
  { id: 'orders', label: 'Revisar comandas', position: [-1.25, 1.0, -0.85] as [number, number, number] },
  { id: 'cook', label: 'Cocinar Pad Thai', position: [-2.1, 1.45, -1.75] as [number, number, number] },
  { id: 'serve', label: 'Servir mesas', position: [1.0, 1.0, 1.05] as [number, number, number] },
  { id: 'clean', label: 'Limpiar barra', position: [2.2, 1.0, -1.4] as [number, number, number] },
];

type DiningPhase = 'roam' | 'seated' | 'calling' | 'ordering' | 'serving' | 'served' | 'eating' | 'bill';

interface RestaurantScene3DProps {
  currentJobId: string | null;
  appearance: CharacterAppearance;
  baht?: number;
  hunger?: number;
  onPayAndEat?: (totalCost: number, hungerRelief: number, energyGain: number, sanukGain: number, summary: string) => void;
  onCompleteWork: () => void;
  onExitToCity: () => void;
}

function buildFloorCanvasTexture(
  pattern: 'checker' | 'marble' | 'wood' | 'hex' | 'terracotta',
  palette: 'bw' | 'charcoal' | 'cream' | 'warm'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const palettes = {
    bw: ['#F7F7F4', '#1E222A'],
    charcoal: ['#3B4048', '#838992'],
    cream: ['#F4EBDC', '#D4C2A6'],
    warm: ['#A95C3A', '#E2BA82'],
  };
  const [a, b] = palettes[palette];
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 512, 512);
  if (pattern === 'checker') {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++)
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = b;
          ctx.fillRect(x * 64, y * 64, 64, 64);
        }
  } else if (pattern === 'wood') {
    for (let y = 0; y < 8; y++) {
      ctx.fillStyle = y % 2 ? b : a;
      ctx.fillRect(0, y * 64, 512, 61);
      ctx.strokeStyle = 'rgba(40,26,18,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, y * 64, 512, 61);
    }
  } else if (pattern === 'hex') {
    const s = 42;
    for (let y = -1; y < 14; y++)
      for (let x = -1; x < 14; x++) {
        const px = x * s * 1.5 + (y % 2) * s * 0.75;
        const py = y * s * 1.73;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const xx = px + Math.cos(ang) * s * 0.72;
          const yy = py + Math.sin(ang) * s * 0.72;
          k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        }
        ctx.closePath();
        ctx.fillStyle = (x + y) % 2 ? b : a;
        ctx.fill();
      }
  } else if (pattern === 'terracotta') {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 4; x++) {
        const px = x * 128 + (y % 2) * 64;
        ctx.fillStyle = (x + y) % 2 ? b : a;
        ctx.fillRect(px + 3, y * 64 + 3, 122, 58);
      }
  } else {
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 3 === 0 ? b : '#B5B2AA';
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse((i * 97) % 512, (i * 193) % 512, 4 + (i % 10), 2 + (i % 6), i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(200,195,186,0.6)';
    ctx.lineWidth = 3;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds realistic 3D Thai dishes, bowls, mango plates & iced drinks for the dining table! */
function create3DDishMesh(item: CafeMenuItem): THREE.Group {
  const g = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: '#FAF8F5', roughness: 0.28, metalness: 0.05 });

  if (item.category === 'bebida') {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.048, 0.21, 18),
      new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.16, metalness: 0.04, transparent: true, opacity: 0.9 })
    );
    glass.position.y = 0.105;
    const foam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: '#FFF7ED', roughness: 0.4 })
    );
    foam.position.y = 0.205;
    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.4 })
    );
    straw.position.set(0.015, 0.16, 0);
    straw.rotation.z = -0.14;
    const cubeMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 });
    const ice1 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.035), cubeMat);
    ice1.position.set(-0.018, 0.195, 0.01);
    ice1.rotation.set(0.3, 0.5, 0.2);
    g.add(glass, foam, straw, ice1);
    return g;
  }

  if (item.id === 'mango_rice') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.032, 22), ceramic);
    plate.position.y = 0.016;
    const rice = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.65 })
    );
    rice.scale.set(1.0, 0.55, 0.92);
    rice.position.set(-0.045, 0.045, 0);
    const mangoMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.26 });
    for (let i = 0; i < 4; i++) {
      const slice = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.095), mangoMat);
      slice.position.set(0.05 + i * 0.018, 0.048 + i * 0.005, (i - 1.5) * 0.02);
      slice.rotation.set(0.1, 0.35, -0.2);
      g.add(slice);
    }
    g.add(plate, rice);
    return g;
  }

  // Savory Thai bowl / plate (Pad Thai, Tom Yum, Green Curry, Khao Pad)
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.105, 0.085, 22), ceramic);
  bowl.position.y = 0.042;
  const fill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.158, 0.14, 0.028, 22),
    new THREE.MeshStandardMaterial({ color: item.color, roughness: item.id === 'tom_yum' || item.id === 'green_curry' ? 0.18 : 0.62 })
  );
  fill.position.y = 0.072;
  const lime = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: '#65A30D', roughness: 0.45 })
  );
  lime.position.set(0.085, 0.095, 0.05);
  const shrimpMat = new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.35 });
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.012, 8, 12, Math.PI * 1.3), shrimpMat);
    const a = (i / 3) * Math.PI * 2 + 0.5;
    sh.position.set(Math.cos(a) * 0.06, 0.094, Math.sin(a) * 0.06);
    sh.rotation.x = Math.PI / 2;
    sh.rotation.z = a;
    g.add(sh);
  }
  const herb = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.5 })
  );
  herb.position.set(-0.02, 0.098, 0.01);
  // Chopsticks resting on rim
  const stickMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.5 });
  for (const dz of [-0.012, 0.012]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.3, 8), stickMat);
    st.rotation.z = Math.PI / 2;
    st.position.set(0.06, 0.096, 0.12 + dz);
    g.add(st);
  }
  g.add(bowl, fill, lime, herb);
  return g;
}

export default function RestaurantScene3D({
  currentJobId,
  appearance,
  baht = 2500,
  hunger = 45,
  onPayAndEat,
  onCompleteWork,
  onExitToCity,
}: RestaurantScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;
  const activeJob = currentJobId === 'street_cook' || currentJobId === 'chef_signature';

  const [floorPattern, setFloorPattern] = useState<'checker' | 'marble' | 'wood' | 'hex' | 'terracotta'>('wood');
  const [floorPalette, setFloorPalette] = useState<'bw' | 'charcoal' | 'cream' | 'warm'>('cream');
  const [floorPickerOpen, setFloorPickerOpen] = useState(false);

  const [phase, setPhase] = useState<DiningPhase>('roam');
  const [selectedTableId, setSelectedTableId] = useState<string>('t1');
  const [orderItems, setOrderItems] = useState<CafeMenuItem[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuCat, setMenuCat] = useState<'all' | 'plato' | 'postre' | 'bebida'>('all');
  const [tipPct, setTipPct] = useState<number>(10);
  const [waiterLine, setWaiterLine] = useState('¡Sawasdee kha! Siéntate en cualquier mesa o llámame cuando gustes.');
  const [notice, setNotice] = useState('Toca una mesa para sentarte o llama a la mesera Ploy.');
  const [doneTasks, setDoneTasks] = useState<string[]>([]);
  const [paidShift, setPaidShift] = useState(false);
  const [eatProgress, setEatProgress] = useState(0);
  const [totalPaidOnce, setTotalPaidOnce] = useState(false);

  const phaseRef = useRef<DiningPhase>(phase);
  phaseRef.current = phase;
  const selectedTableRef = useRef(DINING_TABLES[0]);
  selectedTableRef.current = DINING_TABLES.find((t) => t.id === selectedTableId) ?? DINING_TABLES[0];
  const orderItemsRef = useRef<CafeMenuItem[]>(orderItems);
  orderItemsRef.current = orderItems;
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const dishGroupRef = useRef<THREE.Group | null>(null);
  const waiterTrayRef = useRef<THREE.Group | null>(null);
  const steamGroupRef = useRef<THREE.Group | null>(null);
  const playerTargetRef = useRef<THREE.Vector3 | null>(null);
  const waiterGoalRef = useRef<THREE.Vector3>(new THREE.Vector3(-0.35, 0, -0.55));
  const pendingSeatTableRef = useRef<TableSpot | null>(null);
  const pendingTaskRef = useRef<string | null>(null);
  const onExitRef = useRef(onExitToCity);
  onExitRef.current = onExitToCity;
  const doneTasksRef = useRef(doneTasks);
  doneTasksRef.current = doneTasks;
  const activeJobRef = useRef(activeJob);
  activeJobRef.current = activeJob;
  const eatTimerRef = useRef(0);

  // Swap floor canvas texture live without tearing down the WebGL renderer!
  useEffect(() => {
    const fm = floorMatRef.current;
    if (!fm) return;
    const prev = fm.map;
    fm.map = buildFloorCanvasTexture(floorPattern, floorPalette);
    fm.roughness = floorPattern === 'marble' ? 0.24 : 0.68;
    fm.metalness = floorPattern === 'marble' ? 0.08 : 0.02;
    fm.needsUpdate = true;
    if (prev) prev.dispose();
  }, [floorPattern, floorPalette]);

  // Mount actual 3D food props onto the player's table whenever served!
  const syncTableDishes = (items: CafeMenuItem[], table: TableSpot) => {
    const dg = dishGroupRef.current;
    if (!dg) return;
    while (dg.children.length > 0) {
      dg.remove(dg.children[0]);
    }
    if (items.length === 0) return;
    const offsets: [number, number][] = [
      [-0.26, 0.06],
      [0.22, -0.05],
      [0.02, 0.14],
      [-0.28, -0.18],
      [0.28, 0.16],
    ];
    items.slice(0, 5).forEach((item, idx) => {
      const [ox, oz] = offsets[idx] ?? [0, 0];
      const mesh = create3DDishMesh(item);
      mesh.position.set(table.x + ox, 0.96, table.z + oz);
      dg.add(mesh);
    });
  };

  useEffect(() => {
    if (phase === 'served' || phase === 'eating' || phase === 'bill') {
      syncTableDishes(orderItems, selectedTableRef.current);
    } else if (phase === 'roam') {
      syncTableDishes([], selectedTableRef.current);
    }
  }, [phase, orderItems, selectedTableId]);

  const instantSeatRef = useRef<TableSpot | null>(null);
  const seatWalkElapsedRef = useRef(0);

  const sitAtTable = (table: TableSpot, instant = false) => {
    setSelectedTableId(table.id);
    seatWalkElapsedRef.current = 0;
    if (instant) {
      pendingSeatTableRef.current = null;
      playerTargetRef.current = null;
      instantSeatRef.current = table;
      setPhase('seated');
      setNotice(`Sentado en ${table.label}. ¡Pulsa Llamar mesera para ver la carta!`);
      return;
    }
    pendingSeatTableRef.current = table;
    playerTargetRef.current = new THREE.Vector3(table.seatX, 0, table.seatZ + 0.12);
    setNotice(`Caminando a ${table.label} para sentarte…`);
  };

  const callWaiter = () => {
    const t = selectedTableRef.current;
    if (phaseRef.current === 'roam') {
      sitAtTable(t, true);
    }
    waiterGoalRef.current.set(t.x - 0.72, 0, t.z + 0.28);
    setPhase('calling');
    setWaiterLine('¡Enseguida voy a tu mesa!');
    setNotice('La mesera Ploy se acerca a tomar tu pedido.');
    window.setTimeout(() => {
      setWaiterLine('¡Sawasdee kha! ¿Qué deseas ordenar de nuestra carta hoy?');
      setPhase('ordering');
      setMenuOpen(true);
    }, 1100);
  };

  const toggleOrderItem = (item: CafeMenuItem) => {
    setOrderItems((prev) => {
      if (prev.some((i) => i.id === item.id)) return prev.filter((i) => i.id !== item.id);
      if (prev.length >= 5) return prev;
      return [...prev, item];
    });
  };

  const confirmOrder = () => {
    if (orderItems.length === 0) return;
    setMenuOpen(false);
    setPhase('serving');
    setTotalPaidOnce(false);
    setWaiterLine('¡Perfecto! Marchando tu pedido en la cocina, ya te lo traigo.');
    setNotice('Ploy fue por tus platos a la barra…');
    waiterGoalRef.current.set(-1.35, 0, -0.8);
    window.setTimeout(() => {
      if (waiterTrayRef.current) waiterTrayRef.current.visible = true;
      const t = selectedTableRef.current;
      waiterGoalRef.current.set(t.x - 0.72, 0, t.z + 0.28);
      setWaiterLine('¡Aquí llegan tus platos calientitos!');
      window.setTimeout(() => {
        if (waiterTrayRef.current) waiterTrayRef.current.visible = false;
        setPhase('served');
        setWaiterLine('¡Buen provecho! Avísame cuando quieras la cuenta.');
        setNotice('¡Tus platos están en la mesa! Pulsa Comer para saciar tu hambre.');
      }, 1700);
    }, 1400);
  };

  const startEating = () => {
    if (orderItems.length === 0) return;
    setPhase('eating');
    setEatProgress(0);
    eatTimerRef.current = 0;
    setNotice('Saboreando la comida tailandesa…');
  };

  const subtotal = orderItems.reduce((sum, item) => sum + item.price, 0);
  const tipAmount = Math.round((subtotal * tipPct) / 100);
  const totalBill = subtotal + tipAmount;
  const totalHunger = orderItems.reduce((sum, item) => sum + item.hungerRelief, 0);
  const totalEnergy = orderItems.reduce((sum, item) => sum + item.energyGain, 0);
  const totalSanuk = orderItems.reduce((sum, item) => sum + item.sanukGain, 0);

  const payBill = () => {
    if (totalPaidOnce) return;
    if (baht < totalBill) {
      setNotice(`No te alcanza el saldo (${baht} ฿). Quita un platillo o baja la propina.`);
      return;
    }
    setTotalPaidOnce(true);
    const summary = orderItems.map((i) => i.name).slice(0, 2).join(', ');
    onPayAndEat?.(totalBill, totalHunger, totalEnergy, totalSanuk, summary || 'Comida en Krua Siam');
    setWaiterLine('¡Khop khun kha! Muchas gracias por tu visita y propina.');
    setNotice(`Pagaste ฿${totalBill}. ¡Hambre -${totalHunger}%, Energía +${totalEnergy}%!`);
    setOrderItems([]);
    setPhase('seated');
    syncTableDishes([], selectedTableRef.current);
  };

  const standUp = () => {
    setPhase('roam');
    setMenuOpen(false);
    setNotice('Te levantaste de la mesa. Puedes explorar o salir a Bangkok.');
  };

  // Mount Three.js scene ONCE — never rebuild WebGL on React state updates!
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EFE3D0');
    scene.fog = new THREE.Fog('#EFE3D0', 14, 30);

    const camera = new THREE.PerspectiveCamera(46, host.clientWidth / Math.max(1, host.clientHeight), 0.1, 60);
    camera.position.set(4.8, 4.9, 7.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.3, 1.0, 0.2);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.update();

    // Warm Bangkok café lighting
    scene.add(new THREE.HemisphereLight('#FFF7E8', '#7D5A44', 1.6));
    const sun = new THREE.DirectionalLight('#FFEED1', 2.0);
    sun.position.set(-3.5, 8.5, 6.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const mkMat = (color: string, roughness = 0.72, metalness = 0.04) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const walnut = mkMat('#5E3B28', 0.55);
    const dark = mkMat('#2C221B', 0.62);
    const marble = mkMat('#F7F4EE', 0.22, 0.06);
    const wallCream = mkMat('#F4ECDF', 0.85);
    const terracotta = mkMat('#B95E3B', 0.74);
    const olive = mkMat('#3F6E54', 0.82);

    const floorMat = new THREE.MeshStandardMaterial({
      map: buildFloorCanvasTexture('wood', 'cream'),
      roughness: 0.68,
      metalness: 0.02,
    });
    floorMatRef.current = floorMat;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.2, 7.8), floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    // Walls with warm vertical wooden slats & picture window
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.4, 0.18), wallCream);
    backWall.position.set(0, 1.6, -3.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 7.8), wallCream);
    leftWall.position.set(-4.5, 1.6, 0);
    scene.add(backWall, leftWall);
    for (let i = 0; i < 16; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 0.08), walnut);
      slat.position.set(-4.1 + i * 0.55, 1.55, -3.66);
      scene.add(slat);
    }

    // Glowing Thai Café menu signboard
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 0.1), dark);
    board.position.set(-1.55, 2.3, -3.62);
    scene.add(board);
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.055, 0.03), mkMat(i === 0 ? '#F4C55B' : '#E7DAC6'));
      line.position.set(-1.55, 2.58 - i * 0.2, -3.55);
      scene.add(line);
    }

    // Marble espresso & wok serving counter
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 0.78), walnut);
    counterBase.position.set(-1.75, 0.46, -1.65);
    counterBase.castShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.1, 0.9), marble);
    counterTop.position.set(-1.75, 0.96, -1.65);
    // Espresso machine
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.42), mkMat('#334155', 0.25, 0.7));
    espresso.position.set(-0.75, 1.24, -1.68);
    // Wok station
    const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.18, 18), mkMat('#262B31', 0.28, 0.65));
    wok.position.set(-2.55, 1.12, -1.7);
    const flame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), new THREE.MeshBasicMaterial({ color: '#F97316' }));
    flame.rotation.x = Math.PI / 2;
    flame.position.set(-2.55, 1.03, -1.7);
    scene.add(counterBase, counterTop, espresso, wok, flame);

    // Pendant warm lamps
    for (const lx of [-2.0, 0.9, 2.55]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 8), dark);
      cord.position.set(lx, 2.9, 0.75);
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 0.24, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: '#D98E4E', roughness: 0.4, side: THREE.DoubleSide })
      );
      shade.position.set(lx, 2.45, 0.75);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#FFF3C4' })
      );
      bulb.position.set(lx, 2.38, 0.75);
      const pt = new THREE.PointLight('#FFD796', 1.1, 7, 2);
      pt.position.set(lx, 2.25, 0.75);
      scene.add(cord, shade, bulb, pt);
    }

    // Tropical potted palms in corners
    for (const [px, pz] of [[-3.8, 2.6], [3.7, -2.9]] as [number, number][]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 14), terracotta);
      pot.position.set(px, 0.225, pz);
      scene.add(pot);
      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 6), olive);
        const a = (i / 6) * Math.PI * 2;
        leaf.position.set(px + Math.cos(a) * 0.2, 0.65, pz + Math.sin(a) * 0.2);
        leaf.rotation.set(Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55);
        scene.add(leaf);
      }
    }

    // Clickable Dining Tables & Cushioned Chairs
    const clickableTables: THREE.Object3D[] = [];
    DINING_TABLES.forEach((t) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.86), walnut);
      top.position.set(t.x, 0.92, t.z);
      top.castShadow = true;
      top.receiveShadow = true;
      top.userData.tableId = t.id;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.88, 10), dark);
      ped.position.set(t.x, 0.44, t.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 16), dark);
      base.position.set(t.x, 0.025, t.z);
      // Small vase flower centerpiece
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 12), marble);
      vase.position.set(t.x, 1.03, t.z - 0.16);
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mkMat('#F472B6', 0.4));
      bud.position.set(t.x, 1.13, t.z - 0.16);
      // Front chair (player sits here!)
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), terracotta);
      seat.position.set(t.seatX, 0.46, t.seatZ);
      seat.userData.tableId = t.id;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), walnut);
      back.position.set(t.seatX, 0.68, t.seatZ + 0.2);
      back.userData.tableId = t.id;
      // Opposite chair
      const seat2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), olive);
      seat2.position.set(t.x, 0.46, t.z - 0.72);
      seat2.userData.tableId = t.id;
      const back2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), walnut);
      back2.position.set(t.x, 0.68, t.z - 0.92);
      back2.userData.tableId = t.id;
      scene.add(top, ped, base, vase, bud, seat, back, seat2, back2);
      clickableTables.push(top, seat, back, seat2, back2);
    });

    // Dynamic dish & steam particle groups placed on the player's ordered table
    const dishGroup = new THREE.Group();
    scene.add(dishGroup);
    dishGroupRef.current = dishGroup;

    const steamGroup = new THREE.Group();
    const steamMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.34, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), steamMat);
      puff.userData.phase = i * 1.1;
      steamGroup.add(puff);
    }
    steamGroup.visible = false;
    scene.add(steamGroup);
    steamGroupRef.current = steamGroup;

    // Exit door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.14), walnut);
    door.position.set(3.8, 1.1, 3.4);
    door.userData.exitRestaurant = true;
    const doorSign = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.16), new THREE.MeshBasicMaterial({ color: '#34D399' }));
    doorSign.position.set(3.8, 2.28, 3.4);
    scene.add(door, doorSign);

    // Optional kitchen task markers when player has a chef job
    const taskMarkers: THREE.Object3D[] = [];
    WORK_TASKS.forEach((tk, idx) => {
      const colors = ['#D9A34A', '#D65B35', '#4D9B77', '#6B8FB7'];
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16),
        mkMat(colors[idx], 0.4)
      );
      m.position.set(tk.position[0], tk.position[1] + 0.12, tk.position[2]);
      m.userData.taskId = tk.id;
      m.visible = activeJobRef.current;
      scene.add(m);
      taskMarkers.push(m);
    });

    // Waitress NPC — Ploy (uses the real rigged humanoid avatar!)
    const waiterApp: CharacterAppearance = {
      ...appearanceRef.current,
      gender: 'female',
      outfitId: 'out_crop_wide',
      hairColor: '#2B1B15',
      skinColor: '#E5B892',
      accessoryId: 'acc_none',
      facePixelPaint: undefined,
      bodyPixelPaint: undefined,
      bodyPixelBackPaint: undefined,
    };
    const waiter = buildCompositeCharacter(waiterApp, 0.98);
    waiter.group.position.set(-0.35, 0, -0.55);
    waiter.group.visible = Boolean(waiter.realisticRoot);
    scene.add(waiter.group);

    // Serving tray attached in front of waiter while delivering dishes
    const trayGroup = new THREE.Group();
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.025, 20), mkMat('#334155', 0.35, 0.5));
    const plateOnTray = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.04, 16), marble);
    plateOnTray.position.y = 0.035;
    trayGroup.add(tray, plateOnTray);
    trayGroup.position.set(0, 1.08, 0.42);
    trayGroup.visible = false;
    waiter.group.add(trayGroup);
    waiterTrayRef.current = trayGroup;

    // One seated local diner on Table 2 for lively café ambiance
    const guestApp: CharacterAppearance = {
      ...appearanceRef.current,
      gender: 'male',
      outfitId: 'out_casual',
      hairColor: '#1E242E',
      skinColor: '#CE9D75',
      accessoryId: 'acc_none',
      facePixelPaint: undefined,
      bodyPixelPaint: undefined,
      bodyPixelBackPaint: undefined,
    };
    const guest = buildCompositeCharacter(guestApp, 0.96);
    guest.group.position.set(DINING_TABLES[1].x, 0, DINING_TABLES[1].z - 0.72);
    guest.group.rotation.y = 0;
    guest.group.visible = Boolean(guest.realisticRoot);
    setCharacterSeated(guest, true);
    scene.add(guest.group);

    // Player Avatar (stay hidden until real GLB is attached!)
    const player = buildCompositeCharacter(appearanceRef.current, 1.0);
    attachPlayerMarker(player);
    player.group.position.set(0, 0, 2.5);
    player.group.rotation.y = Math.PI;
    player.group.visible = Boolean(player.realisticRoot);
    scene.add(player.group);

    const onAvatarReady = () => {
      replaceCharacterAvatarModel(player, appearanceRef.current.gender);
      syncCharacterAppearance(player, appearanceRef.current);
      player.group.visible = Boolean(player.realisticRoot);

      replaceCharacterAvatarModel(waiter, 'female');
      syncCharacterAppearance(waiter, waiterApp);
      waiter.group.visible = Boolean(waiter.realisticRoot);

      replaceCharacterAvatarModel(guest, 'male');
      syncCharacterAppearance(guest, guestApp);
      guest.group.visible = Boolean(guest.realisticRoot);
    };
    window.addEventListener(AVATAR_READY_EVENT, onAvatarReady);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const downPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      downPos.x = e.clientX;
      downPos.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);

      if (raycaster.intersectObject(door, false).length > 0) {
        onExitRef.current();
        return;
      }

      if (raycaster.intersectObject(waiter.group, true).length > 0) {
        callWaiter();
        return;
      }

      const tHit = raycaster.intersectObjects(clickableTables, false)[0];
      if (tHit?.object.userData.tableId) {
        const tbl = DINING_TABLES.find((x) => x.id === tHit.object.userData.tableId);
        if (tbl) sitAtTable(tbl);
        return;
      }

      if (activeJobRef.current) {
        const mHit = raycaster.intersectObjects(taskMarkers, false)[0];
        if (mHit?.object.userData.taskId) {
          const tid = String(mHit.object.userData.taskId);
          pendingTaskRef.current = tid;
          playerTargetRef.current = new THREE.Vector3(mHit.object.position.x, 0, mHit.object.position.z + 0.5);
          return;
        }
      }

      const fHit = raycaster.intersectObject(floor, false)[0];
      if (fHit) {
        pendingSeatTableRef.current = null;
        pendingTaskRef.current = null;
        if (phaseRef.current !== 'roam') setPhase('roam');
        setCharacterSeated(player, false);
        const pt = fHit.point;
        playerTargetRef.current = new THREE.Vector3(
          THREE.MathUtils.clamp(pt.x, -3.7, 3.7),
          0,
          THREE.MathUtils.clamp(pt.z, -2.9, 3.1)
        );
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => { keys[e.code] = true; };
    const onKeyUp = (e: KeyboardEvent) => { keys[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!host) return;
      camera.aspect = host.clientWidth / Math.max(1, host.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let alive = true;
    let raf = 0;
    let prev = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      const isSeatedPhase = phaseRef.current !== 'roam';
      const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const dz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);

      if (instantSeatRef.current) {
        const tbl = instantSeatRef.current;
        instantSeatRef.current = null;
        player.group.position.set(tbl.seatX, 0, tbl.seatZ);
        player.group.rotation.y = tbl.seatRotY;
        setCharacterSeated(player, true);
      }

      if ((dx || dz) && !isSeatedPhase) {
        playerTargetRef.current = null;
        pendingSeatTableRef.current = null;
        player.group.position.x = THREE.MathUtils.clamp(player.group.position.x + dx * dt * 4.2, -3.7, 3.7);
        player.group.position.z = THREE.MathUtils.clamp(player.group.position.z + dz * dt * 4.2, -2.9, 3.1);
        player.group.rotation.y = dampAngle(player.group.rotation.y, Math.atan2(dx, dz), 11, dt);
        animateCharacterWalk(player, dt, 2.6);
      } else if (playerTargetRef.current) {
        seatWalkElapsedRef.current += dt;
        const tgt = playerTargetRef.current;
        const delta = new THREE.Vector3(tgt.x - player.group.position.x, 0, tgt.z - player.group.position.z);
        const dist = delta.length();
        const closeEnough = pendingSeatTableRef.current ? dist < 0.52 || seatWalkElapsedRef.current > 1.5 : dist < 0.16;
        if (!closeEnough) {
          delta.normalize();
          player.group.position.addScaledVector(delta, Math.min(dist, dt * 4.6));
          player.group.rotation.y = dampAngle(player.group.rotation.y, Math.atan2(delta.x, delta.z), 10, dt);
          animateCharacterWalk(player, dt, 2.7);
        } else {
          playerTargetRef.current = null;
          seatWalkElapsedRef.current = 0;
          if (pendingSeatTableRef.current) {
            const tbl = pendingSeatTableRef.current;
            pendingSeatTableRef.current = null;
            player.group.position.set(tbl.seatX, 0, tbl.seatZ);
            player.group.rotation.y = tbl.seatRotY;
            setCharacterSeated(player, true);
            setPhase('seated');
            setNotice(`Sentado en ${tbl.label}. ¡Pulsa Llamar mesera para ver la carta!`);
          }
          if (pendingTaskRef.current) {
            const tid = pendingTaskRef.current;
            pendingTaskRef.current = null;
            if (!doneTasksRef.current.includes(tid)) {
              setDoneTasks((curr) => (curr.includes(tid) ? curr : [...curr, tid]));
              setNotice('Estación completada.');
            }
          }
        }
      } else if (phaseRef.current === 'eating') {
        eatTimerRef.current += dt;
        const pct = Math.min(100, (eatTimerRef.current / 3.4) * 100);
        setEatProgress(pct);
        player.group.rotation.x = Math.sin(elapsed * 5.2) * 0.12 + 0.1;
        if (eatTimerRef.current >= 3.4) {
          player.group.rotation.x = 0;
          setPhase('bill');
          setWaiterLine('¿Qué tal estuvo todo? Cuando gustes te traigo la cuenta.');
          setNotice('¡Delicioso! Ya puedes pedir la cuenta y pagar.');
        }
      } else {
        setCharacterSeated(player, isSeatedPhase);
        animateCharacterIdle(player, elapsed, dt);
      }

      // Waiter autonomous smooth walk between bar & table
      const wg = waiterGoalRef.current;
      const wdx = wg.x - waiter.group.position.x;
      const wdz = wg.z - waiter.group.position.z;
      const wDist = Math.hypot(wdx, wdz);
      if (wDist > 0.15) {
        const step = Math.min(wDist, dt * 2.5);
        waiter.group.position.x += (wdx / wDist) * step;
        waiter.group.position.z += (wdz / wDist) * step;
        waiter.group.rotation.y = dampAngle(waiter.group.rotation.y, Math.atan2(wdx, wdz), 10, dt);
        animateCharacterWalk(waiter, dt, 1.9);
      } else {
        const faceTarget =
          phaseRef.current === 'calling' || phaseRef.current === 'ordering' || phaseRef.current === 'served' || phaseRef.current === 'bill'
            ? player.group.position
            : { x: 0, z: 1.5 };
        waiter.group.rotation.y = dampAngle(
          waiter.group.rotation.y,
          Math.atan2(faceTarget.x - waiter.group.position.x, faceTarget.z - waiter.group.position.z),
          6,
          dt
        );
        animateCharacterIdle(waiter, elapsed + 1.3, dt);
      }

      animateCharacterIdle(guest, elapsed + 2.1, dt);

      // Gentle steam rising over served hot dishes!
      const showSteam = phaseRef.current === 'served' || phaseRef.current === 'eating';
      steamGroup.visible = showSteam;
      if (showSteam) {
        const tbl = selectedTableRef.current;
        steamGroup.children.forEach((child, idx) => {
          const p = (elapsed * 0.8 + Number(child.userData.phase ?? idx)) % 1.0;
          child.position.set(
            tbl.x + Math.sin(elapsed * 2 + idx) * 0.08 - 0.15 + (idx % 2) * 0.3,
            1.12 + p * 0.45,
            tbl.z + Math.cos(elapsed * 1.6 + idx) * 0.06
          );
          child.scale.setScalar(0.6 + p * 0.8);
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener(AVATAR_READY_EVENT, onAvatarReady);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeCharacter(player);
      disposeCharacter(waiter);
      disposeCharacter(guest);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !obj.userData.sharedGeometry) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && !m.userData.sharedMaterial) {
              if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
              m.dispose();
            }
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  const filteredMenu = menuCat === 'all' ? CAFE_MENU : CAFE_MENU.filter((i) => i.category === menuCat);
  const allShiftDone = doneTasks.length === WORK_TASKS.length;

  return (
    <div className="relative h-full min-h-[380px] w-full overflow-hidden bg-[#EFE3D0] select-none">
      <div ref={mountRef} className="absolute inset-0" />

      {/* Top left café header + live waiter bubble */}
      <div className="fixed top-14 left-3 z-20 flex max-w-[min(78vw,340px)] flex-col gap-1.5">
        <div className="rounded-2xl bg-[#2B1F17]/92 px-3 py-2 text-white shadow-lg ring-1 ring-amber-300/30">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
            <span>Krua Siam & Café · Soi 11</span>
            <span>Hambre {Math.round(hunger)}%</span>
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-white/95">
            Ploy: «{waiterLine}»
          </div>
        </div>
      </div>

      {/* Top right compact floor style toggle + Exit button */}
      <div className="fixed top-14 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFloorPickerOpen((v) => !v)}
          className="rounded-full bg-white/92 px-3 py-1.5 text-[10.5px] font-bold text-slate-900 shadow ring-1 ring-black/10"
        >
          Suelo
        </button>
        <button
          type="button"
          onClick={onExitToCity}
          className="inline-flex items-center gap-1 rounded-full bg-[#2B1F17]/92 px-3 py-1.5 text-[10.5px] font-bold text-white shadow"
        >
          <DoorOpen className="h-3.5 w-3.5 text-amber-300" />
          Salir
        </button>
      </div>

      {floorPickerOpen && (
        <div className="fixed top-24 right-3 z-30 w-[210px] rounded-2xl bg-white/95 p-2.5 shadow-xl ring-1 ring-black/10">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-extrabold text-slate-700">
            <span>DISEÑO DEL SUELO</span>
            <button type="button" onClick={() => setFloorPickerOpen(false)}><X className="h-3.5 w-3.5" /></button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {([['wood', 'Madera'], ['marble', 'Mármol'], ['checker', 'Damero'], ['hex', 'Hex'], ['terracotta', 'Losas']] as const).map(([id, lbl]) => (
              <button key={id} type="button" onClick={() => setFloorPattern(id)} className={`rounded-lg px-1 py-1 text-[9.5px] font-bold ${floorPattern === id ? 'bg-[#2B1F17] text-white' : 'bg-slate-100 text-slate-700'}`}>{lbl}</button>
            ))}
          </div>
          <div className="mt-2 flex gap-1">
            {(['cream', 'warm', 'bw', 'charcoal'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFloorPalette(id)}
                className={`h-6 flex-1 rounded-md border-2 ${floorPalette === id ? 'border-amber-600' : 'border-slate-200'}`}
                style={{
                  background:
                    id === 'bw'
                      ? 'linear-gradient(90deg,#fff 50%,#1e222a 50%)'
                      : id === 'charcoal'
                        ? 'linear-gradient(90deg,#3b4048 50%,#838992 50%)'
                        : id === 'cream'
                          ? 'linear-gradient(90deg,#f4ebdc 50%,#d4c2a6 50%)'
                          : 'linear-gradient(90deg,#a95c3a 50%,#e2ba82 50%)',
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Contextual Action Bar along bottom (clean, natural, never cluttered!) */}
      <div className="fixed right-3 bottom-20 left-3 z-20 flex flex-col items-center gap-2">
        <div className="rounded-full bg-[#2B1F17]/88 px-3.5 py-1 text-[10.5px] font-semibold text-amber-100 shadow">
          {notice}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {phase === 'roam' && (
            <>
              <button
                type="button"
                onClick={() => sitAtTable(DINING_TABLES[0], true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-lg hover:bg-amber-50"
              >
                <Coffee className="h-4 w-4 text-[#A34F2D]" /> Sentarse en mesa
              </button>
              <button
                type="button"
                onClick={() => { sitAtTable(DINING_TABLES[0], true); callWaiter(); }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A34F2D] px-4 py-2 text-xs font-extrabold text-white shadow-lg"
              >
                <BellRing className="h-4 w-4" /> Llamar mesera
              </button>
            </>
          )}
          {(phase === 'seated' || phase === 'calling') && (
            <>
              <button
                type="button"
                onClick={callWaiter}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A34F2D] px-4 py-2 text-xs font-extrabold text-white shadow-lg"
              >
                <BellRing className="h-4 w-4" /> Llamar mesera
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-lg"
              >
                <Utensils className="h-4 w-4 text-[#0B6E69]" /> Ver carta
              </button>
              <button
                type="button"
                onClick={standUp}
                className="rounded-full bg-slate-900/80 px-3.5 py-2 text-xs font-bold text-white"
              >
                Levantarse
              </button>
            </>
          )}
          {phase === 'served' && (
            <>
              <button
                type="button"
                onClick={startEating}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white shadow-lg"
              >
                <Utensils className="h-4 w-4" /> Comer ahora
              </button>
              <button
                type="button"
                onClick={() => setPhase('bill')}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg"
              >
                <Receipt className="h-4 w-4" /> Pedir cuenta
              </button>
            </>
          )}
          {phase === 'eating' && (
            <div className="flex w-56 flex-col gap-1 rounded-2xl bg-slate-950/90 px-4 py-2 text-center text-white shadow-xl">
              <span className="text-[11px] font-bold text-emerald-300">Comiendo… {Math.round(eatProgress)}%</span>
              <div className="h-2 overflow-hidden rounded-full bg-white/20">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${eatProgress}%` }} />
              </div>
            </div>
          )}
          {phase === 'bill' && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-white p-3 text-slate-900 shadow-2xl ring-1 ring-black/10">
              <div className="text-left text-xs">
                <div className="font-extrabold">Cuenta Krua Siam</div>
                <div className="text-[10.5px] text-slate-500">
                  Subtotal ฿{subtotal} · Propina ฿{tipAmount}
                </div>
              </div>
              <div className="flex gap-1">
                {[0, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTipPct(pct)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${tipPct === pct ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 text-slate-700'}`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={payBill}
                className="inline-flex items-center gap-1 rounded-full bg-[#0B6E69] px-4 py-1.5 text-xs font-extrabold text-white shadow"
              >
                <Check className="h-3.5 w-3.5" /> Pagar ฿{totalBill}
              </button>
            </div>
          )}
          {activeJob && (
            <button
              type="button"
              onClick={() => {
                if (!allShiftDone || paidShift) return;
                onCompleteWork();
                setPaidShift(true);
                setNotice('¡Turno cobrado!');
              }}
              disabled={!allShiftDone || paidShift}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2B1F17] px-3.5 py-2 text-xs font-bold text-amber-300 disabled:opacity-50"
            >
              <ChefHat className="h-3.5 w-3.5" />
              {paidShift ? 'Turno cobrado' : `Turno ${doneTasks.length}/4`}
            </button>
          )}
        </div>
      </div>

      {/* Real Thai Restaurant Menu Card (Carta) */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <div className="flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#FFFBF4] text-slate-900 shadow-2xl ring-1 ring-amber-900/15">
            <div className="flex items-center justify-between bg-[#2B1F17] px-4 py-3 text-white">
              <div>
                <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">Carta Oficial</div>
                <div className="text-sm font-extrabold">Krua Siam & Café · Soi 11</div>
              </div>
              <button type="button" onClick={() => setMenuOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-1.5 border-b border-amber-900/10 px-4 py-2">
              {([['all', 'Todo'], ['plato', 'Platos'], ['postre', 'Postres'], ['bebida', 'Bebidas']] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMenuCat(id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${menuCat === id ? 'bg-[#A34F2D] text-white' : 'bg-amber-100/70 text-amber-950'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {filteredMenu.map((item) => {
                const selected = orderItems.some((i) => i.id === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleOrderItem(item)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selected ? 'border-[#0B6E69] bg-emerald-50 ring-2 ring-[#0B6E69]/25' : 'border-amber-900/10 bg-white hover:bg-amber-50/60'
                    }`}
                  >
                    <span className="h-10 w-10 shrink-0 rounded-full border border-black/10 shadow-inner" style={{ backgroundColor: item.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold">{item.name}</span>
                        <span className="shrink-0 text-xs font-black text-[#A34F2D]">฿{item.price}</span>
                      </div>
                      <div className="text-[10px] font-semibold text-amber-800/80">{item.thaiName} · -{item.hungerRelief}% hambre</div>
                      <div className="line-clamp-1 text-[10px] text-slate-500">{item.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-amber-900/10 bg-white px-4 py-3">
              <div className="text-xs">
                <div className="font-extrabold">{orderItems.length} artículo(s)</div>
                <div className="text-[10.5px] text-slate-500">Total ฿{subtotal} · Saldo ฿{baht}</div>
              </div>
              <button
                type="button"
                disabled={orderItems.length === 0}
                onClick={confirmOrder}
                className="rounded-full bg-[#A34F2D] px-5 py-2 text-xs font-extrabold text-white shadow disabled:opacity-40"
              >
                Ordenar a la mesera
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
