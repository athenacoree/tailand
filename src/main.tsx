import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

import { getPwaUpdateInfo, initializeReleaseBaseline } from './services/pwaRelease';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

// Offer the browser's native PWA installation prompt when it is supported.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  const installEvent = event as InstallPromptEvent;
  window.dispatchEvent(new CustomEvent('sawasdee:pwa-installable', {
    detail: {
      install: async () => {
        await installEvent.prompt();
        const choice = await installEvent.userChoice;
        return choice.outcome === 'accepted';
      },
    },
  }));
});

// Register in prompt mode: a new release is downloaded and staged, then the
// player decides when to reload into it. Existing game saves are never cleared.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void initializeReleaseBaseline().finally(() => {
    try {
      let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;
      updateSW = registerSW({
        immediate: true,
        onNeedRefresh: () => {
          void getPwaUpdateInfo().then((info) => {
            if (!info) return;
            window.dispatchEvent(new CustomEvent('sawasdee:pwa-update', {
              detail: {
                info,
                apply: async () => { await updateSW?.(true); },
              },
            }));
          });
        },
        onRegisteredSW: (_swUrl, registration) => {
          if (!registration) return;
          // Check for a published release regularly instead of waiting for a
          // browser's long default service-worker update interval.
          window.setInterval(() => { void registration.update().catch(() => undefined); }, 5 * 60 * 1000);
        },
        onRegisterError: () => {
          // The app remains usable even if service-worker installation is blocked.
        },
      });
    } catch {
      // The app remains usable in browsers with restricted service workers.
    }
  });
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Error inesperado' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            padding: '24px',
            textAlign: 'center',
            background: '#DCEFF2',
            color: '#0F172A',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#0B6E69' }}>
            Sawasdee tuvo un problema al cargar
          </div>
          <div style={{ fontSize: '13px', maxWidth: '340px', opacity: 0.78 }}>
            {this.state.message}
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              border: 'none',
              borderRadius: '999px',
              background: '#0B6E69',
              color: '#FFFFFF',
              padding: '10px 22px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
