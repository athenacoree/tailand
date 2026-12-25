import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker safely only in production builds (never against Vite dev server)
if (import.meta.env.PROD) {
  try {
    registerSW({
      immediate: false,
      onRegisterError: () => {
        // Silently ignore SW registration errors in restricted or subpath environments
      },
    });
  } catch {
    // Ignore if serviceWorker is unsupported
  }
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
