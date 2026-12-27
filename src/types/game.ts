export type TabId = 'world' | 'home' | 'career' | 'social';

export type DockPosition = 'bottom' | 'top' | 'left' | 'right';

export type SeasonKind = 'sunny' | 'monsoon' | 'cool' | 'songkran' | 'lantern';

export type GenderOption = 'female' | 'male' | 'neutral';

export type HairStyleId =
  | 'bob'
  | 'long_wave'
  | 'ponytail'
  | 'bun'
  | 'short_crop'
  | 'fade_part'
  | 'twin_tails'
  | 'spiky_kpop';

export type BangsStyleId = 'none' | 'curtain' | 'straight' | 'side' | 'wispy';

export type EyeStyleId =
  | 'anime'
  | 'almond'
  | 'sparkle'
  | 'sleepy'
  | 'cat'
  | 'round'
  | 'kawaii_star'
  | 'heart';

export type LashStyleId = 'natural' | 'dramatic' | 'wispy' | 'none';

export type BrowStyleId = 'soft' | 'arched' | 'straight' | 'thick' | 'curved' | 'cute';

export type NoseStyleId = 'button' | 'slim' | 'cute_dot' | 'soft';

export type MouthStyleId =
  | 'smile'
  | 'kawaii_cat'
  | 'kiss'
  | 'open_happy'
  | 'soft_neutral'
  | 'smirk'
  | 'wink_tongue';

export type BeautyMarkId = 'none' | 'left_cheek' | 'right_cheek' | 'under_eye';

export type FaceTattooId =
  | 'none'
  | 'heart'
  | 'star'
  | 'sakura'
  | 'butterfly'
  | 'thai_sak_yant'
  | 'lightning'
  | 'teardrop'
  | 'tribal';

export type BodyTattooId =
  | 'none'
  | 'sak_yant_back'
  | 'sleeve_dragon'
  | 'rose_arm'
  | 'minimal_lines'
  | 'lotus_chest';

export type AvatarExpressionId =
  | 'normal'
  | 'smile'
  | 'wink_left'
  | 'wink_right'
  | 'kawaii'
  | 'surprised'
  | 'kiss'
  | 'sleepy';

export type HandPoseId = 'none' | 'peace' | 'heart' | 'cheek' | 'wave';

export type CityBuildingId =
  | 'house'
  | 'house_teak'
  | 'house_villa'
  | 'house_shophouse'
  | 'condo'
  | 'temple'
  | 'shrine'
  | 'government'
  | 'university'
  | 'market'
  | 'cafe'
  | 'muaythai'
  | 'spa'
  | 'office'
  | 'hospital'
  | 'plaza'
  | 'police'
  | 'boutique'
  | 'park'
  | 'bank'
  | 'restaurant';

export type RegionId =
  | 'bangkok_riverside'
  | 'bangkok_sukhumvit'
  | 'bangkok_yaowarat'
  | 'chiang_mai'
  | 'phuket'
  | 'krabi'
  | 'samui';

export interface CharacterAppearance {
  gender: GenderOption;
  skinColor: string;
  hairColor: string;
  hairStyle?: HairStyleId;
  outfitId: string;
  accessoryId: string;

  // Body proportions (applied to both real humanoid GLB bones and procedural character)
  heightScale?: number; // 0.85 - 1.18
  bodyWidth?: number; // 0.80 - 1.28 (grosor torso)
  abdomenScale?: number; // 0.72 - 1.40 (cintura/abdomen)
  bustScale?: number; // 0.75 - 1.45 (pecho/busto)
  shoulderWidth?: number; // 0.85 - 1.25
  hipScale?: number; // 0.85 - 1.38
  gluteScale?: number; // 0.78 - 1.48 (glúteos)
  thighScale?: number; // 0.78 - 1.38 (muslos)
  headScale?: number; // 0.86 - 1.18
  legLength?: number; // 0.88 - 1.16
  armThickness?: number; // 0.82 - 1.28

  // Detailed hair (strand-by-strand feel)
  hairHighlightColor?: string;
  hairBangsStyle?: BangsStyleId;
  hairVolume?: number; // 0.82 - 1.28
  hairStrandDensity?: number; // 2 - 12 sculpted micro-strands
  hairOffsetY?: number; // -0.04 to +0.05

