import { REAL_BANGKOK_STREETS } from './bangkokAtmosphere';

export type NpcSchedulePhase = 'morning' | 'lunch' | 'afternoon' | 'evening';

export interface NpcMemoryEntry {
  event: 'theft' | 'car_steal' | 'arrest' | 'wai' | 'gift' | 'chat' | 'tip';
  note: string;
  ts: number;
}

export interface NpcCommand {
  id: string;
  label: string;
  emoji: string;
  trustDelta: number;
  bahtCost?: number;
  memoryEvent?: NpcMemoryEntry['event'];
  replyLines: string[];
  moodAfter: string;
  worldAnim?: 'wai' | 'wave' | 'laugh' | 'flee';
}

export interface LivingNpcProfile {
  id: string;
  name: string;
  roleLabel: string;
  gender: 'female' | 'male';
  outfitId: string;
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  accessoryId: string;
  homePos: { x: number; z: number };
  scheduleWaypoints: Record<NpcSchedulePhase, { x: number; z: number; activity: string }>;
  defaultThought: string;
  afraidLine: string;
  commands: NpcCommand[];
}

export interface LivingNpcRuntime {
  profile: LivingNpcProfile;
  trust: number;
  mood: string;
  activity: string;
  thought: string;
  memory: NpcMemoryEntry[];
  afraidTimer: number;
  waitTimer: number;
  goal: { x: number; z: number };
  lastActionLabel?: string;
}

const { soi11X, soi13X, soi15X, soi19X, asokX, connectorZ } = REAL_BANGKOK_STREETS;

