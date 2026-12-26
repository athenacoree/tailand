const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://akkotzmreadksrcuykhs.supabase.co';
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_iera0nuspNKNZp0BaXleOw_BRo5ocki';
const SESSION_KEY = 'sawasdee_supabase_session_v1';

export interface GameAuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
}
function storeSession(session: GameAuthSession | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event('sawasdee-auth-changed'));
  } catch { /* local play remains available */ }
}
export function readStoredSession(): GameAuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as GameAuthSession;
    return value?.access_token && value?.refresh_token && value?.user?.id ? value : null;
  } catch { return null; }
}
async function authRequest(path: string, body?: unknown, token?: string) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: body === undefined && !token ? 'GET' : 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || `Supabase Auth ${response.status}`);
  return payload;
}
function normalizeSession(data: any): GameAuthSession | null {
  if (!data?.access_token || !data?.refresh_token || !data?.user?.id) return null;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
    user: { id: data.user.id, email: data.user.email },
  };
}
export async function signInAnonymously() {
  const data = await authRequest('signup', {});
  const session = normalizeSession(data);
  if (!session) throw new Error('El servidor no permitió crear una sesión de invitado. Comprueba que Anonymous Sign-ins esté habilitado en Supabase.');
  storeSession(session);
  return session;
}
export async function signInWithPassword(email: string, password: string) {
  const data = await authRequest('token?grant_type=password', { email: email.trim(), password });
  const session = normalizeSession(data);
  if (!session) throw new Error('No se recibió una sesión. Comprueba el correo y la verificación de cuenta.');
  storeSession(session);
  return session;
}
export async function signUpWithPassword(email: string, password: string) {
  const data = await authRequest(`signup?redirect_to=${encodeURIComponent(window.location.origin)}`, { email: email.trim(), password });
  const session = normalizeSession(data);
  if (session) storeSession(session);
  return { session, confirmationRequired: !session };
}
export async function getValidSession(): Promise<GameAuthSession | null> {
  const current = readStoredSession();
  if (!current) return null;
  if (current.expires_at > Math.floor(Date.now() / 1000) + 90) return current;
  try {
    const data = await authRequest('token?grant_type=refresh_token', { refresh_token: current.refresh_token });
    const refreshed = normalizeSession(data);
    if (!refreshed) throw new Error('No se pudo renovar la sesión.');
    storeSession(refreshed);
    return refreshed;
  } catch (error) {
    if (error instanceof TypeError) return current;
    storeSession(null);
    return null;
  }
}
export async function signOutGameAccount() {
  const session = readStoredSession();
  if (session) {
    try { await authRequest('logout', undefined, session.access_token); } catch { /* clear local session even if offline */ }
  }
  storeSession(null);
}
export async function gameRest(path: string, session: GameAuthSession, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || payload?.details || payload?.hint || `Supabase Database ${response.status}`);
  return payload;
}