  // Detailed eyes
  eyeStyle?: EyeStyleId;
  eyeColor?: string;
  eyeSize?: number; // 0.72 - 1.35
  eyeSpacing?: number; // -18 to +18
  eyeOffsetY?: number; // -18 to +18
  eyeTilt?: number; // -0.30 to +0.30
  pupilSize?: number; // 0.65 - 1.35
  lashStyle?: LashStyleId;
  eyeshadowColor?: string;
  eyelinerIntensity?: number; // 0 - 1

  // Brows
  browStyle?: BrowStyleId;
  browColor?: string;
  browThickness?: number; // 4 - 14
  browOffsetY?: number; // -18 to +18
  browTilt?: number; // -0.35 to +0.35

  // Nose, mouth, cheeks & marks
  noseStyle?: NoseStyleId;
  noseSize?: number; // 0.65 - 1.40
  noseOffsetY?: number; // -16 to +16
  mouthStyle?: MouthStyleId;
  lipColor?: string;
  mouthSize?: number; // 0.70 - 1.35
  mouthOffsetY?: number; // -16 to +16
  blushIntensity?: number; // 0 - 1
  blushColor?: string;
  freckles?: boolean;
  beautyMark?: BeautyMarkId;

  // Tattoos
  faceTattoo?: FaceTattooId;
  bodyTattoo?: BodyTattooId;
  tattooColor?: string;
  tattooOpacity?: number; // 0.25 - 1.0

  // High-res user-painted face & body pixel canvases (up to 64x64 sparse JSON)
  facePixelPaint?: string;
  facePixelDepth?: number; // 0 = flat paint, up to 0.025 world units of raised pixel relief
  bodyPixelPaint?: string;
  bodyPixelBackPaint?: string;

  // Ultra-detailed point-based 3D face sculpting (normalized rest-pose coordinates)
  faceSculptPoints?: FaceSculptPoint[];
  faceGloss?: number; // 0 - 1
  faceSharpness?: number; // 0 - 1

  // Muscular definition sliders (0 - 1)
  muscleDefinition?: number;
  absMuscle?: number;
  shoulderMuscle?: number;
  legMuscle?: number;

  // Companion pet equipped in city/home
  petId?: string;

  // Live expression & kawaii hand pose
  expression?: AvatarExpressionId;
  handPose?: HandPoseId;
}

export type FaceRegionId =
  | 'all'
  | 'nose'
  | 'eyes'
  | 'mouth'
  | 'cheeks'
  | 'jaw'
  | 'brows'
  | 'forehead'
  | 'skin'
  | 'muscles';

export interface FaceSculptPoint {
  id: string;
  region: FaceRegionId;
  label: string;
  /** Normalized rest-pose vertex coordinates (same vRestNorm space used by the shader) */
  nx: number;
  ny: number;
  nz: number;
  /** Radius of influence in normalized coordinates (0.02 - 0.16) */
  radius: number;
  /** Local displacement / pull / stretch in X, Y, Z (-1.0 to +1.0) */
  dx: number;
  dy: number;
  dz: number;
  /** Radial inflate (+) or shrink (-) (-1.0 to +1.0) */
  inflate: number;
  /** Optional localized color tint & blend strength (0 - 1) */
  color: string;
  colorStrength: number;
  /** Surface gloss / shine boost (0 - 1) */
  gloss: number;
  /** Edge contrast / sharpness boost (0 - 1) */
  sharpness: number;
}

export interface OutfitItem {
  id: string;
  name: string;
  style: string;
  price: number;
  shirtHex: string;
  pantsHex: string;
  trimHex: string;
  reputationGain: number;
  description: string;
}

export interface AccessoryItem {
  id: string;
  name: string;
  kind: 'none' | 'hat' | 'glasses' | 'bag' | 'scarf' | 'garland';
  colorHex: string;
  price: number;
  sanukBonus: number;
  reputationBonus: number;
  description: string;
}

export interface SocialClassInfo {
  id: string;
  label: string;
  minScore: number;
  description: string;
  badgeColor: string;
}

