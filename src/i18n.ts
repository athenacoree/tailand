export type GameLanguage = 'th' | 'es' | 'en' | 'ja';

export const LANGUAGE_OPTIONS: { code: GameLanguage; label: string; native: string }[] = [
  { code: 'th', label: 'ไทย', native: 'ภาษาไทย' },
  { code: 'es', label: 'Español', native: 'Español' },
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ja', label: '日本語', native: '日本語' },
];

const copy: Record<GameLanguage, Record<string, string>> = {
  th: {
    previewUnavailable: 'ไม่สามารถแสดงตัวอย่าง 3 มิติในเบราว์เซอร์นี้ได้', dragToRotate: 'ลากเพื่อหมุน 360°', tagline: 'โลกจำลองที่เล่นแบบออฟไลน์', imageWord: 'ภาพ', placeholderWord: 'พื้นที่ตัวอย่าง', pixelWord: 'พิกเซล', welcome: 'ยินดีต้อนรับสู่ Sawasdee Life', eyebrow: 'เครื่องจำลองชีวิต 3 มิติในประเทศไทย',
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
    color: 'สี', opacity: 'ความทึบ', brush: 'ขนาดช่อง', depth: 'ความนูน 3 มิติ', clear: 'ล้างลวดลาย', grid: 'ตารางพิกเซล 32 × 32',
  },
  es: {
    previewUnavailable: 'La vista previa 3D no está disponible en este navegador.', dragToRotate: 'Arrastra para girar 360°', tagline: 'Mundo simulado preparado para jugar sin conexión', imageWord: 'Imagen', placeholderWord: 'Espacio reservado', pixelWord: 'Píxel', welcome: 'Bienvenido a Sawasdee Life', eyebrow: 'Simulador de vida 3D ambientado en Tailandia',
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
    color: 'Color', opacity: 'Opacidad', brush: 'Tamaño de celda', depth: 'Relieve 3D', clear: 'Borrar pintura', grid: 'Cuadrícula de píxeles 32 × 32',
  },
  en: {
    previewUnavailable: '3D preview is not available in this browser.', dragToRotate: 'Drag to rotate 360°', tagline: 'Offline-ready simulated world', imageWord: 'Image', placeholderWord: 'Placeholder', pixelWord: 'Pixel', welcome: 'Welcome to Sawasdee Life', eyebrow: 'A 3D life simulator set in Thailand',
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
    color: 'Color', opacity: 'Opacity', brush: 'Cell size', depth: '3D relief', clear: 'Clear painting', grid: '32 × 32 pixel grid',
  },
  ja: {
    previewUnavailable: 'このブラウザでは3Dプレビューを利用できません。', dragToRotate: 'ドラッグして360°回転', tagline: 'オフライン対応のシミュレーション世界', imageWord: '画像', placeholderWord: '仮置きスペース', pixelWord: 'ピクセル', welcome: 'Sawasdee Life へようこそ', eyebrow: 'タイを舞台にした3Dライフシミュレーター',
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
    color: '色', opacity: '不透明度', brush: 'セルサイズ', depth: '3Dの浮き上がり', clear: 'ペイントを消去', grid: '32 × 32 ピクセルグリッド',
  },
};

