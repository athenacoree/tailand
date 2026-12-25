import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineToast: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="liquid-glass anim-toast fixed top-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-slate-800 whitespace-nowrap"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700" />
      <span>Modo sin conexión · Progreso guardado localmente</span>
    </div>
  );
};
