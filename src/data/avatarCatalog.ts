import type {
  AvatarExpressionId,
  BangsStyleId,
  BeautyMarkId,
  BodyTattooId,
  BrowStyleId,
  CharacterAppearance,
  EyeStyleId,
  FaceTattooId,
  HairStyleId,
  HandPoseId,
  LashStyleId,
  MouthStyleId,
  NoseStyleId,
} from '../types/game';

export const EXTENDED_SKIN_TONES = [
  { id: 'porcelain', label: 'Porcelana', hex: '#FBE3D3' },
  { id: 'ivory', label: 'Claro cálido', hex: '#F2C9A8' },
  { id: 'peach', label: 'Melocotón', hex: '#EAC0A0' },
  { id: 'honey', label: 'Trigueño dorado', hex: '#DFAC82' },
  { id: 'sand', label: 'Arena', hex: '#D39C72' },
  { id: 'caramel', label: 'Bronceado suave', hex: '#C68B5F' },
  { id: 'amber', label: 'Ámbar', hex: '#B47950' },
  { id: 'deep', label: 'Moreno cálido', hex: '#9A6342' },
  { id: 'cocoa', label: 'Cacao', hex: '#7A4A2E' },
  { id: 'espresso', label: 'Ébano cálido', hex: '#5A3420' },
];

export const EXTENDED_HAIR_COLORS = [
  { id: 'obsidian', label: 'Negro natural', hex: '#1B1E28' },
  { id: 'espresso', label: 'Castaño oscuro', hex: '#463125' },
  { id: 'chestnut', label: 'Castaño miel', hex: '#7C5438' },
  { id: 'blonde', label: 'Rubio dorado', hex: '#C99F65' },
  { id: 'platinum', label: 'Platino', hex: '#EAE2D0' },
  { id: 'auburn', label: 'Cobrizo suave', hex: '#8A4331' },
  { id: 'cherry', label: 'Cereza', hex: '#9E2A3A' },
  { id: 'plum', label: 'Borgoña', hex: '#5D3551' },
  { id: 'sakura', label: 'Rosa Sakura', hex: '#F4A6BE' },
  { id: 'lavender', label: 'Lavanda', hex: '#A78BFA' },
  { id: 'sky', label: 'Azul cielo', hex: '#60A5FA' },
  { id: 'mint', label: 'Menta pastel', hex: '#5EEAD4' },
  { id: 'silver', label: 'Plata', hex: '#94A3B8' },
  { id: 'emerald', label: 'Esmeralda', hex: '#0F766E' },
];

export const EYE_COLOR_SWATCHES = [
  { id: 'espresso', label: 'Espresso', hex: '#4A2B18' },
  { id: 'honey', label: 'Miel', hex: '#A16207' },
  { id: 'amber', label: 'Ámbar dorado', hex: '#D97706' },
  { id: 'hazel', label: 'Avellana', hex: '#6B7030' },
  { id: 'emerald', label: 'Esmeralda', hex: '#059669' },
  { id: 'jade', label: 'Jade', hex: '#0B6E69' },
  { id: 'sky', label: 'Azul cielo', hex: '#0284C7' },
  { id: 'ocean', label: 'Zafiro', hex: '#1D4ED8' },
  { id: 'violet', label: 'Violeta', hex: '#7C3AED' },
  { id: 'sakura', label: 'Rosa Sakura', hex: '#EC4899' },
  { id: 'crimson', label: 'Rubí', hex: '#BE123C' },
  { id: 'silver', label: 'Plata', hex: '#64748B' },
  { id: 'obsidian', label: 'Azabache', hex: '#111827' },
  { id: 'hetero_mix', label: 'Turquesa', hex: '#06B6D4' },
];

export const LIP_COLOR_SWATCHES = [
  { id: 'rose', label: 'Rosa natural', hex: '#DE6C76' },
  { id: 'peach', label: 'Melocotón', hex: '#E08772' },
  { id: 'coral', label: 'Coral', hex: '#E05A4E' },
  { id: 'berry', label: 'Frambuesa', hex: '#B8335F' },
  { id: 'plum', label: 'Ciruela', hex: '#7E2E54' },
  { id: 'crimson', label: 'Rojo Siam', hex: '#B91C1C' },
  { id: 'nude', label: 'Nude cálido', hex: '#C48A78' },
  { id: 'pink', label: 'Kawaii Pink', hex: '#F472B6' },
  { id: 'mocha', label: 'Moka', hex: '#8C584C' },
  { id: 'clear', label: 'Brillo natural', hex: '#D98E8A' },
];

