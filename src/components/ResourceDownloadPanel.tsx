import React, { useState } from 'react';
import { Download, HardDrive, MapPin, Package, Trash2, UserRound, X } from 'lucide-react';
import { CITY_LANDMARKS } from '../three/cityLandmarkLoader';
import { THAILAND_CITIES } from '../data/thailandCities';

interface ResourceDownloadPanelProps {
  onClose: () => void;
}

const AVATAR_PACKAGES = [
  {
    id: 'male',
    title: 'Avatar masculino (optimizado)',
    fileName: 'man-base-character-rigged.glb',
    size: '571 KB',
    original: 'antes 10,8 MB',
    url: './assets/avatars/man-base-character-rigged.glb',
    detail: 'Modelo riggeado ~22k triángulos · texturas reparadas · caminar y correr',
  },
  {
    id: 'female',
    title: 'Avatar femenino (optimizado)',
    fileName: 'woman-base-character-rigged.glb',
    size: '885 KB',
    original: 'antes 12,3 MB',
    url: './assets/avatars/woman-base-character-rigged.glb',
    detail: 'Modelo riggeado ~22k triángulos · WebP PBR · caminar y correr',
  },
];

function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export const ResourceDownloadPanel: React.FC<ResourceDownloadPanelProps> = ({ onClose }) => {
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);

  const clearOptional3DCache = async () => {
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        const targets = names.filter(
          (n) => n.startsWith('sawasdee-avatar-models') || n.startsWith('sawasdee-city-landmarks')
        );
        await Promise.all(targets.map((name) => caches.delete(name)));
        setCacheMessage(
          targets.length > 0
            ? 'Caché 3D liberada. Los modelos se volverán a guardar al visitar cada ciudad.'
            : 'No había caché 3D guardada.'
        );
      } else {
        setCacheMessage('Este navegador no expone almacenamiento de caché.');
      }
    } catch {
      setCacheMessage('No se pudo limpiar la caché en este dispositivo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-5"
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
            <h2 id="resource-download-title" className="text-base font-bold text-slate-900">
              Paquetes 3D y caché PWA
            </h2>
            <p className="text-xs text-slate-500">Carga por ciudad y almacenamiento offline</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="rounded-2xl bg-[#F0F8F7] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B6E69]">
              <HardDrive className="h-4 w-4" />
              Avatares optimizados (1,4 MB en total)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Se bajaron de 23 MB a 1,4 MB compartiendo geometría entre personajes para que el mapa vaya fluido y funcione sin conexión.
            </p>
          </div>

          <div className="space-y-2.5">
            {AVATAR_PACKAGES.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-3.5 sm:flex-row sm:items-center"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.detail}</p>
                  <p className="mt-1 break-all font-mono text-[10px] text-slate-400">
                    {item.fileName} · {item.size} ({item.original})
                  </p>
                </div>
                <a
                  href={item.url}
                  download={item.fileName}
                  className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#095955]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar
                </a>
              </article>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-[#0B6E69]" />
              Edificaciones reales por ciudad
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Cada modelo se descarga únicamente cuando entras a su ciudad real y se guarda en caché local para próximas visitas.
            </p>
          </div>

          <div className="space-y-2.5">
            {CITY_LANDMARKS.map((lm) => {
              const city = THAILAND_CITIES.find((c) => c.id === lm.cityId);
              return (
                <article
                  key={lm.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{lm.title}</h3>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: city?.accentHex ?? '#0B6E69' }}
                      >
                        Solo {city?.nameEs ?? lm.cityId}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{lm.description}</p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">
                      {lm.thaiName} · {formatMB(lm.sizeBytes)}
                    </p>
                  </div>
                  <a
                    href={`./${lm.path}`}
                    download
                    className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    GLB
                  </a>
                </article>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-[11px] text-slate-600">
              {cacheMessage ?? 'Puedes liberar el espacio de modelos 3D guardados sin borrar tus partidas.'}
            </p>
            <button
              type="button"
              onClick={clearOptional3DCache}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar caché 3D
            </button>
          </div>
        </div>
        <footer className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">
          Tus partidas se guardan aparte de la caché de archivos 3D.
        </footer>
      </section>
    </div>
  );
};