const editorCopy: Record<GameLanguage, Record<string, string>> = {
  th: {
    Cuerpo:'ร่างกาย', Cabello:'ผม', Rostro:'ใบหน้า', Tatuajes:'รอยสัก', Expresión:'สีหน้า', Femenino:'หญิง', Masculino:'ชาย', 'No binario':'ไม่ระบุเพศ',
    'Color libre':'เลือกสีเอง', Aleatorio:'สุ่ม', 'Silueta base':'รูปร่างพื้นฐาน', 'Tono de piel':'สีผิว', Estatura:'ส่วนสูง', 'Grosor del cuerpo':'ความหนาของลำตัว',
    'Ancho de hombros':'ความกว้างไหล่', Caderas:'สะโพก', 'Tamaño de cabeza':'ขนาดศีรษะ', 'Largo de piernas':'ความยาวขา', 'Grosor de brazos':'ความหนาแขน',
    'Peinado principal':'ทรงผมหลัก', Flequillo:'หน้าม้า', 'Color base':'สีพื้นฐาน', 'Color de mechones / reflejos':'สีไฮไลต์', 'Mechones (pelo en pelo)':'จำนวนเส้นผม', Volumen:'วอลลุ่ม', 'Altura del cabello':'ความสูงผม',
    'Estilo de ojos':'รูปทรงตา', 'Color de iris':'สีม่านตา', 'Tamaño ojos':'ขนาดตา', 'Separación ojos':'ระยะห่างตา', 'Altura ojos':'ระดับตา', 'Inclinación ojos':'มุมตา', 'Tamaño pupila':'ขนาดรูม่านตา',
    Pestañas:'ขนตา', Cejas:'คิ้ว', 'Grosor cejas':'ความหนาคิ้ว', 'Altura cejas':'ระดับคิ้ว', Inclinación:'ความเอียง', Nariz:'จมูก', Tamaño:'ขนาด', Altura:'ระดับ', 'Boca y sonrisa':'ปากและรอยยิ้ม',
    'Color de labios':'สีริมฝีปาก', 'Rubor en mejillas':'สีแก้ม', Lunar:'ไฝ', 'Tatuaje facial':'รอยสักบนใบหน้า', 'Tatuaje corporal':'รอยสักบนร่างกาย', 'Color de tinta':'สีหมึก', 'Intensidad de tinta':'ความเข้มหมึก',
    'Expresión facial (guiños y caras kawaii)':'สีหน้าและการขยิบตา', 'Pose de mano (vista previa y selfies)':'ท่ามือสำหรับภาพตัวอย่างและเซลฟี่',
  },
  es: {},
  en: {
    Cuerpo:'Body', Cabello:'Hair', Rostro:'Face', Tatuajes:'Tattoos', Expresión:'Expression', Femenino:'Female', Masculino:'Male', 'No binario':'Non-binary',
    'Color libre':'Custom color', Aleatorio:'Randomize', 'Silueta base':'Base silhouette', 'Tono de piel':'Skin tone', Estatura:'Height', 'Grosor del cuerpo':'Body width',
    'Ancho de hombros':'Shoulder width', Caderas:'Hips', 'Tamaño de cabeza':'Head size', 'Largo de piernas':'Leg length', 'Grosor de brazos':'Arm thickness',
    'Peinado principal':'Main hairstyle', Flequillo:'Bangs', 'Color base':'Base color', 'Color de mechones / reflejos':'Highlights color', 'Mechones (pelo en pelo)':'Hair strand density', Volumen:'Volume', 'Altura del cabello':'Hair height',
    'Estilo de ojos':'Eye style', 'Color de iris':'Iris color', 'Tamaño ojos':'Eye size', 'Separación ojos':'Eye spacing', 'Altura ojos':'Eye height', 'Inclinación ojos':'Eye tilt', 'Tamaño pupila':'Pupil size',
    Pestañas:'Eyelashes', Cejas:'Eyebrows', 'Grosor cejas':'Eyebrow thickness', 'Altura cejas':'Eyebrow height', Inclinación:'Tilt', Nariz:'Nose', Tamaño:'Size', Altura:'Height', 'Boca y sonrisa':'Mouth and smile',
    'Color de labios':'Lip color', 'Rubor en mejillas':'Cheek blush', Lunar:'Beauty mark', 'Tatuaje facial':'Face tattoo', 'Tatuaje corporal':'Body tattoo', 'Color de tinta':'Ink color', 'Intensidad de tinta':'Ink opacity',
    'Expresión facial (guiños y caras kawaii)':'Facial expression (winks and kawaii faces)', 'Pose de mano (vista previa y selfies)':'Hand pose (preview and selfies)',
  },
  ja: {
    Cuerpo:'体', Cabello:'髪', Rostro:'顔', Tatuajes:'タトゥー', Expresión:'表情', Femenino:'女性', Masculino:'男性', 'No binario':'ノンバイナリー',
    'Color libre':'カスタムカラー', Aleatorio:'ランダム', 'Silueta base':'基本シルエット', 'Tono de piel':'肌の色', Estatura:'身長', 'Grosor del cuerpo':'体の幅',
    'Ancho de hombros':'肩幅', Caderas:'腰幅', 'Tamaño de cabeza':'頭の大きさ', 'Largo de piernas':'脚の長さ', 'Grosor de brazos':'腕の太さ',
    'Peinado principal':'基本の髪型', Flequillo:'前髪', 'Color base':'ベースカラー', 'Color de mechones / reflejos':'ハイライトカラー', 'Mechones (pelo en pelo)':'髪束の密度', Volumen:'ボリューム', 'Altura del cabello':'髪の高さ',
    'Estilo de ojos':'目の形', 'Color de iris':'虹彩の色', 'Tamaño ojos':'目の大きさ', 'Separación ojos':'目の間隔', 'Altura ojos':'目の高さ', 'Inclinación ojos':'目の傾き', 'Tamaño pupila':'瞳孔サイズ',
    Pestañas:'まつ毛', Cejas:'眉', 'Grosor cejas':'眉の太さ', 'Altura cejas':'眉の高さ', Inclinación:'傾き', Nariz:'鼻', Tamaño:'サイズ', Altura:'高さ', 'Boca y sonrisa':'口と笑顔',
    'Color de labios':'唇の色', 'Rubor en mejillas':'頬の赤み', Lunar:'ほくろ', 'Tatuaje facial':'顔のタトゥー', 'Tatuaje corporal':'体のタトゥー', 'Color de tinta':'インクの色', 'Intensidad de tinta':'インクの濃さ',
    'Expresión facial (guiños y caras kawaii)':'表情（ウインク・かわいい顔）', 'Pose de mano (vista previa y selfies)':'手のポーズ（プレビュー・自撮り）',
  },
};

