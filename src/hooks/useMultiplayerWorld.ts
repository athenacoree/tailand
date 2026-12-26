import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterAppearance } from '../types/game';
import { getValidSession, signInAnonymously, type GameAuthSession } from '../services/supabaseAuth';
import { fetchCallSignalById, fetchDirectMessageById, fetchDirectMessages, fetchWorldMessages, persistCallSignal, sendDirectMessage as persistDirectMessage, sendWorldMessage, WorldRealtimeConnection, type WorldCallSignal, type WorldDirectMessage, type WorldMessage, type WorldPlayer } from '../services/supabaseRealtime';

type CallState = 'idle' | 'calling' | 'ringing' | 'connecting' | 'connected';
export function useMultiplayerWorld(worldKey: string | null, playerName: string, appearance: CharacterAppearance, visibleInCity: boolean) {
  const [session, setSession] = useState<GameAuthSession | null>(null);
  const [players, setPlayers] = useState<WorldPlayer[]>([]);
  const [messages, setMessages] = useState<WorldMessage[]>([]);
  const [directMessages, setDirectMessages] = useState<WorldDirectMessage[]>([]);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [error, setError] = useState('');
  const [callState, setCallState] = useState<CallState>('idle');
  const callStateRef = useRef<CallState>('idle');
  callStateRef.current = callState;
  const [callPeerName, setCallPeerName] = useState('');
  const [incomingCall, setIncomingCall] = useState<{ userId: string; name: string } | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const connectionRef = useRef<WorldRealtimeConnection | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remotePeerRef = useRef<{ userId: string; name: string } | null>(null);
  const pendingOfferRef = useRef<WorldCallSignal | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const closePeer = useCallback(() => {
    peerRef.current?.close();
    peerRef.current = null;
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    setRemoteStream(null);
    setIncomingCall(null);
    setCallState('idle');
    setCallPeerName('');
    remotePeerRef.current = null;
    pendingOfferRef.current = null;
    pendingIceRef.current = [];
  }, []);

  const sendSignal = useCallback(async (toUserId: string, toName: string, kind: WorldCallSignal['kind'], data?: Record<string, unknown>) => {
    if (!session) throw new Error('Inicia sesión para llamar.');
    if (!connectionRef.current) throw new Error('No estás conectado al mundo online.');
    const stored = await persistCallSignal(session, toUserId, playerName, kind, data);
    connectionRef.current.publishCallSignal(stored.id, stored.recipient_id);
    void toName;
  }, [session, playerName]);

  const makePeer = useCallback(async (peer: { userId: string; name: string }) => {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Las llamadas necesitan HTTPS y permiso para usar el micrófono.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    localStreamRef.current = stream;
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    peerRef.current = pc;
    remotePeerRef.current = peer;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = event => {
      if (event.streams[0]) setRemoteStream(event.streams[0]);
    };
    pc.onicecandidate = event => {
      if (event.candidate) {
        void sendSignal(peer.userId, peer.name, 'ice', { candidate: event.candidate.toJSON() }).catch(() => { /* connection may be closing */ });
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setCallState('connected');
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') closePeer();
    };
    return pc;
  }, [closePeer, sendSignal]);

  const handleCallSignal = useCallback(async (signal: WorldCallSignal) => {
    try {
      if (signal.kind === 'offer') {
        if (callStateRef.current !== 'idle') {
          void sendSignal(signal.fromUserId, signal.fromName, 'reject').catch(() => {});
          return;
        }
        pendingOfferRef.current = signal;
        remotePeerRef.current = { userId: signal.fromUserId, name: signal.fromName };
        setIncomingCall({ userId: signal.fromUserId, name: signal.fromName });
        setCallPeerName(signal.fromName);
        setCallState('ringing');
      } else if (signal.kind === 'answer') {
        const description = signal.data?.description as RTCSessionDescriptionInit | undefined;
        if (peerRef.current && description) {
          await peerRef.current.setRemoteDescription(new RTCSessionDescription(description));
          for (const candidate of pendingIceRef.current.splice(0)) await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
          setCallState('connecting');
        }
      } else if (signal.kind === 'ice') {
        const candidate = signal.data?.candidate as RTCIceCandidateInit | undefined;
        if (candidate) {
          if (peerRef.current?.remoteDescription) await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
          else pendingIceRef.current.push(candidate);
        }
      } else if (signal.kind === 'hangup' || signal.kind === 'reject') {
        closePeer();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo establecer la llamada.');
      closePeer();
    }
  }, [closePeer, sendSignal]);

  useEffect(() => {
    let alive = true;
    let guestSignIn: Promise<GameAuthSession> | null = null;

    const refresh = async () => {
      try {
        const existing = await getValidSession();
        if (!alive) return;
        if (existing) {
          setSession(existing);
          return;
        }

        // A Supabase anonymous session gives each visitor a temporary player ID.
        // No email, password, or permanent account is requested from the player.
        if (!guestSignIn) guestSignIn = signInAnonymously();
        const guest = await guestSignIn;
        if (alive) {
          setSession(guest);
          setError('');
        }
      } catch (cause) {
        if (alive) {
          setSession(null);
          setError(cause instanceof Error
            ? cause.message
            : 'No se pudo entrar como invitado. Comprueba que Anonymous Sign-ins esté habilitado en Supabase.');
        }
      } finally {
        guestSignIn = null;
      }
    };

    void refresh();
    const onAuth = () => { void refresh(); };
    window.addEventListener('sawasdee-auth-changed', onAuth);
    window.addEventListener('focus', onAuth);
    return () => {
      alive = false;
      window.removeEventListener('sawasdee-auth-changed', onAuth);
      window.removeEventListener('focus', onAuth);
    };
  }, []);

  useEffect(() => {
    if (!worldKey || !session) {
      connectionRef.current?.close();
      connectionRef.current = null;
      setPlayers([]);
      setStatus('disconnected');
      closePeer();
      return;
    }
    let alive = true;
    setError('');
    setMessages([]);
    setDirectMessages([]);
    fetchDirectMessages(session).then(rows => { if (alive) setDirectMessages(rows); }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'No se pudieron cargar los mensajes privados.'); });
    fetchWorldMessages(worldKey, session).then(rows => { if (alive) setMessages(rows); }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'No se pudo cargar el chat.'); });
    const connection = new WorldRealtimeConnection(worldKey, session, playerName, appearance, visibleInCity, {
      onPlayers: next => { if (alive) setPlayers(next); },
      onMessage: message => { if (alive) setMessages(prev => prev.some(m => m.id === message.id) ? prev : [...prev, message].slice(-60)); },
      onDirectMessageNotification: messageId => { void fetchDirectMessageById(session, messageId).then(message => { if (alive && message) setDirectMessages(prev => prev.some(m => m.id === message.id) ? prev : [...prev, message].slice(-200)); }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'No se pudo recibir el mensaje privado.'); }); },
      onCallSignalNotification: signalId => { void fetchCallSignalById(session, signalId).then(signal => { if (alive && signal) void handleCallSignal(signal); }).catch(e => { if (alive) setError(e instanceof Error ? e.message : 'No se pudo recibir la señal de llamada.'); }); },
      onStatus: (next, detail) => { if (alive) { setStatus(next); if (detail) setError(detail); } },
    });
    connectionRef.current = connection;
    return () => {
      alive = false;
      connection.close();
      if (connectionRef.current === connection) connectionRef.current = null;
      closePeer();
    };
  }, [worldKey, session?.user.id, session?.access_token, playerName, appearance, visibleInCity, handleCallSignal, closePeer]);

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

  const sendPrivateMessage = useCallback(async (recipientId: string, body: string) => {
    if (!session) throw new Error('Inicia sesión para enviar mensajes privados.');
    const message = await persistDirectMessage(session, recipientId, body);
    setDirectMessages(prev => prev.some(m => m.id === message.id) ? prev : [...prev, message].slice(-200));
    connectionRef.current?.publishDirectMessage(message);
    return message;
  }, [session]);

  const startCall = useCallback(async (player: WorldPlayer) => {
    if (!session || status !== 'connected') throw new Error('Conéctate al mundo antes de llamar.');
    if (callState !== 'idle') throw new Error('Ya tienes una llamada activa.');
    try {
      setError('');
      setCallPeerName(player.name);
      setCallState('calling');
      const pc = await makePeer({ userId: player.userId, name: player.name });
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal(player.userId, player.name, 'offer', { description: pc.localDescription?.toJSON() });
    } catch (cause) {
      closePeer();
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar la llamada. Revisa el permiso del micrófono.');
      throw cause;
    }
  }, [session, status, callState, makePeer, sendSignal, closePeer]);

  const acceptCall = useCallback(async () => {
    const offer = pendingOfferRef.current;
    const peer = remotePeerRef.current;
    if (!offer || !peer) return;
    try {
      const pc = await makePeer(peer);
      const description = offer.data?.description as RTCSessionDescriptionInit | undefined;
      if (!description) throw new Error('La invitación de llamada no es válida.');
      await pc.setRemoteDescription(new RTCSessionDescription(description));
      for (const candidate of pendingIceRef.current.splice(0)) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await sendSignal(peer.userId, peer.name, 'answer', { description: pc.localDescription?.toJSON() });
      setIncomingCall(null);
      setCallState('connecting');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo aceptar la llamada. Comprueba el micrófono.');
      closePeer();
    }
  }, [makePeer, sendSignal, closePeer]);

  const rejectCall = useCallback(() => {
    const peer = remotePeerRef.current;
    if (peer) void sendSignal(peer.userId, peer.name, 'reject').catch(() => { /* offline */ });
    closePeer();
  }, [sendSignal, closePeer]);

  const endCall = useCallback(() => {
    const peer = remotePeerRef.current;
    if (peer) void sendSignal(peer.userId, peer.name, 'hangup').catch(() => { /* offline */ });
    closePeer();
  }, [sendSignal, closePeer]);

  return { session, players, messages, directMessages, status, error, publishPosition, sendMessage, sendPrivateMessage, startCall, callState, callPeerName, incomingCall, remoteStream, acceptCall, rejectCall, endCall };
}