export const HAIR_STYLE_CATALOG: { id: HairStyleId; label: string; hint: string }[] = [
  { id: 'long_wave', label: 'Melena larga', hint: 'Ondas suaves' },
  { id: 'bob', label: 'Bob liso', hint: 'Moderno y limpio' },
  { id: 'ponytail', label: 'Coleta alta', hint: 'Fresca y joven' },
  { id: 'twin_tails', label: 'Coletas dobles', hint: 'Estilo Kawaii' },
  { id: 'bun', label: 'Moño alto', hint: 'Elegante' },
  { id: 'short_crop', label: 'Corte moderno', hint: 'Texturizado' },
  { id: 'spiky_kpop', label: 'Estilo K-Pop', hint: 'Capas con volumen' },
  { id: 'fade_part', label: 'Clásico raya', hint: 'Degradado limpio' },
];

export const BANGS_STYLE_CATALOG: { id: BangsStyleId; label: string }[] = [
  { id: 'none', label: 'Despejada' },
  { id: 'curtain', label: 'Cortina' },
  { id: 'wispy', label: 'Mechones' },
  { id: 'side', label: 'Lado' },
  { id: 'straight', label: 'Recto' },
];

export const EYE_STYLE_CATALOG: { id: EyeStyleId; label: string }[] = [
  { id: 'anime', label: 'Anime' },
  { id: 'sparkle', label: 'Brillantes' },
  { id: 'kawaii_star', label: 'Estrella' },
  { id: 'heart', label: 'Corazón' },
  { id: 'almond', label: 'Almendra' },
  { id: 'cat', label: 'Felinos' },
  { id: 'round', label: 'Redondos' },
  { id: 'sleepy', label: 'Soñador' },
];

export const LASH_STYLE_CATALOG: { id: LashStyleId; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'dramatic', label: 'Volumen' },
  { id: 'wispy', label: 'Kawaii' },
  { id: 'none', label: 'Ninguna' },
];

export const BROW_STYLE_CATALOG: { id: BrowStyleId; label: string }[] = [
  { id: 'soft', label: 'Suave' },
  { id: 'arched', label: 'Arqueada' },
  { id: 'straight', label: 'Recta' },
  { id: 'thick', label: 'Gruesa' },
  { id: 'curved', label: 'Curva' },
  { id: 'cute', label: 'Tierna' },
];

export const NOSE_STYLE_CATALOG: { id: NoseStyleId; label: string }[] = [
  { id: 'button', label: 'Botón' },
  { id: 'cute_dot', label: 'Puntito' },
  { id: 'slim', label: 'Fina' },
  { id: 'soft', label: 'Suave' },
];

export const MOUTH_STYLE_CATALOG: { id: MouthStyleId; label: string }[] = [
  { id: 'smile', label: 'Sonrisa' },
  { id: 'kawaii_cat', label: 'Gato :3' },
  { id: 'open_happy', label: 'Alegre' },
  { id: 'kiss', label: 'Beso' },
  { id: 'wink_tongue', label: 'Lengüita' },
  { id: 'soft_neutral', label: 'Calma' },
  { id: 'smirk', label: 'Coqueta' },
];

export const BEAUTY_MARK_CATALOG: { id: BeautyMarkId; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'under_eye', label: 'Bajo el ojo' },
  { id: 'left_cheek', label: 'Mejilla izq.' },
  { id: 'right_cheek', label: 'Mejilla der.' },
];

export const FACE_TATTOO_CATALOG: { id: FaceTattooId; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'heart', label: 'Corazón' },
  { id: 'star', label: 'Estrella' },
  { id: 'sakura', label: 'Sakura' },
  { id: 'butterfly', label: 'Mariposa' },
  { id: 'thai_sak_yant', label: 'Sak Yant' },
  { id: 'lightning', label: 'Rayo' },
  { id: 'teardrop', label: 'Lágrima' },
  { id: 'tribal', label: 'Tribal' },
];

