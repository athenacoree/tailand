import React from 'react';
import { Download, HardDrive, Package, X, UserRound } from 'lucide-react';

interface ResourceDownloadPanelProps {
  onClose: () => void;
}

const AVATAR_PACKAGES = [
  {
    id: 'male',
    title: 'Avatar masculino',
    fileName: 'man-base-character-rigged.glb',
    size: '11,35 MB',
    url: 'https://grab3d.com/dl/man-base-character-rigged/man-base-character-rigged.glb',
    detail: 'Malla riggeada · 24 huesos · caminar y correr',
  },
  {
    id: 'female',
    title: 'Avatar femenino',
    fileName: 'woman-base-character-rigged.glb',
    size: '12,90 MB',
    url: 'https://grab3d.com/dl/woman-base-character-rigged/woman-base-character-rigged.glb',
    detail: 'Malla riggeada · 24 huesos · caminar y correr',
  },
];

export const ResourceDownloadPanel: React.FC<ResourceDownloadPanelProps> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
    role="dialog"
    aria-modal="true"
    aria-labelledby="resource-download-title"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]">
      <header className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-[#0B6E69]">
          <Package className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="resource-download-title" className="text-base font-bold text-slate-900">Descarga de recursos</h2>
          <p className="text-xs text-slate-500">Paquetes 3D de Sawasdee Life</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="space-y-4 overflow-y-auto p-5">
        <div className="rounded-2xl bg-[#F0F8F7] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B6E69]">
            <HardDrive className="h-4 w-4" />
            Recursos de avatar
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Descarga cada modelo por separado. Los archivos originales incluyen esqueleto y animaciones para caminar y correr.
          </p>
        </div>

        <div className="space-y-3">
          {AVATAR_PACKAGES.map((item) => (
            <article key={item.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <UserRound className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">{item.detail}</p>
                <p className="mt-1 font-mono text-[10px] text-slate-400">{item.fileName} · {item.size}</p>
              </div>
              <a
                href={item.url}
                download={item.fileName}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B6E69] px-4 text-xs font-bold text-white transition-colors hover:bg-[#095955]"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar
              </a>
            </article>
          ))}
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
          <p className="text-xs font-bold text-amber-900">Optimización e instalación en el juego</p>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
            Estos son los archivos originales. Los paquetes móviles optimizados, la instalación dentro del juego y la gestión del espacio local todavía están pendientes de implementar; esta pantalla descarga los GLB desde su fuente externa y no los instala automáticamente.
          </p>
        </div>
      </div>
      <footer className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">
        Las descargas se sirven desde Grab3D. Comprueba el espacio disponible en tu dispositivo.
      </footer>
    </section>
  </div>
);