const catalogCopy: Record<'th' | 'en' | 'ja', Record<string, string>> = {
  en: {
    Porcelana:'Porcelain', 'Claro cálido':'Warm fair', Melocotón:'Peach', 'Trigueño dorado':'Golden tan', Arena:'Sand', 'Bronceado suave':'Soft tan', Ámbar:'Amber', 'Moreno cálido':'Warm brown', Cacao:'Cocoa', 'Ébano cálido':'Warm ebony', 'Negro natural':'Natural black', 'Castaño oscuro':'Dark brown', 'Castaño miel':'Honey brown', 'Rubio dorado':'Golden blonde', Platino:'Platinum', 'Cobrizo suave':'Soft copper', Cereza:'Cherry', Borgoña:'Burgundy', 'Rosa Sakura':'Sakura pink', Lavanda:'Lavender', 'Azul cielo':'Sky blue', 'Menta pastel':'Pastel mint', Plata:'Silver', Esmeralda:'Emerald', Espresso:'Espresso', Miel:'Honey', 'Ámbar dorado':'Golden amber', Avellana:'Hazel', Jade:'Jade', Zafiro:'Sapphire', Violeta:'Violet', Rubí:'Ruby', Azabache:'Jet black', Turquesa:'Turquoise', 'Rosa natural':'Natural pink', Coral:'Coral', Frambuesa:'Raspberry', Ciruela:'Plum', 'Rojo Siam':'Siam red', 'Nude cálido':'Warm nude', 'Kawaii Pink':'Kawaii pink', Moka:'Mocha', 'Brillo natural':'Natural shine',
    'Melena larga':'Long waves', 'Bob liso':'Straight bob', 'Coleta alta':'High ponytail', 'Coletas dobles':'Twin tails', 'Moño alto':'High bun', 'Corte moderno':'Modern crop', 'Estilo K-Pop':'K-pop style', 'Clásico raya':'Classic part', Despejada:'Clear', Cortina:'Curtain', Mechones:'Wispy', Lado:'Side', Recto:'Straight', Anime:'Anime', Brillantes:'Sparkle', Estrella:'Star', Corazón:'Heart', Almendra:'Almond', Felinos:'Cat eyes', Redondos:'Round', Soñador:'Sleepy', Natural:'Natural', Volumen:'Volume', Kawaii:'Kawaii', Ninguna:'None', Suave:'Soft', Arqueada:'Arched', Recta:'Straight', Gruesa:'Thick', Curva:'Curved', Tierna:'Cute', Botón:'Button', Puntito:'Dot', Fina:'Slim', Sonrisa:'Smile', 'Gato :3':'Cat :3', Alegre:'Happy', Beso:'Kiss', Lengüita:'Tongue', Calma:'Calm', Coqueta:'Flirty', Ninguno:'None', 'Bajo el ojo':'Under eye', 'Mejilla izq.':'Left cheek', 'Mejilla der.':'Right cheek', Sakura:'Sakura', Mariposa:'Butterfly', 'Sak Yant':'Sak Yant', Rayo:'Lightning', Lágrima:'Teardrop', Tribal:'Tribal', 'Manga Dragón':'Dragon sleeve', 'Rosa brazo':'Arm rose', 'Líneas mín.':'Minimal lines', 'Loto pecho':'Chest lotus', Feliz:'Happy', 'Guiño Izq':'Left wink', 'Guiño Der':'Right wink', Sorpresa:'Surprised', Normal:'Normal', Paz:'Peace', Mejilla:'Cheek', Saludo:'Wave',
  },
  ja: {
    Porcelana:'磁器肌', 'Claro cálido':'暖かい明るい肌', Melocotón:'ピーチ', 'Trigueño dorado':'ゴールデンタン', Arena:'サンド', 'Bronceado suave':'ソフトタン', Ámbar:'アンバー', 'Moreno cálido':'暖かいブラウン', Cacao:'カカオ', 'Ébano cálido':'ウォームエボニー', 'Negro natural':'ナチュラルブラック', 'Castaño oscuro':'ダークブラウン', 'Castaño miel':'ハニーブラウン', 'Rubio dorado':'ゴールドブロンド', Platino:'プラチナ', 'Cobrizo suave':'ソフトカッパー', Cereza:'チェリー', Borgoña:'バーガンディ', 'Rosa Sakura':'桜ピンク', Lavanda:'ラベンダー', 'Azul cielo':'スカイブルー', 'Menta pastel':'パステルミント', Plata:'シルバー', Esmeralda:'エメラルド', Espresso:'エスプレッソ', Miel:'ハニー', 'Ámbar dorado':'ゴールデンアンバー', Avellana:'ヘーゼル', Jade:'翡翠', Zafiro:'サファイア', Violeta:'バイオレット', Rubí:'ルビー', Azabache:'ジェットブラック', Turquesa:'ターコイズ', 'Rosa natural':'ナチュラルピンク', Coral:'コーラル', Frambuesa:'ラズベリー', Ciruela:'プラム', 'Rojo Siam':'シャムレッド', 'Nude cálido':'ウォームヌード', 'Kawaii Pink':'カワイイピンク', Moka:'モカ', 'Brillo natural':'ナチュラルな輝き',
    'Melena larga':'ロングウェーブ', 'Bob liso':'ストレートボブ', 'Coleta alta':'高いポニーテール', 'Coletas dobles':'ツインテール', 'Moño alto':'お団子', 'Corte moderno':'モダンショート', 'Estilo K-Pop':'K-POPスタイル', 'Clásico raya':'クラシック分け', Despejada:'なし', Cortina:'カーテン', Mechones:'束感', Lado:'サイド', Recto:'ストレート', Anime:'アニメ', Brillantes:'きらめき', Estrella:'星', Corazón:'ハート', Almendra:'アーモンド', Felinos:'キャットアイ', Redondos:'丸い目', Soñador:'眠そう', Natural:'ナチュラル', Volumen:'ボリューム', Kawaii:'かわいい', Ninguna:'なし', Suave:'ソフト', Arqueada:'アーチ', Recta:'まっすぐ', Gruesa:'太め', Curva:'カーブ', Tierna:'キュート', Botón:'ボタン', Puntito:'ドット', Fina:'細め', Sonrisa:'笑顔', 'Gato :3':'ねこ :3', Alegre:'明るい', Beso:'キス', Lengüita:'舌を出す', Calma:'落ち着き', Coqueta:'おちゃめ', Ninguno:'なし', 'Bajo el ojo':'目の下', 'Mejilla izq.':'左頬', 'Mejilla der.':'右頬', Sakura:'桜', Mariposa:'蝶', 'Sak Yant':'サクヤン', Rayo:'稲妻', Lágrima:'涙', Tribal:'トライバル', 'Manga Dragón':'ドラゴンの袖', 'Rosa brazo':'腕のバラ', 'Líneas mín.':'ミニマルライン', 'Loto pecho':'胸の蓮', Feliz:'幸せ', 'Guiño Izq':'左ウインク', 'Guiño Der':'右ウインク', Sorpresa:'驚き', Normal:'通常', Paz:'ピース', Mejilla:'頬', Saludo:'手を振る',
  },
  th: {
    Porcelana:'ผิวพอร์ซเลน', 'Claro cálido':'ผิวสว่างโทนอุ่น', Melocotón:'พีช', 'Trigueño dorado':'ผิวแทนทอง', Arena:'ทราย', 'Bronceado suave':'ผิวแทนอ่อน', Ámbar:'อำพัน', 'Moreno cálido':'น้ำตาลโทนอุ่น', Cacao:'โกโก้', 'Ébano cálido':'เอโบนีโทนอุ่น', 'Negro natural':'ดำธรรมชาติ', 'Castaño oscuro':'น้ำตาลเข้ม', 'Castaño miel':'น้ำตาลน้ำผึ้ง', 'Rubio dorado':'บลอนด์ทอง', Platino:'แพลทินัม', 'Cobrizo suave':'ทองแดงอ่อน', Cereza:'เชอร์รี', Borgoña:'เบอร์กันดี', 'Rosa Sakura':'ชมพูซากุระ', Lavanda:'ลาเวนเดอร์', 'Azul cielo':'ฟ้า', 'Menta pastel':'มิ้นต์พาสเทล', Plata:'เงิน', Esmeralda:'มรกต', Espresso:'เอสเปรสโซ', Miel:'น้ำผึ้ง', 'Ámbar dorado':'อำพันทอง', Avellana:'เฮเซลนัต', Jade:'หยก', Zafiro:'แซฟไฟร์', Violeta:'ม่วง', Rubí:'ทับทิม', Azabache:'ดำสนิท', Turquesa:'เทอร์ควอยซ์', 'Rosa natural':'ชมพูธรรมชาติ', Coral:'คอรัล', Frambuesa:'ราสป์เบอร์รี', Ciruela:'พลัม', 'Rojo Siam':'แดงสยาม', 'Nude cálido':'นู้ดโทนอุ่น', 'Kawaii Pink':'ชมพูคาวาอี้', Moka:'มอคค่า', 'Brillo natural':'เงางามธรรมชาติ',
    'Melena larga':'ผมยาวลอน', 'Bob liso':'บ๊อบตรง', 'Coleta alta':'หางม้าสูง', 'Coletas dobles':'ผมแกละคู่', 'Moño alto':'มวยผมสูง', 'Corte moderno':'ทรงสั้นทันสมัย', 'Estilo K-Pop':'สไตล์ K-Pop', 'Clásico raya':'แสกคลาสสิก', Despejada:'ไม่มี', Cortina:'ม่าน', Mechones:'ปอยผม', Lado:'ด้านข้าง', Recto:'ตรง', Anime:'อนิเมะ', Brillantes:'ประกาย', Estrella:'ดาว', Corazón:'หัวใจ', Almendra:'อัลมอนด์', Felinos:'ตาแมว', Redondos:'กลม', Soñador:'ง่วงนอน', Natural:'ธรรมชาติ', Volumen:'มีวอลลุ่ม', Kawaii:'คาวาอี้', Ninguna:'ไม่มี', Suave:'นุ่ม', Arqueada:'โค้ง', Recta:'ตรง', Gruesa:'หนา', Curva:'โค้งมน', Tierna:'น่ารัก', Botón:'ปุ่ม', Puntito:'จุด', Fina:'เรียว', Sonrisa:'ยิ้ม', 'Gato :3':'แมว :3', Alegre:'ร่าเริง', Beso:'จูบ', Lengüita:'แลบลิ้น', Calma:'สงบ', Coqueta:'ขี้เล่น', Ninguno:'ไม่มี', 'Bajo el ojo':'ใต้ตา', 'Mejilla izq.':'แก้มซ้าย', 'Mejilla der.':'แก้มขวา', Sakura:'ซากุระ', Mariposa:'ผีเสื้อ', 'Sak Yant':'สักยันต์', Rayo:'สายฟ้า', Lágrima:'หยดน้ำตา', Tribal:'ลายชนเผ่า', 'Manga Dragón':'แขนลายมังกร', 'Rosa brazo':'กุหลาบที่แขน', 'Líneas mín.':'เส้นมินิมอล', 'Loto pecho':'ดอกบัวที่อก', Feliz:'มีความสุข', 'Guiño Izq':'ขยิบตาซ้าย', 'Guiño Der':'ขยิบตาขวา', Sorpresa:'ประหลาดใจ', Normal:'ปกติ', Paz:'สัญลักษณ์สันติภาพ', Mejilla:'แก้ม', Saludo:'โบกมือ',
  },
};

export function translate(language: GameLanguage, key: string): string {
  return copy[language][key] ?? editorCopy[language][key] ?? (language === 'es' ? key : catalogCopy[language as 'th' | 'en' | 'ja']?.[key]) ?? copy.en[key] ?? key;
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
