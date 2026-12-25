import React, { useState } from 'react';
import { X } from 'lucide-react';
import { STARTING_BACKGROUNDS } from '../data/names';
import { formatBaht } from '../hooks/useGameStore';
import { LifeEventCard, LifeEventChoice } from '../types/game';

interface EventModalProps {
  event: LifeEventCard;
  onChoose: (choice: LifeEventChoice) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onChoose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-sm sm:items-center">
      <div className="liquid-glass anim-sheet w-full max-w-md rounded-3xl p-6 text-slate-900">
        <div className="text-xs font-medium text-[#0B6E69]">{event.kicker}</div>
        <h2 className="mt-1 text-xl font-bold tracking-tight">{event.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{event.description}</p>

        <div className="mt-5 space-y-2.5">
          {event.choices.map((choice) => (
            <button
              key={choice.label}
              type="button"
              onClick={() => onChoose(choice)}
              className="tap-spring flex min-h-[48px] w-full flex-col items-start rounded-2xl bg-white/80 px-4 py-3 text-left ring-1 ring-slate-900/5 hover:bg-white"
            >
              <span className="text-sm font-semibold text-slate-900">{choice.label}</span>
              <span className="mt-0.5 text-xs text-slate-500">
                {[
                  choice.baht ? `${choice.baht > 0 ? '+' : ''}${formatBaht(choice.baht)}` : null,
                  choice.sanuk ? `${choice.sanuk > 0 ? '+' : ''}${choice.sanuk} ánimo` : null,
                  choice.karma ? `+${choice.karma} karma` : null,
                  choice.reputation ? `+${choice.reputation} rep` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Ver resultado'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface NewLifeModalProps {
  onClose: () => void;
  onStart: (backgroundId: string, customName: string) => void;
}

export const NewLifeModal: React.FC<NewLifeModalProps> = ({ onClose, onStart }) => {
  const [selectedBg, setSelectedBg] = useState(STARTING_BACKGROUNDS[0].id);
  const [customName, setCustomName] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="liquid-glass anim-sheet w-full max-w-lg rounded-3xl p-6 text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Comenzar nueva vida</h2>
            <p className="mt-1 text-xs text-slate-600">
              Elige tu punto de partida o deja el nombre en blanco para generar uno al azar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-600 hover:text-slate-900"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mt-4 block">
          <span className="text-xs font-medium text-slate-700">Nombre (opcional)</span>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Ej. Niran Srisuk"
            className="mt-1.5 h-11 w-full rounded-2xl bg-white/80 px-4 text-sm text-slate-900 outline-none ring-1 ring-slate-900/10 focus:ring-2 focus:ring-[#0B6E69]"
          />
        </label>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {STARTING_BACKGROUNDS.map((bg) => {
            const active = bg.id === selectedBg;
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => setSelectedBg(bg.id)}
                className={`tap-spring rounded-2xl p-3.5 text-left transition ${
                  active
                    ? 'bg-[#0B6E69] text-white'
                    : 'bg-white/70 text-slate-800 hover:bg-white'
                }`}
              >
                <div className="text-sm font-semibold">{bg.title}</div>
                <div
                  className={`font-mono-num mt-0.5 text-xs ${
                    active ? 'text-white/85' : 'text-[#0B6E69]'
                  }`}
                >
                  {formatBaht(bg.startingBaht)} inicial
                </div>
                <p
                  className={`mt-1 text-xs leading-snug ${
                    active ? 'text-white/80' : 'text-slate-600'
                  }`}
                >
                  {bg.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="tap-spring h-11 flex-1 rounded-2xl bg-white/75 text-xs font-semibold text-slate-700 hover:bg-white"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onStart(selectedBg, customName);
              onClose();
            }}
            className="tap-spring h-11 flex-1 rounded-2xl bg-[#0B6E69] text-xs font-semibold text-white hover:bg-[#095955]"
          >
            Iniciar historia
          </button>
        </div>
      </div>
    </div>
  );
};
