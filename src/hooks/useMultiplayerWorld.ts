import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterAppearance } from '../types/game';
import { getValidSession, type GameAuthSession } from '../services/supabaseAuth';
import { fetchWorldMessages, sendWorldMessage, WorldRealtimeConnection, type WorldMessage, type WorldPlayer } from '../services/supabaseRealtime';

export function useMultiplayerWorld(worldKey: string | null, playerName: string, appearance: CharacterAppearance) {
  const [session, setSession] = useState<GameAuthSession | null>(null);
  const [players, setPlayers] = useState<WorldPlayer[]>([]);
  const [messages, setMessages] = useState<WorldMessage[]>([]);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [error, setError] = useState('');
  const connectionRef = useRef<WorldRealtimeConnection | null>(null);
  const latestProfile = useRef({ playerName, appearance });
  latestProfile.current = { playerName, appearance };

  useEffect(() => {
    let alive = true;
    const refresh = () => getValidSession().then(value => { if (alive) setSession(value); }).catch(() => { if (alive) setSession(null); });
    refresh();
    const onAuth = () => refresh();
    window.addEventListener('sawasdee-auth-changed', onAuth);
    window.addEventListener('focus', onAuth);
    return () => { alive = false; window.removeEventListener('sawasdee-auth-changed', onAuth); window.removeEventListener('focus', onAuth); };
  }, []);

  useEffect(() => {
    if (!worldKey || !session) {
      connectionRef.current?.close();
      connectionRef.current = null;
      setPlayers([]);
      setStatus('disconnected');
      return;
    }
    let alive = true;
    setError('');
    setMessages([]);
    fetchWorldMessages(worldKey, session).then(rows => { if (alive) setMessages(rows); }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'No se pudo cargar el chat.'); });
    const connection = new WorldRealtimeConnection(worldKey, session, playerName, appearance, {
      onPlayers: next => { if (alive) setPlayers(next); },
      onMessage: message => { if (alive) setMessages(prev => prev.some(m => m.id === message.id) ? prev : [...prev, message].slice(-60)); },
      onStatus: (next, detail) => { if (alive) { setStatus(next); if (detail) setError(detail); } },
    });
    connectionRef.current = connection;
    return () => {
      alive = false;
      connection.close();
      if (connectionRef.current === connection) connectionRef.current = null;
    };
  }, [worldKey, session?.user.id, session?.access_token, playerName, appearance]);

  const publishPosition = useCallback((x: number, z: number, rotation: number) => {
    connectionRef.current?.publishPosition(x, z, rotation);
  }, []);

  const sendMessage = useCallback(async (body: string) => {
    if (!worldKey || !session) throw new Error('Inicia sesión para participar en el mundo online.');
    try {
      const message = await sendWorldMessage(worldKey, session, playerName, body);
      setMessages(prev => [...prev.filter(m => m.id !== message.id), message].slice(-60));
      connectionRef.current?.publishChat(message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo enviar el mensaje.');
      throw cause;
    }
  }, [worldKey, session, playerName]);

  return { session, players, messages, status, error, publishPosition, sendMessage };
}
