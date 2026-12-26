import type { GameState } from '../types/game';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://akkotzmreadksrcuykhs.supabase.co';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_iera0nuspNKNZp0BaXleOw_BRo5ocki';
const QUEUE_KEY = 'sawasdee_sync_queue_v1';
export type SyncStatus = 'disabled' | 'offline' | 'ready' | 'error';
type QueuedSave = { playerId: string; state: GameState; updatedAt: string };
function readQueue(): QueuedSave[] {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as QueuedSave[]; } catch { return []; }
}
function writeQueue(queue: QueuedSave[]) { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(queue)); } catch { /* local save remains authoritative */ } }
export function getSyncStatus(): SyncStatus {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return 'disabled';
  return navigator.onLine ? 'ready' : 'offline';
}
async function request(path: string, accessToken: string, init: RequestInit = {}) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
      ...init.headers,
    },
  });
  if (!response.ok) throw new Error(`Supabase respondió ${response.status}: ${await response.text()}`);
  return response;
}
export async function saveGameToCloud(playerId: string, state: GameState, accessToken: string): Promise<void> {
  const save = { player_id: playerId, save_data: state, updated_at: new Date().toISOString() };
  if (!navigator.onLine) { writeQueue([...readQueue().filter(x => x.playerId !== playerId), { playerId, state, updatedAt: save.updated_at }]); return; }
  await request('game_saves?on_conflict=player_id', accessToken, {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(save),
  });
  writeQueue(readQueue().filter(x => x.playerId !== playerId));
}
export async function loadGameFromCloud(playerId: string, accessToken: string): Promise<GameState | null> {
  const response = await request(`game_saves?player_id=eq.${encodeURIComponent(playerId)}&select=save_data&limit=1`, accessToken);
  const rows = await response.json() as Array<{ save_data: GameState }>;
  return rows[0]?.save_data ?? null;
}
export async function flushOfflineSaves(accessToken: string): Promise<void> {
  for (const queued of readQueue()) await saveGameToCloud(queued.playerId, queued.state, accessToken);
}
