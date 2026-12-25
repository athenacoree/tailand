import React, { useState } from 'react';
import { ArrowRight, Maximize2, UserCheck, ZoomIn } from 'lucide-react';
import { CharacterAppearance } from '../types/game';
import { AvatarPreview3D } from './AvatarPreview3D';
import { AvatarStudioPanel } from './AvatarStudioPanel';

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
    age: number;
    appearance: CharacterAppearance;
  }) => void;
  onSkip?: () => void;
}

/** Full-screen new-player account & advanced 3D avatar creator shown before entering the game */
export const WelcomeCreatorScreen: React.FC<WelcomeCreatorScreenProps> = ({
  initialName,
  initialAge,
  initialUsername = '',
  initialEmail = '',
  initialAppearance,
  onComplete,
  onSkip,
}) => {
  const [name, setName] = useState(initialName || 'Ari');
  const [username, setUsername] = useState(initialUsername || '');
  const [email, setEmail] = useState(initialEmail || '');
  const [age, setAge] = useState(initialAge || 22);
  const [appearance, setAppearance] = useState<CharacterAppearance>(initialAppearance);
  const [focusMode, setFocusMode] = useState<'full' | 'face'>('full');
  const [error, setError] = useState('');

  const handleAppearanceChange = (partial: Partial<CharacterAppearance>) => {
    setAppearance((prev) => ({ ...prev, ...partial }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Escribe un nombre de al menos 2 letras para tu personaje.');
      return;
    }
    setError('');
    onComplete({
      name: cleanName.slice(0, 22),
      username: username.trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 20),
      email: email.trim().slice(0, 60),
      age: Math.min(80, Math.max(16, age || 22)),
      appearance,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-gradient-to-br from-[#F4F9F8] via-white to-[#FEF6EC]">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-4 py-6 sm:px-6 lg:py-8">
        {/* Compact Hero Heading */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-[#0B6E69] uppercase">
              Sawasdee Life 3D · Tailandia
            </div>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Crea tu cuenta y tu avatar
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Personaliza cada detalle de tu cuerpo, rostro, cabello, tatuajes y expresiones antes de empezar.
            </p>
          </div>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Volver al juego
            </button>
          )}
        </header>

        {/* Split Layout: Live 3D Studio + Account & Customization Studio */}
        <form
          onSubmit={handleSubmit}
          className="grid gap-5 lg:grid-cols-[360px_1fr] lg:items-start"
        >
          {/* Left: Live 3D Turntable + Camera Toggle + Account Inputs */}
          <div className="space-y-4">
            <div className="surface-card rounded-3xl p-3">
              <div className="relative">
                <AvatarPreview3D
                  appearance={appearance}
                  focusMode={focusMode}
                  displayName={name.trim() || 'Tu personaje'}
                  className="h-80 sm:h-96"
                />
                <div className="absolute top-3 right-3 flex gap-1 rounded-full bg-white/90 p-1 shadow-sm backdrop-blur">
                  <button
                    type="button"
                    onClick={() => setFocusMode('full')}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      focusMode === 'full' ? 'bg-[#0B6E69] text-white' : 'text-slate-700'
                    }`}
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Cuerpo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusMode('face')}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      focusMode === 'face' ? 'bg-[#0B6E69] text-white' : 'text-slate-700'
                    }`}
                  >
                    <ZoomIn className="h-3 w-3" />
                    <span>Rostro</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="surface-card space-y-3 rounded-3xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <UserCheck className="h-4 w-4 text-[#0B6E69]" />
                <span>Datos de jugador</span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-slate-600">
                    Nombre en el juego *
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Nira, Somchai..."
                    maxLength={22}
                    className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-[1fr_84px] gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-600">
                      Usuario (@)
                    </span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="nira_bkk"
                      maxLength={20}
                      className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-600">Edad</span>
                    <input
                      type="number"
                      min={16}
                      max={80}
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-slate-600">
                    Correo (opcional, guardado solo en tu dispositivo)
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="h-10 w-full rounded-xl bg-slate-50 px-3 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-[#0B6E69] focus:outline-none"
                  />
                </label>
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                className="tap-spring mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0B6E69] text-sm font-semibold text-white shadow-sm hover:bg-[#095955]"
              >
                <span>Entrar a Tailandia 3D</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Advanced Avatar Studio */}
          <div className="surface-card rounded-3xl p-4 sm:p-5">
            <AvatarStudioPanel
              appearance={appearance}
              onChange={handleAppearanceChange}
              onFocusChange={setFocusMode}
            />
          </div>
        </form>
      </div>
    </div>
  );
};
