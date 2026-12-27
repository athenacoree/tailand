import React, { useRef, useState } from 'react';
import { AlertTriangle, Download, Heart, MessageCircle, Upload, Users } from 'lucide-react';
import { HUSTLE_OPTIONS } from '../data/catalog';
import { formatBaht } from '../hooks/useGameStore';
import { GameState } from '../types/game';

import type { ActionCinematicId } from '../three/actionCinematics';

interface SocialViewProps {
  state: GameState;
  onInteract: (
    contactId: string,
    action: 'chat' | 'gift' | 'marry' | 'adopt' | 'kiss' | 'betray' | 'intimacy' | 'apologize'
  ) => void;
  onTriggerCinematic?: (id: ActionCinematicId, partnerName?: string) => void;
  onAttemptHustle: (hustleId: string) => void;
  onExportSave: () => void;
  onImportSave: (json: string) => boolean;
}

type SocialSection = 'people' | 'visits' | 'risk' | 'backup';

export const SocialView: React.FC<SocialViewProps> = ({
  state,
  onInteract,
  onTriggerCinematic,
  onAttemptHustle,
  onExportSave,
  onImportSave,
}) => {
  const [section, setSection] = useState<SocialSection>('people');
  const [invited, setInvited] = useState<string[]>([]);
  const [visitNotes, setVisitNotes] = useState<string[]>([]);
  const inviteGuest = (id: string, name: string) => {
    if (invited.includes(id)) return;
    setInvited((current) => [...current, id]);
    setVisitNotes((current) => [`Enviaste una invitación a ${name}.`, ...current].slice(0, 5));
  };
  const welcomeGuest = (name: string) => {
    setVisitNotes((current) => [`Recibiste a ${name}. Puedes charlar, ofrecer algo de comer o salir juntos.`, ...current].slice(0, 5));
  };
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSave(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vínculos y entorno
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {state.partnerId
              ? `En pareja · ${state.adoptedCount} integrante(s) en tu hogar`
              : 'Cultiva amistades, familia y decide tu camino con prudencia.'}
          </p>
        </div>

        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl bg-white/65 p-1 ring-1 ring-slate-900/5">
          {[
            { id: 'people', label: 'Personas' },
            { id: 'risk', label: 'Riesgo' },
            { id: 'backup', label: 'Respaldo' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id as SocialSection)}
              className={`tap-spring min-h-[38px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap ${
                section === t.id
                  ? 'bg-[#0B6E69] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'people' && (
        <div className="grid gap-4 md:grid-cols-2">
          {state.contacts.map((person) => {
            const isPartner = state.partnerId === person.id;
            return (
              <div
                key={person.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="capitalize">
                      {person.role} · {person.city}
                    </span>
                    <span className="font-mono-num font-semibold text-slate-800">
                      Afinidad {person.affinity}%
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    {person.name}
                    {isPartner ? ' · Pareja' : ''}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{person.note}</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full origin-left rounded-full bg-[#0B6E69] transition-transform duration-300"
                      style={{ transform: `scaleX(${Math.max(0.03, person.affinity / 100)})` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onInteract(person.id, 'chat')}
                    className="tap-spring inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E69] px-3 text-xs font-semibold text-white hover:bg-[#095955]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Charlar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInteract(person.id, 'gift')}
                    className="tap-spring inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200 whitespace-nowrap"
                  >
                    <span>Detalle · 350 ฿</span>
                  </button>
                  {person.role !== 'familia' && (
                    <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => {
                          onInteract(person.id, 'kiss');
                          if (onTriggerCinematic) onTriggerCinematic('kiss', person.name);
                        }}
                        className="bubble-pill-rose tap-spring h-8 rounded-full px-2 text-[10.5px] font-bold"
                      >
                        💋 Beso
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onInteract(person.id, 'intimacy');
                          if (onTriggerCinematic) onTriggerCinematic('intimacy', person.name);
                        }}
                        className="bubble-pill tap-spring h-8 rounded-full px-2 text-[10.5px] font-bold text-[#cb4a7c]"
                      >
                        🕯️ Íntimo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onInteract(person.id, 'apologize');
                          if (onTriggerCinematic) onTriggerCinematic('apologize', person.name);
                        }}
                        className="bubble-pill tap-spring h-8 rounded-full px-2 text-[10.5px] font-bold text-[#0B6E69]"
                      >
                        🙏 Wai
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onInteract(person.id, 'betray');
                          if (onTriggerCinematic) onTriggerCinematic('betray', person.name);
                        }}
                        className="bubble-pill tap-spring h-8 rounded-full px-2 text-[10.5px] font-bold text-rose-700"
                      >
                        💔 Traición
                      </button>
                    </div>
                  )}
                  {person.role === 'pareja' && !isPartner && (
                    <button
                      type="button"
                      onClick={() => {
                        onInteract(person.id, 'marry');
                        if (person.affinity >= 80 && onTriggerCinematic) {
                          onTriggerCinematic('marry', person.name);
                        }
                      }}
                      className="bubble-pill-gold tap-spring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      <span>Celebrar unión (requiere 80%)</span>
                    </button>
                  )}
                  {isPartner && (
                    <button
                      type="button"
                      onClick={() => onInteract(person.id, 'adopt')}
                      className="bubble-pill-gold tap-spring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Ampliar familia · {formatBaht(4500)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {section === 'visits' && (
        <section className="space-y-4">
          <div className="surface-card rounded-3xl p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Tu casa, siempre con vida</h2>
                <p className="mt-1 text-sm text-slate-600">Invita a tus amistades y organiza encuentros. Las invitaciones quedan registradas mientras mantienes abierta esta sección.</p>
              </div>
              <Users className="h-7 w-7 shrink-0 text-[#0B6E69]" />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {state.contacts.filter((person) => person.role !== 'familia').map((person) => {
                const sent = invited.includes(person.id);
                return <div key={person.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/75 p-3 ring-1 ring-slate-900/5">
                  <div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-900">{person.name}</div><div className="text-xs text-slate-500 capitalize">{person.role} · Afinidad {person.affinity}%</div></div>
                  <button type="button" onClick={() => inviteGuest(person.id, person.name)} disabled={sent} className="tap-spring rounded-xl bg-[#0B6E69] px-3 py-2 text-xs font-semibold text-white disabled:bg-slate-300">{sent ? 'Invitado' : 'Invitar a casa'}</button>
                </div>;
              })}
            </div>
          </div>
          <div className="surface-card rounded-3xl p-5">
            <h3 className="text-sm font-bold text-slate-900">Actividad de visitas</h3>
            {invited.length === 0 ? <p className="mt-2 text-sm text-slate-500">Todavía no has invitado a nadie. Elige una amistad para empezar.</p> : <div className="mt-3 space-y-2">{invited.map((id) => {
              const person = state.contacts.find((entry) => entry.id === id);
              if (!person) return null;
              return <div key={id} className="flex items-center justify-between gap-2 rounded-xl bg-white/70 p-3"><span className="text-sm font-medium text-slate-800">{person.name}</span><button type="button" onClick={() => welcomeGuest(person.name)} className="rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">Registrar llegada</button></div>;
            })}</div>}
            {visitNotes.length > 0 && <ul className="mt-4 space-y-2 border-t border-slate-900/5 pt-3">{visitNotes.map((note, index) => <li key={index} className="text-xs text-slate-600">• {note}</li>)}</ul>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {['Preparar comida y bebidas','Escuchar música juntos','Planear una salida al parque'].map((activity) => <div key={activity} className="rounded-2xl bg-[#E8F4F0] p-4 text-xs font-semibold text-[#145B52]"><Heart className="mb-2 h-4 w-4"/>{activity}</div>)}
          </div>
        </section>
      )}

      {section === 'risk' && (
        <div className="space-y-4">
          <div className="surface-card flex items-start gap-3 rounded-3xl p-4 text-xs text-slate-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              Las actividades informales ofrecen ganancias rápidas, pero si te sancionan pagarás
              multa, bajarán tu karma y tendrás 1 día de pausa laboral.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {HUSTLE_OPTIONS.map((opt) => (
              <div
                key={opt.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="font-mono-num text-xs text-amber-800">
                    Riesgo {Math.round(opt.riskChance * 100)}% · Multa {formatBaht(opt.fineAmount)}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{opt.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {opt.description}
                  </p>
                  <div className="font-mono-num mt-3 text-xs font-semibold text-[#0B6E69]">
                    Posible ganancia: {formatBaht(opt.rewardMin)} – {formatBaht(opt.rewardMax)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAttemptHustle(opt.id)}
                  className="tap-spring mt-4 h-11 w-full rounded-2xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Intentar ({opt.energyCost} energía)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'backup' && (
        <div className="surface-card rounded-3xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Guardado offline y copia de seguridad
          </h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            Todo tu progreso se guarda automáticamente en este dispositivo para cargar al instante
            sin conexión. También puedes exportar o restaurar un respaldo en formato JSON.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onExportSave}
              className="tap-spring inline-flex h-11 items-center gap-2 rounded-2xl bg-[#0B6E69] px-5 text-xs font-semibold text-white hover:bg-[#095955]"
            >
              <Download className="h-4 w-4" />
              <span>Exportar partida</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tap-spring inline-flex h-11 items-center gap-2 rounded-2xl bg-slate-100 px-5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
            >
              <Upload className="h-4 w-4" />
              <span>Importar respaldo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>
      )}
    </div>
  );
};
