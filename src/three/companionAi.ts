export type CompanionActivity =
  | 'walk'
  | 'cafe'
  | 'admire_neon'
  | 'wave'
  | 'stretch'
  | 'wait_player';

export type CompanionActionId =
  | 'chat'
  | 'joke'
  | 'compliment'
  | 'gift'
  | 'apologize'
  | 'hug'
  | 'kiss'
  | 'intimacy'
  | 'marry'
  | 'betray';

export interface CompanionActionDef {
  id: CompanionActionId;
  label: string;
  emoji: string;
  minTrust: number; // Earned trust required! (0 = always unlocked)
  trustDelta: number;
  sanukDelta: number;
  costBaht?: number;
  moodResult: string;
  replyLines: string[];
  worldAnim: 'chat' | 'wai' | 'hug' | 'kiss' | 'intimacy' | 'marry' | 'betray';
}

export const COMPANION_ACTIONS: CompanionActionDef[] = [
  {
    id: 'chat',
    label: 'Charlar sobre Bangkok',
    emoji: '💬',
    minTrust: 0,
    trustDelta: 8,
    sanukDelta: 6,
    moodResult: 'Conversando',
    replyLines: [
      'Me encanta cómo brillan los faroles hoy.',
      '¿Probamos un Cha Yen frío más tarde?',
      'Estoy buscando un nuevo trabajo cerca de Siam.',
    ],
    worldAnim: 'chat',
  },
  {
    id: 'joke',
    label: 'Contar una broma',
    emoji: '😄',
    minTrust: 0,
    trustDelta: 10,
    sanukDelta: 9,
    moodResult: 'Alegre',
    replyLines: [
      '¡Jajaja! No me esperaba eso.',
      'Siempre sabes cómo hacerme reír.',
    ],
    worldAnim: 'chat',
  },
  {
    id: 'compliment',
    label: 'Dar un cumplido sincero',
    emoji: '✨',
    minTrust: 12,
    trustDelta: 12,
    sanukDelta: 10,
    moodResult: 'Sonrojado/a',
    replyLines: [
      'Qué lindo detalle decirme eso…',
      'Gracias, hoy me siento muy bien contigo.',
    ],
    worldAnim: 'chat',
  },
  {
    id: 'gift',
    label: 'Regalar flores · 250 ฿',
    emoji: '💐',
    minTrust: 0,
    trustDelta: 16,
    sanukDelta: 12,
    costBaht: 250,
    moodResult: 'Encantado/a',
    replyLines: [
      '¡Me encantan las flores de loto! Gracias.',
      'Nunca olvidaré este gesto.',
    ],
    worldAnim: 'hug',
  },
  {
    id: 'apologize',
    label: 'Pedir perdón (Wai)',
    emoji: '🙏',
    minTrust: 0,
    trustDelta: 15,
    sanukDelta: 4,
    moodResult: 'Tranquilo',
    replyLines: [
      'Aprecio tu respeto. Todo está bien entre nosotros.',
      'Gracias por el wai tan sincero.',
    ],
    worldAnim: 'wai',
  },
  {
    id: 'hug',
    label: 'Abrazar',
    emoji: '🤗',
    minTrust: 28,
    trustDelta: 14,
    sanukDelta: 12,
    moodResult: 'Cariñoso/a',
    replyLines: [
      'Este abrazo me hacía falta.',
      'Qué calidez estar aquí contigo.',
    ],
    worldAnim: 'hug',
  },
  {
    id: 'kiss',
    label: 'Dar un beso',
    emoji: '💋',
    minTrust: 45,
    trustDelta: 16,
    sanukDelta: 18,
    moodResult: 'Enamorado/a',
    replyLines: [
      'Esperaba este momento contigo…',
      'Mi corazón va a mil ahora mismo.',
    ],
    worldAnim: 'kiss',
  },
  {
    id: 'intimacy',
    label: 'Momento íntimo',
    emoji: '🕯️',
    minTrust: 68,
    trustDelta: 18,
    sanukDelta: 24,
    moodResult: 'Radiante',
    replyLines: [
      'Qué noche tan especial y cercana.',
      'Contigo todo se siente mágico.',
    ],
    worldAnim: 'intimacy',
  },
  {
    id: 'marry',
    label: 'Proponer boda wai',
    emoji: '💍',
    minTrust: 85,
    trustDelta: 20,
    sanukDelta: 30,
    moodResult: 'Prometidos',
    replyLines: [
      '¡Sí, quiero compartir mi vida contigo en Tailandia!',
      '¡Es el día más feliz de mi vida!',
    ],
    worldAnim: 'marry',
  },
  {
    id: 'betray',
    label: 'Traicionar confianza',
    emoji: '💔',
    minTrust: 0,
    trustDelta: -28,
    sanukDelta: -12,
    moodResult: 'Dolido/a',
    replyLines: [
      '¿Cómo pudiste hacerme esto…?',
      'Necesito tiempo lejos de ti.',
    ],
    worldAnim: 'betray',
  },
];

export function getRelationshipTier(trust: number): string {
  if (trust >= 90) return 'Prometidos';
  if (trust >= 70) return 'Pareja';
  if (trust >= 48) return 'Cercano';
  if (trust >= 26) return 'Amistad';
  if (trust >= 10) return 'Conocido';
  return 'Desconocido';
}

export const COMPANION_WAYPOINTS: { x: number; z: number; activity: CompanionActivity; thought: string; icon: string }[] = [
  { x: -2.4, z: -2.5, activity: 'cafe', thought: 'Qué rico huele a café helado…', icon: '☕' },
  { x: 2.2, z: -6.5, activity: 'admire_neon', thought: 'Me encantan estas luces de Bangkok', icon: '✨' },
  { x: -1.8, z: -11.5, activity: 'stretch', thought: 'Un día perfecto para pasear', icon: '🌿' },
  { x: 2.6, z: 0.5, activity: 'wave', thought: '¡Oye! Ven a saludar', icon: '😊' },
];
