import { useEffect, useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import type { PwaUpdateInfo } from '../services/pwaRelease';
import { formatReleaseBytes, saveReleaseBaseline } from '../services/pwaRelease';

type UpdateDetail = { info: PwaUpdateInfo; apply: () => Promise<void> };
type InstallDetail = { install: () => Promise<boolean> };

export function PWAUpdateNotice() {
  const [update, setUpdate] = useState<UpdateDetail | null>(null);
  const [install, setInstall] = useState<InstallDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    setIsIOS(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));

    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<UpdateDetail>).detail;
      if (detail?.info) {
        setUpdate(detail);
        setDismissed(false);
      }
    };
    const onInstall = (event: Event) => {
      const detail = (event as CustomEvent<InstallDetail>).detail;
      if (detail) setInstall(detail);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstall(null);
    };
    window.addEventListener('sawasdee:pwa-update', onUpdate);
    window.addEventListener('sawasdee:pwa-installable', onInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('sawasdee:pwa-update', onUpdate);
      window.removeEventListener('sawasdee:pwa-installable', onInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const applyUpdate = async () => {
    if (!update || busy) return;
    setBusy(true);
    saveReleaseBaseline(update.info.manifest);
    try {
      await update.apply();
    } finally {
      setBusy(false);
    }
  };

  const installApp = async () => {
    if (!install || busy) return;
    setBusy(true);
    try {
      const installed = await install.install();
      if (installed) setInstall(null);
    } finally {
      setBusy(false);
    }
  };

  const showUpdateCard = Boolean(update && !dismissed);
  const showInstallCard = Boolean(!isInstalled && !installDismissed && (install || isIOS));

  if (!showUpdateCard && !showInstallCard && !showIOSGuide) return null;

  return (
    <>
      <div className="fixed right-3 bottom-16 left-3 z-[260] mx-auto flex max-w-md flex-col gap-2 sm:bottom-4">
        {showUpdateCard && update && (
          <section className="rounded-2xl border border-teal-100 bg-white/95 p-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <RefreshCw size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">Nueva actualización disponible</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Sawasdee Life · versión {update.info.version}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar aviso"
                    onClick={() => setDismissed(true)}
                    className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {update.info.files > 0
                    ? `${update.info.files} archivos nuevos o modificados · ${formatReleaseBytes(update.info.bytes)}`
                    : 'Los archivos de esta versión están listos para instalar.'}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={applyUpdate}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                >
                  <Download size={16} /> {busy ? 'Aplicando actualización…' : 'Instalar actualización'}
                </button>
                <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                  Tus partidas y caché 3D se conservan. Solo se actualizan los recursos modificados.
                </p>
              </div>
            </div>
          </section>
        )}

        {showInstallCard && (
          <section className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0B6E69]">
              <Download size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">Instalar Sawasdee Life</p>
              <p className="text-xs text-slate-500">
                {install ? 'Ábrelo como app en tu pantalla de inicio.' : 'Añádelo desde Safari en iPhone o iPad.'}
              </p>
            </div>
            {install ? (
              <button
                type="button"
                disabled={busy}
                onClick={installApp}
                className="rounded-xl bg-[#0B6E69] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {busy ? 'Abriendo…' : 'Instalar'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="rounded-xl bg-[#0B6E69] px-3 py-2 text-xs font-bold text-white"
              >
                Cómo
              </button>
            )}
            <button
              type="button"
              aria-label="Ocultar aviso de instalación"
              onClick={() => setInstallDismissed(true)}
              className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
            >
              <X size={15} />
            </button>
          </section>
        )}
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[270] flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">Instalar en iPhone / iPad</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              1. Pulsa el botón <strong>Compartir</strong> en la barra de Safari.<br />
              2. Baja y elige <strong>Añadir a pantalla de inicio</strong>.<br />
              3. Confirma con <strong>Añadir</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-xl bg-[#0B6E69] py-2.5 text-xs font-bold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
