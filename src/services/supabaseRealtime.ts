import type { CharacterAppearance } from '../types/game';
import type { GameAuthSession } from './supabaseAuth';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://akkotzmreadksrcuykhs.supabase.co';
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_iera0nuspNKNZp0BaXleOw_BRo5ocki';

export interface WorldPlayer {
  userId: string;
  name: string;
  appearance: CharacterAppearance;
  x: number;
  z: number;
  rotation: number;
  worldKey: string;
  visibleInCity?: boolean;
}
export interface WorldDirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
}
export interface WorldCallSignal {
  fromUserId: string;
  toUserId: string;
  fromName: string;
  kind: 'offer' | 'answer' | 'ice' | 'hangup' | 'reject';
  data?: Record<string, unknown>;
}
export interface WorldMessage {
  id: string;
  world_key: string;
  user_id: string;
  player_name: string;
  body: string;
  created_at: string;
}
interface Callbacks {
  onPlayers: (players: WorldPlayer[]) => void;
  onMessage: (message: WorldMessage) => void;
  onDirectMessageNotification: (messageId: string) => void;
  onCallSignalNotification: (signalId: string) => void;
  onStatus: (status: 'connecting' | 'connected' | 'disconnected' | 'error', error?: string) => void;
}
type PhoenixFrame = [string | null, string | null, string, string, Record<string, unknown>];
const clampName = (value: string) => value.trim().slice(0, 32) || 'Jugador';

export class WorldRealtimeConnection {
  private socket: WebSocket | null = null;
  private heartbeat: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private closed = false;
  private joined = false;
  private ref = 0;
  private latestPosition = { x: -8.6, z: 2.2, rotation: 0 };
  private lastSentPosition = { x: -8.6, z: 2.2, rotation: 0 };
  private players = new Map<string, WorldPlayer>();
  private readonly topic: string;

  constructor(
    private readonly worldKey: string,
    private readonly session: GameAuthSession,
    private readonly name: string,
    private readonly appearance: CharacterAppearance,
    private readonly visibleInCity: boolean,
    private readonly callbacks: Callbacks,
  ) {
    this.topic = `realtime:world:${worldKey}`;
    this.open();
  }