export interface ShortCourse {
  id: string;
  title: string;
  institution: string;
  cost: number;
  energyCost: number;
  reputationGain: number;
  sanukGain: number;
  perkLabel: string;
}

export interface CityBuildingMeta {
  id: CityBuildingId;
  name: string;
  shortLabel: string;
  districtNote: string;
  description: string;
  position: { x: number; z: number };
  footprint: { w: number; d: number; h: number };
  actionTarget:
    | 'overview'
    | 'housing'
    | 'temple'
    | 'shrine'
    | 'government'
    | 'education'
    | 'market'
    | 'cafe'
    | 'muaythai'
    | 'spa'
    | 'jobs'
    | 'hospital'
    | 'plaza'
    | 'police'
    | 'wardrobe'
    | 'social'
    | 'enter_park'
    | 'bank'
    | 'enter_restaurant'
    | 'enter_university';
}

export type ParkSpotId =
  | 'fountain'
  | 'skate_plaza'
  | 'tea_stall'
  | 'mango_stall'
  | 'flower_stall'
  | 'souvenir_stall'
  | 'stage'
  | 'playground'
  | 'pavilion'
  | 'fairground_gate'
  | 'exit_gate';

export interface ParkSpotMeta {
  id: ParkSpotId;
  name: string;
  shortLabel: string;
  category: 'atraccion' | 'puesto' | 'agua' | 'cultura' | 'deporte' | 'portal' | 'salida';
  description: string;
  actionLabel: string;
  cost: number;
  energy?: number;
  health?: number;
  sanuk?: number;
  karma?: number;
  reputation?: number;
  position: { x: number; z: number };
  footprint: { w: number; d: number; h: number };
}

export type FairgroundSpotId = 'ferris' | 'carousel' | 'boat_lake' | 'ticket_booth' | 'back_to_park';

export interface FairgroundSpotMeta {
  id: FairgroundSpotId;
  name: string;
  shortLabel: string;
  category: 'juego' | 'agua' | 'info' | 'salida';
  description: string;
  actionLabel: string;
  cost: number;
  energy?: number;
  health?: number;
  sanuk?: number;
  karma?: number;
  reputation?: number;
  position: { x: number; z: number };
  footprint: { w: number; d: number; h: number };
}

export interface RegionInfo {
  id: RegionId;
  name: string;
  zoneLabel: string;
  description: string;
  landmark: string;
  airportCode: string;
  imageUrl: string;
  costMultiplier: number;
  incomeMultiplier: number;
  accentTone: 'jade' | 'gold' | 'ocean' | 'lantern';
  localTransport: {
    name: string;
    cost: number;
    timeHint: string;
  }[];
  travelCostFromCapital: number;
}

export interface AirportHub {
  code: string;
  name: string;
  terminalInfo: string;
  regionId: RegionId | null;
  country: string;
  isDomestic: boolean;
  coords: { x: number; y: number };
  railLink?: string;
  dutyFreeSpecialty: string;
  flightMinutesBase: number;
}

export interface FlightRoute {
  id: string;
  from: string;
  to: string;
  airline: string;
  flightCode: string;
  price: number;
  durationLabel: string;
  durationSec: number;
  terminal: string;
  gate: string;
  aircraft: string;
  isInternational: boolean;
  sanukGain: number;
  reputationGain: number;
  energyCost: number;
}

export interface DutyFreeItem {
  id: string;
  name: string;
  originCode: string;
  price: number;
  effectLabel: string;
  sanuk: number;
  karma: number;
  reputation: number;
  resellValue: number;
}

export interface CourierJob {
  id: string;
  title: string;
  routeFrom: string;
  routeTo: string;
  cargo: string;
  payout: number;
  cost: number;
  energyCost: number;
  minReputation: number;
}

export interface JobInfo {
  id: string;
  title: string;
  sector: string;
  dailyPay: number;
  energyCost: number;
  sanukDelta: number;
  reputationGain: number;
  requiredDegreeId?: string;
  requiredReputation?: number;
  requiresWorkPermit?: boolean;
  locationHint: string;
}