export const BANGKOK_LIVING_NPCS: LivingNpcProfile[] = [
  {
    id: 'npc_ploy',
    name: 'Ploy Chanthaburi',
    roleLabel: 'Barista · Krua Siam',
    gender: 'female',
    outfitId: 'out_crop_wide',
    hairColor: '#2d1c16',
    skinColor: '#e7bc97',
    eyeColor: '#3a2216',
    accessoryId: 'acc_none',
    homePos: { x: soi11X + 4.5, z: 6.5 },
    scheduleWaypoints: {
      morning: { x: soi11X + 5.2, z: 6.2, activity: 'Abriendo el café' },
      lunch: { x: soi11X + 2.8, z: 2.0, activity: 'Almorzando Pad Thai' },
      afternoon: { x: soi13X - 3.5, z: connectorZ + 2.5, activity: 'Buscando matcha fresco' },
      evening: { x: soi11X + 6.0, z: 8.2, activity: 'Paseo por Soi 11' },
    },
    defaultThought: '¡Hola! Si tienes hambre pasa por el café, te preparo un Cha Yen.',
    afraidLine: '¡Por favor no me metas en problemas con la policía!',
    commands: [
      {
        id: 'greet_wai',
        label: 'Saludar (Wai)',
        emoji: '🙏',
        trustDelta: 8,
        memoryEvent: 'wai',
        moodAfter: 'Alegre',
        worldAnim: 'wai',
        replyLines: ['Sawasdee kha, qué gusto verte.', '¡Gracias por el respeto! Hoy será un gran día.'],
      },
      {
        id: 'ask_cafe',
        label: 'Preguntar por el café',
        emoji: '☕',
        trustDelta: 4,
        memoryEvent: 'chat',
        moodAfter: 'Atenta',
        worldAnim: 'wave',
        replyLines: ['Hoy hay Tom Yum recién hecho y té helado tailandés.', '¡Pasa a Krua Siam, tengo mesa libre junto a la ventana!'],
      },
      {
        id: 'tip_tea',
        label: 'Regalar café (60 ฿)',
        emoji: '🧋',
        trustDelta: 14,
        bahtCost: 60,
        memoryEvent: 'gift',
        moodAfter: 'Encantada',
        worldAnim: 'laugh',
        replyLines: ['¡Ay, qué detalle tan lindo! Te recordaré siempre.', '¡Muchas gracias! Eres de mis clientes favoritos.'],
      },
      {
        id: 'gossip',
        label: 'Chismear del barrio',
        emoji: '💬',
        trustDelta: 6,
        memoryEvent: 'chat',
        moodAfter: 'Curiosa',
        worldAnim: 'wave',
        replyLines: ['Dicen que la policía anda patrullando más cerca de Asok hoy.', 'A esta hora en Terminal 21 siempre hay música en vivo.'],
      },
    ],
  },
  {
    id: 'npc_somchai',
    name: 'Somchai Rattana',
    roleLabel: 'Conductor de taxi · Soi 13',
    gender: 'male',
    outfitId: 'out_casual',
    hairColor: '#1f232c',
    skinColor: '#c9976f',
    eyeColor: '#231812',
    accessoryId: 'acc_cap',
    homePos: { x: soi13X - 4.2, z: 4.0 },
    scheduleWaypoints: {
      morning: { x: soi13X - 4.2, z: 5.5, activity: 'Esperando pasajeros' },
      lunch: { x: soi11X - 4.5, z: 0.5, activity: 'Descansando del tráfico' },
      afternoon: { x: soi15X - 4.0, z: connectorZ - 1.5, activity: 'Revisando el mapa' },
      evening: { x: soi19X - 5.5, z: 6.5, activity: 'Turno nocturno BTS Asok' },
    },
    defaultThought: 'Sukhumvit está movido hoy. Cuidado si tomas un auto sin permiso.',
    afraidLine: '¡Ey! ¡La policía te está buscando, mejor aléjate!',
    commands: [
      {
        id: 'greet_wai',
        label: 'Saludar con respeto',
        emoji: '🙏',
        trustDelta: 8,
        memoryEvent: 'wai',
        moodAfter: 'Amable',
        worldAnim: 'wai',
        replyLines: ['Sawasdee khrap, amigo.', 'Buen día por Bangkok, cuídate del calor.'],
      },
      {
        id: 'ask_traffic',
        label: 'Cómo está el tráfico',
        emoji: '🚕',
        trustDelta: 4,
        memoryEvent: 'chat',
        moodAfter: 'Conversador',
        worldAnim: 'wave',
        replyLines: ['En Asok siempre hay semáforos largos, mejor ve por el enlace interior.', 'Los taxis verdes y amarillos ya frenan cuando cruzas la calle.'],
      },
      {
        id: 'tip_driver',
        label: 'Dar propina (80 ฿)',
        emoji: '💵',
        trustDelta: 12,
        bahtCost: 80,
        memoryEvent: 'tip',
        moodAfter: 'Agradecido',
        worldAnim: 'laugh',
        replyLines: ['¡Khop khun khrap! Cuando necesites consejo aquí estoy.', 'Qué generoso eres, te voy a recomendar a todos.'],
      },
    ],
  },
  {
    id: 'npc_nok',
    name: 'Nok Siriporn',
    roleLabel: 'Diseñadora · Terminal 21',
    gender: 'female',
    outfitId: 'out_denim_street',
    hairColor: '#543528',
    skinColor: '#ebcaa9',
    eyeColor: '#442c1e',
    accessoryId: 'acc_sunglasses',
    homePos: { x: soi15X - 4.0, z: -2.0 },
    scheduleWaypoints: {
      morning: { x: soi15X - 3.5, z: -3.5, activity: 'Camino a la oficina' },
      lunch: { x: soi19X - 3.5, z: 2.0, activity: 'Comprando en Terminal 21' },
      afternoon: { x: asokX - 8.0, z: connectorZ + 2.0, activity: 'Reunión creativa' },
      evening: { x: soi13X + 4.0, z: 3.5, activity: 'Viendo escaparates' },
    },
    defaultThought: 'Me encantan las luces de Soi 19 al atardecer.',
    afraidLine: '¡Qué susto! No quiero problemas cerca de mí.',
    commands: [
      {
        id: 'compliment',
        label: 'Elogiar su estilo',
        emoji: '✨',
        trustDelta: 10,
        memoryEvent: 'chat',
        moodAfter: 'Feliz',
        worldAnim: 'laugh',
        replyLines: ['¡Aww gracias! Lo compré en una boutique cerca de Terminal 21.', 'Tú también tienes un look increíble hoy.'],
      },
      {
        id: 'ask_fashion',
        label: 'Pedir consejo de moda',
        emoji: '👗',
        trustDelta: 6,
        memoryEvent: 'chat',
        moodAfter: 'Inspirada',
        worldAnim: 'wave',
        replyLines: ['En el Estudio de personaje puedes esculpir tu rostro por puntos.', 'Combina tonos crema y mezclilla para el estilo de Bangkok.'],
      },
      {
        id: 'apologize',
        label: 'Pedir disculpas (Wai)',
        emoji: '🙏',
        trustDelta: 12,
        memoryEvent: 'wai',
        moodAfter: 'Tranquila',
        worldAnim: 'wai',
        replyLines: ['Está bien, todos cometemos errores. Pero pórtate bien.', 'Acepto tus disculpas, ojalá todo siga tranquilo.'],
      },
    ],
  },
  {
    id: 'npc_beam',
    name: 'Beam Kiat',
    roleLabel: 'Vendedor · Street Food',
    gender: 'male',
    outfitId: 'out_island',
    hairColor: '#25211f',
    skinColor: '#d9a478',
    eyeColor: '#2e1f18',
    accessoryId: 'acc_none',
    homePos: { x: soi11X - 4.0, z: connectorZ + 1.5 },
    scheduleWaypoints: {
      morning: { x: soi11X - 3.8, z: connectorZ + 2.5, activity: 'Preparando mangos dulces' },
      lunch: { x: soi13X - 3.5, z: -2.0, activity: 'Sirviendo brochetas' },
      afternoon: { x: soi11X - 3.2, z: 3.5, activity: 'Descansando bajo la sombra' },
      evening: { x: soi15X - 3.5, z: 6.0, activity: 'Mercado nocturno' },
    },
    defaultThought: '¡Mango con arroz glutinoso fresco! ¿Te provoca algo?',
    afraidLine: '¡Oye, calma! No quiero líos en mi puesto.',
    commands: [
      {
        id: 'buy_snack',
        label: 'Comprar snack (50 ฿)',
        emoji: '🥭',
        trustDelta: 12,
        bahtCost: 50,
        memoryEvent: 'gift',
        moodAfter: 'Contento',
        worldAnim: 'laugh',
        replyLines: ['¡Aquí tienes, dulce y fresco! Gracias por apoyar.', '¡El mejor mango de Sukhumvit, buen provecho!'],
      },
      {
        id: 'greet_wai',
        label: 'Saludar',
        emoji: '👋',
        trustDelta: 6,
        memoryEvent: 'wai',
        moodAfter: 'Amistoso',
        worldAnim: 'wai',
        replyLines: ['¡Qué tal! Hoy el barrio está lleno de vida.', '¡Bienvenido a Soi 11!'],
      },
    ],
  },
];