  private nextRef() { this.ref += 1; return String(this.ref); }
  private send(event: string, payload: Record<string, unknown>) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    const ref = this.nextRef();
    const frame: PhoenixFrame = [null, ref, this.topic, event, payload];
    this.socket.send(JSON.stringify(frame));
  }
  private open() {
    if (this.closed) return;
    this.callbacks.onStatus('connecting');
    const endpoint = SUPABASE_URL.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
    const url = `${endpoint}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`;
    const socket = new WebSocket(url);
    this.socket = socket;
    socket.onopen = () => {
      if (this.closed) return;
      this.send('phx_join', {
        access_token: this.session.access_token,
        config: {
          broadcast: { ack: true, self: true },
          presence: { key: this.session.user.id },
          private: true,
        },
      });
      this.heartbeat = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify([null, this.nextRef(), 'phoenix', 'heartbeat', {}]));
      }, 25000);
    };
    socket.onmessage = event => this.handleFrame(event.data);
    socket.onerror = () => this.callbacks.onStatus('error', 'No se pudo conectar al mundo online.');
    socket.onclose = () => {
      this.joined = false;
      if (this.heartbeat !== null) window.clearInterval(this.heartbeat);
      this.heartbeat = null;
      this.callbacks.onPlayers([]);
      if (this.closed) return;
      this.callbacks.onStatus('disconnected');
      const delay = Math.min(15000, 1000 * 2 ** this.reconnectAttempt++);
      this.reconnectTimer = window.setTimeout(() => this.open(), delay);
    };
  }
  private handleFrame(raw: unknown) {
    let frame: any;
    try { frame = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return; }
    if (!Array.isArray(frame) || frame.length < 5) return;
    const [, , topic, event, payload] = frame;
    if (topic !== this.topic && topic !== 'phoenix') return;
    if (event === 'phx_reply' && payload?.status === 'ok' && !this.joined) {
      this.joined = true;
      this.reconnectAttempt = 0;
      this.callbacks.onStatus('connected');
      this.send('presence', {
        event: 'track',
        payload: {
          userId: this.session.user.id,
          name: clampName(this.name),
          appearance: this.appearance,
          x: this.latestPosition.x,
          z: this.latestPosition.z,
          rotation: this.latestPosition.rotation,
          worldKey: this.worldKey,
          visibleInCity: this.visibleInCity,
        },
      });
      return;
    }
    if (event === 'presence_state') {
      this.players.clear();
      for (const metas of Object.values(payload || {}) as any[]) {
        for (const meta of (Array.isArray(metas) ? metas : [])) this.upsertPresence(meta);
      }
      this.emitPlayers();
      return;
    }
    if (event === 'presence_diff') {
      for (const metas of Object.values(payload?.joins || {}) as any[]) for (const meta of (Array.isArray(metas) ? metas : [])) this.upsertPresence(meta);
      for (const metas of Object.values(payload?.leaves || {}) as any[]) for (const meta of (Array.isArray(metas) ? metas : [])) {
        const id = meta?.userId || meta?.user_id;
        if (id) this.players.delete(id);
      }
      this.emitPlayers();
      return;
    }
    if (event === 'broadcast') {
      const data = (payload as any)?.payload || {};
      if ((payload as any)?.event === 'player_move' && data.userId && data.userId !== this.session.user.id) {
        const current = this.players.get(data.userId);
        if (current) this.players.set(data.userId, { ...current, x: Number(data.x), z: Number(data.z), rotation: Number(data.rotation) });
        else if (data.name && data.appearance) this.players.set(data.userId, { ...data, worldKey: this.worldKey });
        this.emitPlayers();
      }
      if ((payload as any)?.event === 'chat_message' && data.message) this.callbacks.onMessage(data.message as WorldMessage);
      if ((payload as any)?.event === 'direct_message' && data.id && data.recipient_id === this.session.user.id) this.callbacks.onDirectMessageNotification(String(data.id));
      if ((payload as any)?.event === 'call_signal' && data.id && data.recipient_id === this.session.user.id) this.callbacks.onCallSignalNotification(String(data.id));
    }
  }
  private upsertPresence(meta: any) {
    const id = meta?.userId || meta?.user_id;
    if (!id || id === this.session.user.id) return;
    const position = meta.position || meta;
    if (!meta.name || !meta.appearance) return;
    this.players.set(id, {
      userId: id,
      name: clampName(meta.name),
      appearance: meta.appearance,
      x: Number(position.x ?? -8.6),
      z: Number(position.z ?? 2.2),
      rotation: Number(position.rotation ?? 0),
      worldKey: this.worldKey,
      visibleInCity: meta.visibleInCity !== false,
    });
  }
  private emitPlayers() { this.callbacks.onPlayers([...this.players.values()]); }
  publishPosition(x: number, z: number, rotation: number) {
    this.latestPosition = { x, z, rotation };
    if (!this.joined) return;
    const moved = Math.hypot(x - this.lastSentPosition.x, z - this.lastSentPosition.z) > 0.12;
    const turned = Math.abs(rotation - this.lastSentPosition.rotation) > 0.12;
    if (!moved && !turned) return;
    this.lastSentPosition = { x, z, rotation };
    this.send('broadcast', {
      type: 'broadcast',
      event: 'player_move',
      payload: { userId: this.session.user.id, name: clampName(this.name), appearance: this.appearance, ...this.latestPosition },
    });
  }
  publishChat(message: WorldMessage) {
    if (!this.joined) return;
    this.send('broadcast', { type: 'broadcast', event: 'chat_message', payload: { message } });
  }
  publishDirectMessage(message: WorldDirectMessage) {
    if (!this.joined) return;
    this.send('broadcast', { type: 'broadcast', event: 'direct_message', payload: { id: message.id, recipient_id: message.recipient_id } });
  }
  publishCallSignal(signalId: string, recipientId: string) {
    if (!this.joined) throw new Error('No estás conectado al mundo online.');
    this.send('broadcast', { type: 'broadcast', event: 'call_signal', payload: { id: signalId, recipient_id: recipientId } });
  }
  close() {
    this.closed = true;
    if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
    if (this.heartbeat !== null) window.clearInterval(this.heartbeat);
    if (this.joined) this.send('presence', { event: 'untrack' });
    this.socket?.close();
    this.socket = null;
  }
}

