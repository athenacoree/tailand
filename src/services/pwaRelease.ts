export interface ReleaseAsset { path: string; size: number; hash: string; }
export interface ReleaseManifest { version: string; assets: ReleaseAsset[]; }
export interface PwaUpdateInfo { version: string; bytes: number; files: number; manifest: ReleaseManifest; }

const RELEASE_KEY = 'sawasdee-life-release-manifest-v1';

export async function fetchReleaseManifest(): Promise<ReleaseManifest | null> {
  try {
    const url = new URL(`${import.meta.env.BASE_URL}release-manifest.json`, document.baseURI);
    url.searchParams.set('check', String(Date.now()));
    const response = await fetch(url.href, { cache: 'no-store' });
    if (!response.ok) return null;
    const value = await response.json() as ReleaseManifest;
    if (!value || typeof value.version !== 'string' || !Array.isArray(value.assets)) return null;
    return value;
  } catch {
    return null;
  }
}

export async function initializeReleaseBaseline(): Promise<void> {
  const manifest = await fetchReleaseManifest();
  if (!manifest) return;
  try {
    if (!localStorage.getItem(RELEASE_KEY)) {
      localStorage.setItem(RELEASE_KEY, JSON.stringify(manifest));
    }
  } catch {
    // Updates still work when storage is unavailable; only the size estimate is omitted.
  }
}

export async function getPwaUpdateInfo(): Promise<PwaUpdateInfo | null> {
  const manifest = await fetchReleaseManifest();
  if (!manifest) return null;
  try {
    const raw = localStorage.getItem(RELEASE_KEY);
    if (!raw) {
      localStorage.setItem(RELEASE_KEY, JSON.stringify(manifest));
      return { version: manifest.version, bytes: 0, files: 0, manifest };
    }
    const previous = JSON.parse(raw) as ReleaseManifest;
    const oldAssets = new Map((previous.assets ?? []).map((asset) => [asset.path, asset.hash]));
    const changed = manifest.assets.filter((asset) => oldAssets.get(asset.path) !== asset.hash);
    return {
      version: manifest.version,
      bytes: changed.reduce((total, asset) => total + Math.max(0, asset.size || 0), 0),
      files: changed.length,
      manifest,
    };
  } catch {
    return { version: manifest.version, bytes: 0, files: 0, manifest };
  }
}

export function saveReleaseBaseline(manifest: ReleaseManifest): void {
  try { localStorage.setItem(RELEASE_KEY, JSON.stringify(manifest)); } catch { /* optional estimate cache */ }
}

export function formatReleaseBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
