import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone, PhoneOff, Users, X, PhoneIncoming } from 'lucide-react';
import type { WorldMessage, WorldPlayer } from '../services/supabaseRealtime';

type CallState = 'idle' | 'calling' | 'ringing' | 'connecting' | 'connected';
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
  onCallPlayer: (player: WorldPlayer) => Promise<void>;
  callState: CallState;
  callPeerName: string;
  incomingCall: { userId: string; name: string } | null;
  remoteStream: MediaStream | null;
  onAcceptCall: () => Promise<void>;
  onRejectCall: () => void;
  onEndCall: () => void;
}
export function MultiplayerPanel({ open, onClose, authenticated, players, messages, status, error, onSend, onOpenAccount, worldLabel, currentUserId, onCallPlayer, callState, callPeerName, incomingCall, remoteStream, onAcceptCall, onRejectCall, onEndCall }: Props) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length, open]);
  useEffect(() => { if (audioRef.current) audioRef.current.srcObject = remoteStream; }, [remoteStream]);
  if (!open) return null;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    try { await onSend(draft); setDraft(''); } catch { /* parent displays connection error */ }
    finally { setSending(false); }
  };
  const inviteText = `¡Ven a jugar Sawasdee Life conmigo! Entra al mismo mundo y nos vemos en ${worldLabel}: ${window.location.href}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/25 p-2 sm:items-center sm:p-5" onClick={onClose}>
      <section className="flex max-h-[min(82dvh,720px)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-2xl backdrop-blur-xl" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div><h2 className="text-sm font-bold text-slate-900">Mundo compartido</h2><p className="text-[11px] text-slate-500">{worldLabel} · {status === 'connected' ? 'Conectado' : status === 'connecting' ? 'Conectando…' : 'Desconectado'}</p></div>
          <div className="flex items-center gap-2"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366]/12 px-2.5 py-1.5 text-[10px] font-bold text-[#128C4A]">Invitar por WhatsApp</a><button type="button" onClick={onClose} className="rounded-full bg-slate-100 p-2 text-slate-600" aria-label="Cerrar"><X className="h-4 w-4" /></button></div>
        </header>
        {!authenticated ? (
          <div className="p-5 text-center"><Users className="mx-auto mb-2 h-8 w-8 text-teal-700" /><p className="text-sm font-semibold text-slate-800">No se pudo conectar como invitado al mundo online.</p><p className="mt-1 text-xs text-slate-500">Puedes seguir jugando sin cuenta; la conexión online se reintentará al recuperar la sesión.</p><button type="button" onClick={onOpenAccount} className="mt-4 rounded-xl bg-[#0B6E69] px-4 py-2 text-xs font-semibold text-white">Opciones de cuenta</button></div>
        ) : (
          <>
            <div className="border-b border-slate-100 px-4 py-2">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-700"><Users className="h-3.5 w-3.5 text-teal-700" /> Jugadores conectados ({players.length + 1})</div>
              <div className="flex flex-col gap-1.5">
                <span className="self-start rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-800">Tú</span>
                {players.map(p => <div key={p.userId} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5"><span className="truncate text-[11px] font-medium text-slate-700">{p.name}</span><button type="button" onClick={() => { void onCallPlayer(p).catch(() => {}); }} disabled={callState !== 'idle' || status !== 'connected'} className="inline-flex items-center gap-1 rounded-full bg-[#0B6E69] px-2.5 py-1 text-[10px] font-semibold text-white disabled:opacity-40"><Phone className="h-3 w-3" /> Llamar</button></div>)}
                {players.length === 0 && <span className="text-[10px] text-slate-400">No hay otros jugadores en esta zona todavía.</span>}
              </div>
            </div>
            {incomingCall && (
              <div className="mx-3 mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900"><PhoneIncoming className="h-4 w-4" /> {incomingCall.name} te está llamando</div>
                <div className="mt-2 flex gap-2"><button type="button" onClick={() => { void onAcceptCall(); }} className="flex-1 rounded-xl bg-[#0B6E69] py-2 text-[11px] font-bold text-white">Aceptar</button><button type="button" onClick={onRejectCall} className="flex-1 rounded-xl bg-white py-2 text-[11px] font-bold text-slate-700">Rechazar</button></div>
              </div>
            )}
            {callState !== 'idle' && (
              <div className="mx-3 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-3 py-2.5 text-white">
                <div><p className="text-[11px] font-bold">{callState === 'calling' ? 'Llamando…' : callState === 'ringing' ? 'Llamada entrante' : callState === 'connected' ? 'Llamada conectada' : 'Conectando llamada'}</p><p className="text-[10px] text-white/65">{callPeerName} · audio</p></div>
                <button type="button" onClick={onEndCall} className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600" aria-label="Colgar"><PhoneOff className="h-4 w-4" /></button>
              </div>
            )}
            <audio ref={audioRef} autoPlay playsInline />
            <div className="min-h-28 flex-1 space-y-2 overflow-y-auto px-4 py-3">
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
