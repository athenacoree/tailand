export type GameLanguage = 'th' | 'es' | 'en' | 'ja';

export const LANGUAGE_OPTIONS: { code: GameLanguage; label: string; native: string }[] = [
  { code: 'th', label: 'ไทย', native: 'ภาษาไทย' },
  { code: 'es', label: 'Español', native: 'Español' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ja', label: '日本語', native: '日本語' },
];

const copy: Record<GameLanguage, Record<string, string>> = {
  th: {
    welcome: 'ยินดีต้อนรับสู่ Sawasdee Life', eyebrow: 'เครื่องจำลองชีวิต 3 มิติในประเทศไทย',
    intro: 'สร้างชีวิตของคุณในประเทศไทย สำรวจเมือง พบปะผู้คน และออกแบบตัวละครในแบบของคุณ',
    featureCity: 'สำรวจประเทศไทย', featureCityDesc: 'เดินทางผ่านเมือง ย่านต่าง ๆ ตลาด และสถานที่สำคัญ',
    featureLife: 'สร้างเรื่องราวของคุณ', featureLifeDesc: 'เลือกบ้าน งาน กิจกรรม และเส้นทางชีวิตของคุณ',
    featureAvatar: 'ตัวละครของคุณ', featureAvatarDesc: 'ปรับแต่งรูปลักษณ์และรายละเอียดของตัวละคร 3 มิติ',
    gallery: 'ภาพบรรยากาศเกม', imageSlot: 'พื้นที่สำหรับภาพเกมของคุณ', imageSlot2: 'เพิ่มภาพเมืองหรือสถานที่', imageSlot3: 'เพิ่มภาพตัวละครหรือกิจกรรม',
    offlineTitle: 'เล่นได้โดยไม่ต้องมีเซิร์ฟเวอร์กลาง', offlineDesc: 'ข้อมูลการเล่นและการตั้งค่าถูกเก็บไว้ในอุปกรณ์ของคุณ เกมไม่จำเป็นต้องเชื่อมต่อเซิร์ฟเวอร์กลางเพื่อเริ่มเล่น',
    begin: 'เริ่มสร้างตัวละคร', language: 'ภาษา', creator: 'สร้างตัวละครและบัญชีผู้เล่น',
    customize: 'ปรับแต่งตัวละคร 3 มิติของคุณ', customizeDesc: 'ปรับแต่งรูปร่าง ใบหน้า ทรงผม รอยสัก และสีหน้าได้ตามต้องการ',
    back: 'กลับไปหน้าต้อนรับ', body: 'ร่างกาย', face: 'ใบหน้า', playerData: 'ข้อมูลผู้เล่น',
    playerName: 'ชื่อในเกม *', username: 'ชื่อผู้ใช้ (@)', age: 'อายุ', email: 'อีเมล (ไม่บังคับ เก็บไว้ในอุปกรณ์นี้เท่านั้น)',
    enter: 'เข้าสู่ Sawasdee Life', nameError: 'กรุณากรอกชื่อตัวละครอย่างน้อย 2 ตัวอักษร',
    localNote: 'บันทึกในอุปกรณ์นี้ · ไม่ต้องใช้เซิร์ฟเวอร์กลาง', studio: 'สตูดิโอตัวละคร',
    pixelTitle: 'วาดลวดลายบนใบหน้า', pixelDesc: 'เลือกช่องตารางแล้วระบายสีเพื่อเพิ่มรายละเอียดลงบนพื้นผิวใบหน้าของตัวละคร',
    color: 'สี', opacity: 'ความทึบ', brush: 'ขนาดช่อง', clear: 'ล้างลวดลาย', grid: 'ตารางพิกเซล 32 × 32',
  },
  es: {
    welcome: 'Bienvenido a Sawasdee Life', eyebrow: 'Simulador de vida 3D ambientado en Tailandia',
    intro: 'Construye tu propia vida en Tailandia. Explora ciudades, conoce lugares y diseña un personaje a tu manera.',
    featureCity: 'Explora Tailandia', featureCityDesc: 'Recorre ciudades, barrios, mercados y lugares emblemáticos.',
    featureLife: 'Crea tu historia', featureLifeDesc: 'Elige hogar, trabajo, actividades y tu propio camino.',
    featureAvatar: 'Tu personaje', featureAvatarDesc: 'Personaliza el aspecto y los detalles de tu personaje 3D.',
    gallery: 'Así se vive el juego', imageSlot: 'Espacio reservado para una imagen del juego', imageSlot2: 'Añade una imagen de la ciudad o sus lugares', imageSlot3: 'Añade una imagen de personajes o actividades',
    offlineTitle: 'Juega sin servidor central', offlineDesc: 'La partida y los ajustes se guardan en tu dispositivo. No necesitas conectarte a un servidor central para empezar a jugar.',
    begin: 'Comenzar a crear personaje', language: 'Idioma', creator: 'Crea tu personaje y perfil',
    customize: 'Personaliza tu personaje 3D', customizeDesc: 'Ajusta el cuerpo, rostro, cabello, tatuajes y expresiones.',
    back: 'Volver a bienvenida', body: 'Cuerpo', face: 'Rostro', playerData: 'Datos del jugador',
    playerName: 'Nombre en el juego *', username: 'Usuario (@)', age: 'Edad', email: 'Correo (opcional, solo se guarda en este dispositivo)',
    enter: 'Entrar a Sawasdee Life', nameError: 'Escribe un nombre de al menos 2 letras para tu personaje.',
    localNote: 'Guardado en este dispositivo · Sin servidor central', studio: 'Estudio de personaje',
    pixelTitle: 'Pintura de píxeles faciales', pixelDesc: 'Selecciona celdas de la cuadrícula y píntalas para añadir detalles a la textura facial del personaje.',
    color: 'Color', opacity: 'Opacidad', brush: 'Tamaño de celda', clear: 'Borrar pintura', grid: 'Cuadrícula de píxeles 32 × 32',
  },
  en: {
    welcome: 'Welcome to Sawasdee Life', eyebrow: 'A 3D life simulator set in Thailand',
    intro: 'Build your own life in Thailand. Explore cities, discover places, and design a character that feels like yours.',
    featureCity: 'Explore Thailand', featureCityDesc: 'Travel through cities, neighborhoods, markets, and landmarks.',
    featureLife: 'Create your story', featureLifeDesc: 'Choose a home, a career, activities, and your own path.',
    featureAvatar: 'Your character', featureAvatarDesc: 'Customize the look and details of your 3D character.',
    gallery: 'A glimpse of the game', imageSlot: 'Reserved space for a game screenshot', imageSlot2: 'Add a city or location screenshot', imageSlot3: 'Add a character or activity screenshot',
    offlineTitle: 'Play without a central server', offlineDesc: 'Your save and settings stay on your device. You do not need a central server connection to start playing.',
    begin: 'Start character creation', language: 'Language', creator: 'Create your character and player profile',
    customize: 'Customize your 3D character', customizeDesc: 'Adjust the body, face, hair, tattoos, and expressions.',
    back: 'Back to welcome', body: 'Body', face: 'Face', playerData: 'Player details',
    playerName: 'In-game name *', username: 'Username (@)', age: 'Age', email: 'Email (optional, stored only on this device)',
    enter: 'Enter Sawasdee Life', nameError: 'Enter a character name with at least 2 letters.',
    localNote: 'Saved on this device · No central server', studio: 'Character studio',
    pixelTitle: 'Face pixel painting', pixelDesc: 'Select grid cells and paint them to add details to your character’s face texture.',
    color: 'Color', opacity: 'Opacity', brush: 'Cell size', clear: 'Clear painting', grid: '32 × 32 pixel grid',
  },
  ja: {
    welcome: 'Sawasdee Life へようこそ', eyebrow: 'タイを舞台にした3Dライフシミュレーター',
    intro: 'タイで自分だけの人生を始めましょう。街を探索し、場所を訪れ、自分らしいキャラクターを作成できます。',
    featureCity: 'タイを探索', featureCityDesc: '都市、街並み、市場、名所を巡りましょう。',
    featureLife: '自分の物語を作る', featureLifeDesc: '住まい、仕事、アクティビティ、人生の道を選びましょう。',
    featureAvatar: 'あなたのキャラクター', featureAvatarDesc: '3Dキャラクターの外見や細部をカスタマイズ。',
    gallery: 'ゲームの世界を少しだけ紹介', imageSlot: 'ゲーム画像を配置するスペース', imageSlot2: '街や場所の画像を追加', imageSlot3: 'キャラクターや活動の画像を追加',
    offlineTitle: '中央サーバーなしでプレイ', offlineDesc: 'セーブデータと設定はお使いの端末に保存されます。プレイ開始に中央サーバーへの接続は必要ありません。',
    begin: 'キャラクター作成を始める', language: '言語', creator: 'キャラクターとプレイヤープロフィールを作成',
    customize: '3Dキャラクターをカスタマイズ', customizeDesc: '体型、顔、髪型、タトゥー、表情を調整できます。',
    back: 'ウェルカム画面に戻る', body: '全身', face: '顔', playerData: 'プレイヤー情報',
    playerName: 'ゲーム内の名前 *', username: 'ユーザー名 (@)', age: '年齢', email: 'メール（任意・この端末内だけに保存）',
    enter: 'Sawasdee Life を始める', nameError: 'キャラクター名を2文字以上入力してください。',
    localNote: 'この端末に保存 · 中央サーバー不要', studio: 'キャラクタースタジオ',
    pixelTitle: '顔のピクセルペイント', pixelDesc: 'グリッドのセルを選んで色を塗り、キャラクターの顔テクスチャに細部を追加します。',
    color: '色', opacity: '不透明度', brush: 'セルサイズ', clear: 'ペイントを消去', grid: '32 × 32 ピクセルグリッド',
  },
};

export function translate(language: GameLanguage, key: string): string {
  return copy[language][key] ?? copy.en[key] ?? key;
}

export function readInitialLanguage(): GameLanguage {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get('lang');
  if (fromUrl === 'th' || fromUrl === 'es' || fromUrl === 'en' || fromUrl === 'ja') return fromUrl;
  try {
    const saved = window.localStorage.getItem('sawasdee_language_v1');
    if (saved === 'th' || saved === 'es' || saved === 'en' || saved === 'ja') return saved;
  } catch { /* local storage can be unavailable */ }
  return 'th';
}

export function persistLanguage(language: GameLanguage): void {
  try { window.localStorage.setItem('sawasdee_language_v1', language); } catch { /* local-only preference */ }
  const url = new URL(window.location.href);
  url.searchParams.set('lang', language);
  window.history.replaceState({}, '', url.toString());
  document.documentElement.lang = language;
}