export async function fetchWorldMessages(worldKey: string, session: GameAuthSession): Promise<WorldMessage[]> {
  const url = `${SUPABASE_URL}/rest/v1/world_messages?world_key=eq.${encodeURIComponent(worldKey)}&select=id,world_key,user_id,player_name,body,created_at&order=created_at.desc&limit=40`;
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error(`No se pudo cargar el chat (${response.status}).`);
  return (await response.json() as WorldMessage[]).reverse();
}
export async function sendWorldMessage(worldKey: string, session: GameAuthSession, playerName: string, body: string): Promise<WorldMessage> {
  const clean = body.trim().slice(0, 300);
  if (!clean) throw new Error('Escribe un mensaje.');
  const url = `${SUPABASE_URL}/rest/v1/world_messages`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ world_key: worldKey, user_id: session.user.id, player_name: clampName(playerName), body: clean }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || `No se pudo enviar el mensaje (${response.status}).`);
  return Array.isArray(payload) ? payload[0] as WorldMessage : payload as WorldMessage;
}

export async function fetchDirectMessages(session: GameAuthSession): Promise<WorldDirectMessage[]> {
  const uid = encodeURIComponent(session.user.id);
  const url = `${SUPABASE_URL}/rest/v1/player_direct_messages?or=(sender_id.eq.${uid},recipient_id.eq.${uid})&select=id,sender_id,recipient_id,body,created_at&order=created_at.asc&limit=200`;
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error(`No se pudieron cargar los mensajes privados (${response.status}).`);
  return await response.json() as WorldDirectMessage[];
}
export async function sendDirectMessage(session: GameAuthSession, recipientId: string, body: string): Promise<WorldDirectMessage> {
  const clean = body.trim().slice(0, 1000);
  if (!clean || recipientId === session.user.id) throw new Error('Selecciona otro jugador y escribe un mensaje.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/player_direct_messages`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ sender_id: session.user.id, recipient_id: recipientId, body: clean }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || `No se pudo enviar el mensaje privado (${response.status}).`);
  return Array.isArray(payload) ? payload[0] as WorldDirectMessage : payload as WorldDirectMessage;
}

export async function fetchDirectMessageById(session: GameAuthSession, messageId: string): Promise<WorldDirectMessage | null> {
  const url = `${SUPABASE_URL}/rest/v1/player_direct_messages?id=eq.${encodeURIComponent(messageId)}&select=id,sender_id,recipient_id,body,created_at&limit=1`;
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error(`No se pudo recibir el mensaje privado (${response.status}).`);
  const rows = await response.json() as WorldDirectMessage[];
  return rows[0] ?? null;
}

export async function persistCallSignal(session: GameAuthSession, recipientId: string, senderName: string, kind: WorldCallSignal['kind'], data?: Record<string, unknown>): Promise<{ id: string; recipient_id: string }> {
  if (recipientId === session.user.id) throw new Error('No puedes llamarte a ti mismo.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/player_call_signals`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ sender_id: session.user.id, recipient_id: recipientId, sender_name: clampName(senderName), kind, payload: data ?? null }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || `No se pudo señalizar la llamada (${response.status}).`);
  const row = Array.isArray(payload) ? payload[0] : payload;
  return { id: row.id as string, recipient_id: row.recipient_id as string };
}
export async function fetchCallSignalById(session: GameAuthSession, signalId: string): Promise<WorldCallSignal | null> {
  const url = `${SUPABASE_URL}/rest/v1/player_call_signals?id=eq.${encodeURIComponent(signalId)}&select=id,sender_id,recipient_id,sender_name,kind,payload&limit=1`;
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error(`No se pudo recibir la señal de llamada (${response.status}).`);
  const rows = await response.json() as Array<{ sender_id: string; recipient_id: string; sender_name: string; kind: WorldCallSignal['kind']; payload?: Record<string, unknown> | null }>;
  const row = rows[0];
  return row ? { fromUserId: row.sender_id, toUserId: row.recipient_id, fromName: row.sender_name, kind: row.kind, data: row.payload ?? undefined } : null;
}
