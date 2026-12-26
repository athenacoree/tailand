import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface PetCatalogItem {
  id: string;
  name: string;
  species: 'dog' | 'cat' | 'bird';
  glbPath: string;
  targetHeight: number;
  price: number;
  hint: string;
  emoji: string;
  hoverY?: number;
}

export const PET_CATALOG: PetCatalogItem[] = [
  {
    id: 'none',
    name: 'Sin mascota',
    species: 'dog',
    glbPath: '',
    targetHeight: 0,
    price: 0,
    hint: 'Pasea solo por Bangkok',
    emoji: '🚶',
  },
  {
    id: 'pet_corgi',
    name: 'Corgi',
    species: 'dog',
    glbPath: 'assets/pets/pet_corgi.glb',
    targetHeight: 0.56,
    price: 850,
    hint: 'Alegre y leal compañero',
    emoji: '🐶',
  },
  {
    id: 'pet_shiba',
    name: 'Shiba Inu',
    species: 'dog',
    glbPath: 'assets/pets/pet_shiba.glb',
    targetHeight: 0.68,
    price: 1200,
    hint: 'Elegante y curioso',
    emoji: '🐕',
  },
  {
    id: 'pet_golden',
    name: 'Golden Retriever',
    species: 'dog',
    glbPath: 'assets/pets/pet_golden.glb',
    targetHeight: 0.78,
    price: 1500,
    hint: 'Cariñoso e ideal para casa',
    emoji: '🦮',
  },
  {
    id: 'pet_husky',
    name: 'Husky Siberiano',
    species: 'dog',
    glbPath: 'assets/pets/pet_husky.glb',
    targetHeight: 0.76,
    price: 1650,
    hint: 'Energético y majestuoso',
    emoji: '🐺',
  },
  {
    id: 'pet_bulldog',
    name: 'Bulldog Francés',
    species: 'dog',
    glbPath: 'assets/pets/pet_bulldog.glb',
    targetHeight: 0.52,
    price: 1100,
    hint: 'Compacto y moderno',
    emoji: '🐾',
  },
  {
    id: 'pet_persian_cat',
    name: 'Gato Persa',
    species: 'cat',
    glbPath: 'assets/pets/pet_persian_cat.glb',
    targetHeight: 0.48,
    price: 950,
    hint: 'Pelaje esponjoso de lujo',
    emoji: '🐱',
  },
  {
    id: 'pet_calico_cat',
    name: 'Gato Calicó',
    species: 'cat',
    glbPath: 'assets/pets/pet_calico_cat.glb',
    targetHeight: 0.46,
    price: 780,
    hint: 'Clásico de las calles de Siam',
    emoji: '🐈',
  },
  {
    id: 'pet_kitten',
    name: 'Gatito Tierno',
    species: 'cat',
    glbPath: 'assets/pets/pet_kitten.glb',
    targetHeight: 0.36,
    price: 680,
    hint: 'Pequeño y juguetón',
    emoji: '😺',
  },
  {
    id: 'pet_cockatiel',
    name: 'Cacatúa Ninfa',
    species: 'bird',
    glbPath: 'assets/pets/pet_cockatiel.glb',
    targetHeight: 0.34,
    price: 540,
    hint: 'Vuela suave a tu lado',
    emoji: '🦜',
    hoverY: 1.48,
  },
];

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group | null>>();

function loadPetTemplate(pet: PetCatalogItem): Promise<THREE.Group | null> {
  if (!pet.glbPath) return Promise.resolve(null);
  const existing = templateCache.get(pet.id);
  if (existing) return existing;

  const url = `${import.meta.env.BASE_URL}${pet.glbPath}`;
  const req = loader
    .loadAsync(url)
    .then((gltf) => {
      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const s = size.y > 0.001 ? pet.targetHeight / size.y : 1;
      root.scale.setScalar(s);
      root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      const wrapper = new THREE.Group();
      wrapper.add(root);
      return wrapper;
    })
    .catch((err) => {
      console.warn('[Sawasdee pet] Error loading', pet.id, err);
      templateCache.delete(pet.id);
      return null;
    });

  templateCache.set(pet.id, req);
  return req;
}

export interface CompanionPetInstance {
  id: string;
  spec: PetCatalogItem;
  group: THREE.Group;
  model: THREE.Group;
  dispose: () => void;
}

export async function spawnCompanionPet(petId: string | undefined): Promise<CompanionPetInstance | null> {
  if (!petId || petId === 'none') return null;
  const spec = PET_CATALOG.find((p) => p.id === petId);
  if (!spec || !spec.glbPath) return null;
  const tpl = await loadPetTemplate(spec);
  if (!tpl) return null;

  const model = tpl.clone(true);
  const group = new THREE.Group();
  group.name = `companion-pet-${petId}`;
  group.add(model);

  // Subtle soft ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(spec.targetHeight * 0.45, 16),
    new THREE.MeshBasicMaterial({ color: 0x0f2a30, transparent: true, opacity: 0.22, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return {
    id: petId,
    spec,
    group,
    model,
    dispose: () => {
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
    },
  };
}

/** Updates pet companion to smoothly trail the player with cute idle bounce/flutter animation */
export function updateCompanionPet(
  pet: CompanionPetInstance | null,
  playerPos: THREE.Vector3,
  playerYaw: number,
  elapsed: number,
  delta: number
) {
  if (!pet) return;
  const hover = pet.spec.hoverY ?? 0;
  // Target spot slightly beside & behind player
  const offsetX = Math.cos(playerYaw) * 1.05 - Math.sin(playerYaw) * 0.75;
  const offsetZ = -Math.sin(playerYaw) * 1.05 - Math.cos(playerYaw) * 0.75;
  const tx = playerPos.x + offsetX;
  const tz = playerPos.z + offsetZ;
  const dx = tx - pet.group.position.x;
  const dz = tz - pet.group.position.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 7.5) {
    pet.group.position.set(tx, 0, tz);
  } else if (dist > 0.14) {
    const moveAlpha = 1 - Math.exp(-4.2 * delta);
    pet.group.position.x += dx * moveAlpha;
    pet.group.position.z += dz * moveAlpha;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - pet.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    pet.group.rotation.y += diff * Math.min(1, delta * 7);
  }

  if (hover > 0) {
    // Gentle bird hover beside shoulder
    pet.model.position.y = hover + Math.sin(elapsed * 4.8) * 0.12;
    pet.model.rotation.z = Math.sin(elapsed * 3.2) * 0.08;
  } else if (dist > 0.18) {
    // Cute trot bounce while following
    pet.model.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.09;
    pet.model.rotation.z = Math.sin(elapsed * 12) * 0.05;
  } else {
    // Calm breathing idle
    pet.model.position.y = Math.sin(elapsed * 2.4) * 0.015;
    pet.model.rotation.z = Math.sin(elapsed * 1.8) * 0.015;
  }
}
