import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="tap-spring inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#0B6E69] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#095955] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instalar</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="tap-spring inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white/80 px-3 text-xs font-semibold text-[#0B6E69] ring-1 ring-[#0B6E69]/20 hover:bg-white whitespace-nowrap shrink-0"
        >
          <Share className="h-3.5 w-3.5" />
          <span>Instalar</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-sm sm:items-center">
            <div className="liquid-glass anim-sheet w-full max-w-sm rounded-3xl p-6 text-slate-900">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold">Instalar en iPhone o iPad</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Juega sin conexión y con carga instantánea desde tu pantalla de inicio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-600 hover:text-slate-900"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#0B6E69]">1.</span>
                  <span>Pulsa el botón Compartir en la barra de Safari.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#0B6E69]">2.</span>
                  <span>Elige «Añadir a pantalla de inicio».</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="tap-spring mt-5 h-11 w-full rounded-2xl bg-[#0B6E69] text-sm font-semibold text-white"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
