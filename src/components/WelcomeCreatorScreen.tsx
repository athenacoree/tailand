import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Globe2, ImagePlus, LockKeyhole, Maximize2, UserCheck, ZoomIn } from 'lucide-react';
import type { CharacterAppearance } from '../types/game';
import { AvatarPreview3D } from './AvatarPreview3D';
import { AvatarStudioPanel } from './AvatarStudioPanel';
import { GameLanguage, LANGUAGE_OPTIONS, persistLanguage, readInitialLanguage, translate } from '../i18n';

interface WelcomeCreatorScreenProps {
  initialName: string;
  initialAge: number;
  initialUsername?: string;
  initialEmail?: string;
  initialAppearance: CharacterAppearance;
  onComplete: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    accountMode: 'create' | 'login';
    age: number;
    appearance: CharacterAppearance;
  }) => void;
  onSkip?: () => void;
}

type PixelMap = Record<string, { color: string; opacity: number }>;

export const WelcomeCreatorScreen: React.FC<WelcomeCreatorScreenProps> = ({
  initialName,
  initialAge,
  initialUsername = '',
  initialEmail = '',
  initialAppearance,
  onComplete,
  onSkip,
}) => {
  const [language, setLanguage] = useState<GameLanguage>(readInitialLanguage);
  const [step, setStep] = useState<'welcome' | 'creator'>('welcome');
  const [name, setName] = useState(initialName || 'Ari');
  const [username, setUsername] = useState(initialUsername || '');
  const [email, setEmail] = useState(initialEmail || '');
  const [password, setPassword] = useState('');
  const [accountMode, setAccountMode] = useState<'create' | 'login'>('create');
  const [age, setAge] = useState(initialAge || 22);
  const [appearance, setAppearance] = useState<CharacterAppearance>(initialAppearance);
  const [focusMode, setFocusMode] = useState<'full' | 'face'>('full');
  const [error, setError] = useState('');
  const [paintColor, setPaintColor] = useState('#D9778A');
  const [paintOpacity, setPaintOpacity] = useState(0.9);
  const [brushSize, setBrushSize] = useState(1);
  const [showPixelEditor, setShowPixelEditor] = useState(false);
  const [isPainting, setIsPainting] = useState(false);

  const t = (key: string) => translate(language, key);
  const paint: PixelMap = useMemo(() => {
    try { return JSON.parse(appearance.facePixelPaint || '{}') as PixelMap; } catch { return {}; }
  }, [appearance.facePixelPaint]);

  const changeLanguage = (next: GameLanguage) => {
    setLanguage(next);
    persistLanguage(next);
  };

  const handleAppearanceChange = (partial: Partial<CharacterAppearance>) => {
    setAppearance((prev) => ({ ...prev, ...partial }));
  };

  const paintCell = (index: number) => {
    const next = { ...paint };
    const x = index % 32;
    const y = Math.floor(index / 32);
    const start = -Math.floor((brushSize - 1) / 2);
    for (let dy = start; dy < start + brushSize; dy++) {
      for (let dx = start; dx < start + brushSize; dx++) {
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || px >= 32 || py < 0 || py >= 32) continue;
        next[String(py * 32 + px)] = { color: paintColor, opacity: paintOpacity };
      }
    }
    handleAppearanceChange({ facePixelPaint: JSON.stringify(next) });
  };

  const clearPaint = () => handleAppearanceChange({ facePixelPaint: '{}', facePixelDepth: 0 });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError(t('nameError'));
      return;
    }
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim())) {
      setError('Introduce un correo electrónico válido.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setError('');
    onComplete({
      name: cleanName.slice(0, 22),
      username: username.trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 20),
      email: email.trim().slice(0, 60),
      password,
      accountMode,
      age: Math.min(80, Math.max(16, age || 22)),
      appearance,
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-br from-[#EAF5F5] via-white to-[#FEF4E7]">
      <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:py-7">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B6E69] text-lg font-black text-white shadow-lg shadow-teal-900/15">S</div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B6E69]">Sawasdee Life 3D</div>
              <div className="text-[10px] text-slate-500">{t('tagline')}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"><Globe2 className="h-3.5 w-3.5" />{t('language')}</span>
            <div className="flex rounded-full border border-white/90 bg-white/70 p-1 shadow-sm backdrop-blur-xl">
              {LANGUAGE_OPTIONS.map((item) => (
                <button key={item.code} type="button" onClick={() => changeLanguage(item.code)} lang={item.code}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${language === item.code ? 'bg-[#0B6E69] text-white shadow' : 'text-slate-600 hover:bg-white'}`}>
                  {item.label}
                </button>
              ))}
            </div>
            {step === 'creator' && <button type="button" onClick={() => setStep('welcome')} className="rounded-full bg-white/80 px-3 py-2 text-[11px] font-semibold text-slate-600 shadow-sm">{t('back')}</button>}
            {onSkip && <button type="button" onClick={onSkip} className="rounded-full px-3 py-2 text-[11px] font-semibold text-slate-500 hover:bg-white/70">{language === 'th' ? 'กลับเข้าเกม' : language === 'ja' ? 'ゲームに戻る' : language === 'en' ? 'Return to game' : 'Volver al juego'}</button>}
          </div>
        </header>

        {step === 'welcome' ? (
          <main className="flex flex-1 flex-col justify-center gap-6 py-3">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/90 bg-white/65 px-6 py-9 shadow-[0_24px_70px_-35px_rgba(15,70,75,.35)] backdrop-blur-2xl sm:px-10 sm:py-12">
              <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-teal-200/40 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-amber-100/70 blur-3xl" />
              <div className="relative max-w-3xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#0B6E69]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B6E69]">{t('eyebrow')}</div>
                <h1 className="max-w-3xl text-4xl font-black tracking-tight text-slate-900 sm:text-6xl">{t('welcome')}</h1>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{t('intro')}</p>
                <button type="button" onClick={() => setStep('creator')} className="tap-spring mt-7 inline-flex h-12 items-center gap-2 rounded-2xl bg-[#0B6E69] px-6 text-sm font-bold text-white shadow-lg shadow-teal-900/20 transition hover:bg-[#095955]">
                  {t('begin')} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>

            <section className="grid gap-3 md:grid-cols-3">
              {(['City', 'Life', 'Avatar'] as const).map((kind) => {
                const values = kind === 'City' ? [t('featureCity'), t('featureCityDesc'), '01'] : kind === 'Life' ? [t('featureLife'), t('featureLifeDesc'), '02'] : [t('featureAvatar'), t('featureAvatarDesc'), '03'];
                return <article key={kind} className="rounded-3xl border border-white/90 bg-white/70 p-5 shadow-[0_12px_35px_-24px_rgba(15,70,75,.4)] backdrop-blur-xl">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B6E69]/10 text-sm font-black text-[#0B6E69]">{values[2]}</div>
                  <h2 className="text-sm font-extrabold text-slate-900">{values[0]}</h2>
                  <p className="mt-1 text-xs leading-6 text-slate-600">{values[1]}</p>
                </article>;
              })}
            </section>

            <section>
              <h2 className="mb-3 text-sm font-extrabold text-slate-800">{t('gallery')}</h2>
              <div className="grid gap-3 md:grid-cols-3">
                {[t('imageSlot'), t('imageSlot2'), t('imageSlot3')].map((label, index) => (
                  <div key={label} className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-teal-700/25 bg-white/45 p-4 text-center text-xs font-semibold text-slate-400">
                    <ImagePlus className="h-6 w-6 text-[#0B6E69]/55" /><span>{label}</span><span className="text-[9px] font-medium uppercase tracking-widest">{t('imageWord')} {index + 1} · {t('placeholderWord')}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-2 rounded-3xl border border-emerald-900/10 bg-emerald-50/75 p-4 sm:flex-row sm:items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-800"><LockKeyhole className="h-5 w-5" /></div>
              <div><h2 className="text-xs font-extrabold text-emerald-950">{t('offlineTitle')}</h2><p className="mt-1 text-[11px] leading-5 text-emerald-900/75">{t('offlineDesc')}</p></div>
            </section>
          </main>
        ) : (
          <main className="flex flex-1 flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B6E69]">{t('creator')}</div><h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">{t('customize')}</h1><p className="mt-1 text-xs text-slate-600">{t('customizeDesc')}</p></div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-semibold text-emerald-800 shadow-sm"><LockKeyhole className="h-3 w-3" />{t('localNote')}</div>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[minmax(300px,390px)_1fr] lg:items-start">
              <div className="space-y-4">
                <div className="surface-card rounded-3xl p-3">
                  <div className="relative">
                    <AvatarPreview3D appearance={appearance} focusMode={focusMode} displayName={name.trim() || 'Avatar'} language={language} className="h-[390px] sm:h-[440px]" />
                    <div className="absolute right-3 top-3 flex gap-1 rounded-full bg-white/90 p-1 shadow-sm backdrop-blur">
                      <button type="button" onClick={() => setFocusMode('full')} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${focusMode === 'full' ? 'bg-[#0B6E69] text-white' : 'text-slate-700'}`}><Maximize2 className="h-3 w-3" />{t('body')}</button>
                      <button type="button" onClick={() => setFocusMode('face')} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${focusMode === 'face' ? 'bg-[#0B6E69] text-white' : 'text-slate-700'}`}><ZoomIn className="h-3 w-3" />{t('face')}</button>
                    </div>
                  </div>
                </div>

                <div className="surface-card space-y-3 rounded-3xl p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900"><UserCheck className="h-4 w-4 text-[#0B6E69]" /><span>{t('playerData')}</span></div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                    <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-600">{t('playerName')}</span><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nira, Somchai..." maxLength={22} className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none" /></label>
                    <div className="grid grid-cols-[1fr_84px] gap-2.5">
                      <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-600">{t('username')}</span><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="nira_bkk" maxLength={20} className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none" /></label>
                      <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-600">{t('age')}</span><input type="number" min={16} max={80} value={age} onChange={(e) => setAge(Number(e.target.value))} className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none" /></label>
                    </div>
                    <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-600">{t('email')}</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none" /></label>
                    <label className="block"><span className="mb-1 block text-[11px] font-medium text-slate-600">Contraseña (mínimo 8 caracteres)</span><input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required placeholder="Crea tu contraseña" className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none" /></label>
                  </div>
                  {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
                  <button type="submit" className="tap-spring mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B6E69] text-sm font-bold text-white shadow-sm hover:bg-[#095955]">{accountMode === 'create' ? 'Crear cuenta permanente' : 'Iniciar sesión'}<ArrowRight className="h-4 w-4" /></button>
                  <button type="button" onClick={() => { setAccountMode(accountMode === 'create' ? 'login' : 'create'); setError(''); }} className="w-full py-2 text-xs font-semibold text-[#0B6E69]">{accountMode === 'create' ? 'Ya tengo una cuenta · Iniciar sesión' : 'No tengo cuenta · Crear una nueva'}</button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="surface-card rounded-3xl p-4 sm:p-5">
                  <div className="mb-3 text-xs font-extrabold text-slate-800">{t('studio')}</div>
                  <AvatarStudioPanel appearance={appearance} onChange={handleAppearanceChange} onFocusChange={setFocusMode} language={language} />
                </div>
                <section className="surface-card rounded-3xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><h2 className="text-sm font-extrabold text-slate-900">{t('pixelTitle')}</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">{t('pixelDesc')}</p></div>
                    <button type="button" onClick={() => setShowPixelEditor((v) => !v)} className="rounded-full bg-[#0B6E69]/10 px-3 py-1.5 text-[10px] font-bold text-[#0B6E69]">{showPixelEditor ? '−' : '+'} {t('grid')}</button>
                  </div>
                  {showPixelEditor && <>
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">{t('color')}<input type="color" value={paintColor} onChange={(e) => setPaintColor(e.target.value)} className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent" /></label>
                      <label className="flex min-w-32 flex-1 flex-col gap-1 text-[10px] font-semibold text-slate-600">{t('opacity')} · {Math.round(paintOpacity * 100)}%<input type="range" min="0.1" max="1" step="0.05" value={paintOpacity} onChange={(e) => setPaintOpacity(Number(e.target.value))} className="accent-[#0B6E69]" /></label>
                      <label className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">{t('brush')}<select value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="rounded-lg bg-slate-100 px-2 py-1.5"><option value="1">1 × 1</option><option value="2">2 × 2</option><option value="3">3 × 3</option><option value="4">4 × 4</option></select></label>
                      <label className="flex min-w-32 flex-1 flex-col gap-1 text-[10px] font-semibold text-slate-600">{t('depth')} · {((appearance.facePixelDepth ?? 0) * 1000).toFixed(0)} mm<input type="range" min="0" max="0.025" step="0.001" value={appearance.facePixelDepth ?? 0} onChange={(e) => handleAppearanceChange({ facePixelDepth: Number(e.target.value) })} className="accent-[#0B6E69]" /></label>
                      <button type="button" onClick={clearPaint} className="rounded-lg bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-700">{t('clear')}</button>
                    </div>
                    <div onPointerUp={() => setIsPainting(false)} onPointerLeave={() => setIsPainting(false)} className="mx-auto mt-4 grid w-full max-w-[480px] touch-pan-y overflow-hidden rounded-xl border border-slate-300 bg-white" style={{ gridTemplateColumns: 'repeat(32,minmax(0,1fr))', aspectRatio: '1' }}>
                      {Array.from({ length: 1024 }, (_, index) => {
                        const stroke = paint[String(index)];
                        return <button key={index} type="button" aria-label={`Pixel ${index + 1}`} onPointerDown={() => { setIsPainting(true); paintCell(index); }} onPointerEnter={() => { if (isPainting) paintCell(index); }} onPointerUp={() => setIsPainting(false)} className="aspect-square min-w-0 border-[0.25px] border-slate-200/80" style={{ backgroundColor: stroke?.color ?? '#F8FAFC', opacity: stroke ? Math.max(0.25, stroke.opacity) : 1 }} />;
                      })}
                    </div>
                    <p className="mt-2 text-center text-[9px] text-slate-400">{Object.keys(paint).length} / 1024 cells · {t('localNote')}</p>
                  </>}
                </section>
              </div>
            </form>
          </main>
        )}

        {step === 'welcome' && (
          <footer className="pb-3 pt-1 text-center">
            <p className="text-[11px] font-bold tracking-wide text-slate-600">Creado por MBM</p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">Marlon Baez Mendez</p>
          </footer>
        )}
      </div>
    </div>
  );
};
