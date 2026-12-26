import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Users, X } from 'lucide-react';
import type { WorldMessage, WorldPlayer } from '../services/supabaseRealtime';

interface Props {
  open: boolean;
  onClose: () => void;
  authenticated: boolean;
  players: WorldPlayer[];
  messages: WorldMessage[];
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  error: string;
  onSend: (message: string) => Promise<void>;
  onOpenAccount: () => void;
  worldLabel: string;
  currentUserId?: string;
}
export function MultiplayerPanel({ open, onClose, authenticated, players, messages, status, error, onSend, onOpenAccount, worldLabel, currentUserId }: Props) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, open]);
  if (!open) return null;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    try { await onSend(draft); setDraft(''); } catch { /* parent displays connection error */ }
    finally { setSending(false); }
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/25 p-2 sm:items-center sm:p-5" onClick={onClose}>
      <section className="flex max-h-[min(76dvh,680px)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-2xl backdrop-blur-xl" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div><h2 className="text-sm font-bold text-slate-900">Mundo compartido</h2><p className="text-[11px] text-slate-500">{worldLabel} · {status === 'connected' ? 'Conectado' : status === 'connecting' ? 'Conectando…' : 'Desconectado'}</p></div>
          <button type="button" onClick={onClose} className="rounded-full bg-slate-100 p-2 text-slate-600" aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </header>
        {!authenticated ? (
          <div className="p-5 text-center"><Users className="mx-auto mb-2 h-8 w-8 text-teal-700" /><p className="text-sm font-semibold text-slate-800">Inicia sesión para encontrarte con otros jugadores.</p><p className="mt-1 text-xs text-slate-500">Tu partida local seguirá siendo independiente.</p><button type="button" onClick={onOpenAccount} className="mt-4 rounded-xl bg-[#0B6E69] px-4 py-2 text-xs font-semibold text-white">Abrir cuenta</button></div>
        ) : (
          <>
            <div className="border-b border-slate-100 px-4 py-2"><div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-700"><Users className="h-3.5 w-3.5 text-teal-700" /> Jugadores conectados ({players.length + 1})</div><div className="flex gap-2 overflow-x-auto pb-1"><span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-800">Tú</span>{players.map(p => <span key={p.userId} className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-700">{p.name}</span>)}</div></div>
            <div className="min-h-32 flex-1 space-y-2 overflow-y-auto px-4 py-3">
              {messages.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Todavía no hay mensajes en esta zona.</p>}
              {messages.map(m => <div key={m.id} className={m.user_id === currentUserId ? 'ml-8 rounded-2xl bg-teal-50 p-2.5' : 'mr-8 rounded-2xl bg-slate-100 p-2.5'}><div className="mb-0.5 flex justify-between gap-2"><span className="text-[10px] font-bold text-slate-700">{m.player_name}</span><span className="text-[9px] text-slate-400">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div><p className="break-words text-xs text-slate-700">{m.body}</p></div>)}
              <div ref={bottomRef} />
            </div>
            {(error || status === 'error') && <p className="px-4 pb-2 text-[10px] text-rose-600">{error || 'Conexión interrumpida.'}</p>}
            <form onSubmit={submit} className="flex gap-2 border-t border-slate-100 p-3"><input value={draft} onChange={e => setDraft(e.target.value)} maxLength={300} placeholder="Escribe un mensaje…" className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-teal-600" /><button disabled={!draft.trim() || sending} className="rounded-xl bg-[#0B6E69] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><MessageCircle className="h-4 w-4" /></button></form>
          </>
        )}
      </section>
    </div>
  );
}