export interface DegreeInfo {
  id: string;
  title: string;
  institution: string;
  tuition: number;
  daysRequired: number;
  unlocksHint: string;
}

export interface BusinessInfo {
  id: string;
  name: string;
  districtHint: string;
  cost: number;
  dailyIncome: number;
  reputationGain: number;
  category: string;
}

export interface FoodItem {
  id: string;
  name: string;
  origin: string;
  price: number;
  energy: number;
  health: number;
  sanuk: number;
  note: string;
}

export interface AssetItem {
  id: string;
  kind: 'property' | 'vehicle';
  name: string;
  locationHint: string;
  price: number;
  reputationGain: number;
  dailyBonusLabel: string;
  sanukDaily?: number;
  energyBonus?: number;
  passiveIncome?: number;
}

export interface TempleOffering {
  id: string;
  name: string;
  cost: number;
  karma: number;
  sanuk: number;
  reputation: number;
  description: string;
}

export interface HustleOption {
  id: string;
  title: string;
  description: string;
  rewardMin: number;
  rewardMax: number;
  fineAmount: number;
  riskChance: number;
  energyCost: number;
  karmaPenalty: number;
}

export interface ContactPerson {
  id: string;
  name: string;
  role: 'familia' | 'amistad' | 'pareja' | 'mentor';
  city: string;
  affinity: number;
  note: string;
  sendsRemittance?: boolean;
}

export interface LifeEventChoice {
  label: string;
  outcomeText: string;
  baht?: number;
  health?: number;
  energy?: number;
  sanuk?: number;
  karma?: number;
  reputation?: number;
}

export interface LifeEventCard {
  id: string;
  title: string;
  kicker: string;
  description: string;
  season?: SeasonKind;
  choices: LifeEventChoice[];
}

export interface ActiveFlight {
  route: FlightRoute;
  startedAt: number;
  durationMs: number;
  seat: string;
  boardingCode: string;
}

export interface LogEntry {
  id: string;
  day: number;
  text: string;
  deltaLabel?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'gold';
}

export interface Stats {
  health: number;
  energy: number;
  sanuk: number;
  karma: number;
  reputation: number;
}

export interface CharacterProfile {
  name: string;
  age: number;
  username?: string;
  email?: string;
  hometown: RegionId;
  address: string;
  backgroundTitle: string;
  passportStamps: string[];
  hasWorkPermit: boolean;
  hasHealthInsurance: boolean;
  familySender: string;
  familySenderCity: string;
}

export interface DockPreferences {
  position: DockPosition;
  tabOrder: TabId[];
  quickActionId: 'eat' | 'wai' | 'work' | 'nextDay';
  compactLabels: boolean;
}

export interface LifeNeeds {
  hunger: number;
  sleep: number;
  fatigue: number;
  motivation: number;
}

export interface GameState {
  version: number;
  createdAt: number;
  day: number;
  monthIndex: number;
  hour: number;
  baht: number;
  savingsBaht: number;
  stats: Stats;
  needs: LifeNeeds;
  profile: CharacterProfile;
  appearance: CharacterAppearance;
  ownedOutfitIds: string[];
  ownedAccessoryIds: string[];
  completedCourseIds: string[];
  currentRegion: RegionId;
  currentAirport: string;
  currentJobId: string | null;
  studyingDegreeId: string | null;
  studyProgressDays: number;
  completedDegrees: string[];
  ownedBusinessIds: string[];
  ownedAssetIds: string[];
  inventoryIds: string[];
  contacts: ContactPerson[];
  partnerId: string | null;
  adoptedCount: number;
  lastRemittanceAt: number;
  remittanceAmount: number;
  remittanceIntervalSec: number;
  legalCooldownDays: number;
  daysWorkedToday: number;
  ateToday: number;
  pendingEvent: LifeEventCard | null;
  activeFlight: ActiveFlight | null;
  lastCourierDay: number;
  logs: LogEntry[];
  dockPrefs: DockPreferences;
}

export interface LifeBackgroundOption {
  id: string;
  title: string;
  description: string;
  startingBaht: number;
  startingRegion: RegionId;
  startingJobId: string | null;
  stats: Stats;
  remittanceAmount: number;
}