export const BODY_TATTOO_CATALOG: { id: BodyTattooId; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'sak_yant_back', label: 'Sak Yant' },
  { id: 'sleeve_dragon', label: 'Manga Dragón' },
  { id: 'rose_arm', label: 'Rosa brazo' },
  { id: 'minimal_lines', label: 'Líneas mín.' },
  { id: 'lotus_chest', label: 'Loto pecho' },
];

export const EXPRESSION_CATALOG: { id: AvatarExpressionId; label: string; emoji: string }[] = [
  { id: 'normal', label: 'Natural', emoji: '😊' },
  { id: 'smile', label: 'Feliz', emoji: '😄' },
  { id: 'wink_left', label: 'Guiño Izq', emoji: '😉' },
  { id: 'wink_right', label: 'Guiño Der', emoji: '😜' },
  { id: 'kawaii', label: 'Kawaii', emoji: '🥰' },
  { id: 'kiss', label: 'Beso', emoji: '😘' },
  { id: 'surprised', label: 'Sorpresa', emoji: '😮' },
  { id: 'sleepy', label: 'Tierna', emoji: '😌' },
];

export const HAND_POSE_CATALOG: { id: HandPoseId; label: string; emoji: string }[] = [
  { id: 'none', label: 'Normal', emoji: '✋' },
  { id: 'peace', label: 'Paz', emoji: '✌️' },
  { id: 'heart', label: 'Corazón', emoji: '🫶' },
  { id: 'cheek', label: 'Mejilla', emoji: '🤗' },
  { id: 'wave', label: 'Saludo', emoji: '👋' },
];

export function randomizeAvatar(current: CharacterAppearance): CharacterAppearance {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    ...current,
    gender: pick(['female', 'male', 'neutral'] as const),
    skinColor: pick(EXTENDED_SKIN_TONES).hex,
    hairColor: pick(EXTENDED_HAIR_COLORS).hex,
    hairHighlightColor: Math.random() > 0.45 ? pick(EXTENDED_HAIR_COLORS).hex : undefined,
    hairStyle: pick(HAIR_STYLE_CATALOG).id,
    hairBangsStyle: pick(BANGS_STYLE_CATALOG).id,
    hairVolume: Number((0.92 + Math.random() * 0.24).toFixed(2)),
    hairStrandDensity: 4 + Math.floor(Math.random() * 8),
    heightScale: Number((0.92 + Math.random() * 0.16).toFixed(2)),
    bodyWidth: Number((0.88 + Math.random() * 0.28).toFixed(2)),
    shoulderWidth: Number((0.92 + Math.random() * 0.2).toFixed(2)),
    hipScale: Number((0.9 + Math.random() * 0.24).toFixed(2)),
    headScale: Number((0.94 + Math.random() * 0.14).toFixed(2)),
    eyeStyle: pick(EYE_STYLE_CATALOG).id,
    eyeColor: pick(EYE_COLOR_SWATCHES).hex,
    eyeSize: Number((0.88 + Math.random() * 0.28).toFixed(2)),
    browStyle: pick(BROW_STYLE_CATALOG).id,
    noseStyle: pick(NOSE_STYLE_CATALOG).id,
    mouthStyle: pick(MOUTH_STYLE_CATALOG).id,
    lipColor: pick(LIP_COLOR_SWATCHES).hex,
    blushIntensity: Number((0.3 + Math.random() * 0.65).toFixed(2)),
    freckles: Math.random() > 0.65,
    beautyMark: Math.random() > 0.55 ? pick(BEAUTY_MARK_CATALOG).id : 'none',
    faceTattoo: Math.random() > 0.6 ? pick(FACE_TATTOO_CATALOG).id : 'none',
    bodyTattoo: Math.random() > 0.55 ? pick(BODY_TATTOO_CATALOG).id : 'none',
    tattooColor: '#1E293B',
    tattooOpacity: 0.78,
    expression: pick(EXPRESSION_CATALOG).id,
    handPose: pick(HAND_POSE_CATALOG).id,
  };
}