export function getSchedulePhase(lightingMood: 'day' | 'dusk' | 'night', elapsed: number): NpcSchedulePhase {
  if (lightingMood === 'night') return 'evening';
  if (lightingMood === 'dusk') return 'afternoon';
  return Math.sin(elapsed * 0.04) > 0 ? 'morning' : 'lunch';
}

export function createInitialNpcRuntimes(): LivingNpcRuntime[] {
  return BANGKOK_LIVING_NPCS.map((profile) => ({
    profile,
    trust: 48,
    mood: 'Tranquilo',
    activity: profile.scheduleWaypoints.morning.activity,
    thought: profile.defaultThought,
    memory: [],
    afraidTimer: 0,
    waitTimer: 2 + Math.random() * 4,
    goal: { ...profile.scheduleWaypoints.morning },
  }));
}

export function recordPlayerEventForNpcs(
  runtimes: LivingNpcRuntime[],
  event: NpcMemoryEntry['event'],
  note: string,
  nearPos?: { x: number; z: number }
) {
  const now = Date.now();
  runtimes.forEach((rt) => {
    rt.memory = [{ event, note, ts: now }, ...rt.memory].slice(0, 6);
    if (event === 'car_steal' || event === 'arrest' || event === 'theft') {
      rt.trust = Math.max(0, rt.trust - (event === 'car_steal' ? 16 : 12));
      rt.mood = 'Asustado';
      rt.thought = rt.profile.afraidLine;
      rt.afraidTimer = 14;
      if (nearPos) {
        const dx = rt.goal.x - nearPos.x;
        const dz = rt.goal.z - nearPos.z;
        const len = Math.max(1, Math.hypot(dx, dz));
        rt.goal = {
          x: Math.max(-44, Math.min(130, rt.goal.x + (dx / len) * 14)),
          z: Math.max(-34, Math.min(36, rt.goal.z + (dz / len) * 14)),
        };
      }
    } else if (event === 'wai' || event === 'gift' || event === 'tip') {
      rt.trust = Math.min(100, rt.trust + 8);
    }
  });
}

export function getNpcReputationHint(rt: LivingNpcRuntime): string {
  const lastBad = rt.memory.find((m) => m.event === 'car_steal' || m.event === 'arrest' || m.event === 'theft');
  if (lastBad) return `Recuerda: ${lastBad.note}`;
  const lastGood = rt.memory.find((m) => m.event === 'gift' || m.event === 'tip' || m.event === 'wai');
  if (lastGood) return `Recuerda: ${lastGood.note}`;
  return rt.activity;
}
