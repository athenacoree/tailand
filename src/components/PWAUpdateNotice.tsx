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

  useEffect(() => {
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<UpdateDetail>).detail;
      if (detail?.info) { setUpdate(detail); setDismissed(false); }
    };
    const onInstall = (event: Event) => {
      const detail = (event as CustomEvent<InstallDetail>).detail;
      if (detail?.install) setInstall(detail);
    };
    window.addEventListener('sawasdee:pwa-update', onUpdate);
    window.addEventListener('sawasdee:pwa-installable', onInstall);
    return () => {
      window.removeEventListener('sawasdee:pwa-update', onUpdate);
      window.removeEventListener('sawasdee:pwa-installable', onInstall);
    };
  }, []);

  const applyUpdate = async () => {
    if (!update || busy) return;
    setBusy(true);
    saveReleaseBaseline(update.info.manifest);
    try { await update.apply(); } finally { setBusy(false); }
  };

  const installApp = async () => {
    if (!install || busy) return;
    setBusy(true);
    try {
      const installed = await install.install();
      if (installed) setInstall(null);
    } finally { setBusy(false); }
  };

  if ((!update || dismissed) && !install) return null;
  return (
    <div className="fixed bottom-4 left-3 right-3 z-[260] mx-auto flex max-w-md flex-col gap-2">
      {update && !dismissed && (
        <section className="rounded-2xl border border-teal-100 bg-white/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><RefreshCw size={19} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-sm font-extrabold text-slate-900">Nueva actualización disponible</p><p className="mt-0.5 text-xs text-slate-500">Sawasdee Life · versión {update.info.version}</p></div>
                <button aria-label="Cerrar aviso" onClick={() => setDismissed(true)} className="rounded-lg p-1 text-slate-400"><X size={16} /></button>
              </div>
              <p className="mt-2 text-xs text-slate-600">{update.info.files > 0 ? `${update.info.files} archivos nuevos o modificados · ${formatReleaseBytes(update.info.bytes)}` : 'Los archivos de esta versión están listos para instalar.'}</p>
              <button disabled={busy} onClick={applyUpdate} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                <Download size={16} /> {busy ? 'Aplicando actualización…' : 'Instalar actualización'}
              </button>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Tus partidas y datos guardados se conservan. Solo se sustituyen los recursos de la aplicación que cambiaron.</p>
            </div>
          </div>
        </section>
      )}
      {install && (
        <section className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-xl">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><Download size={18} /></div>
          <div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">Instalar Sawasdee Life</p><p className="text-xs text-slate-500">Añade el juego a tu pantalla de inicio.</p></div>
          <button disabled={busy} onClick={installApp} className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-60">{busy ? 'Abriendo…' : 'Instalar'}</button>
        </section>
      )}
    </div>
  );
}
