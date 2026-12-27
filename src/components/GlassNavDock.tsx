import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Coffee,
  Coins,
  Flame,
  Flower2,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  MessageCircle,
  Cloud,
  MoreHorizontal,
  MoreVertical,
  Shirt,
  Sparkles,
  Store,
  Trees,
  Users,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export type DockMenuAction =
  | 'enter_park'
  | 'enter_store'
  | 'enter_university'
  | 'overview'
  | 'housing'
  | 'wardrobe'
  | 'resources'
  | 'jobs'
  | 'market'
  | 'cafe'
  | 'muaythai'
  | 'spa'
  | 'bank'
  | 'government'
  | 'hospital'
  | 'social'
  | 'nextDay'
  | 'actions'
  | 'properties'
  | 'studio';

export interface DockNotification {
  id: string;
  title: string;
  subtitle: string;
  tone?: 'neutral' | 'positive' | 'gold' | 'warning';
  onClick?: () => void;
}

interface GlassNavDockProps {
  onSelectMenuAction: (action: DockMenuAction) => void;
  notifications: DockNotification[];
  unreadCount: number;
  onMarkNotificationsRead?: () => void;
  dockPosition: 'bottom' | 'left';
  onChangeDockPosition: (position: 'bottom' | 'left') => void;
  lifeNeeds: { hunger: number; sleep: number; fatigue: number; motivation: number };
  day: number;
  onRest: () => void;
  onSleep: () => void;
  onOpenAccount: () => void;
  onOpenMultiplayer: () => void;
  onlineCount: number;
  multiplayerConnected: boolean;
}

interface MenuItemDef {
  id: DockMenuAction;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

// 13 functions -> clean pages of strictly 3 independent floating bubbles
const MENU_ITEMS: MenuItemDef[] = [
  { id: 'studio', label: 'Estudio Avatar 3D', icon: Shirt, accentClass: 'text-[#cb4a7c]' },
  { id: 'actions', label: 'Escenas y Emociones', icon: Sparkles, accentClass: 'text-[#cb4a7c]' },
  { id: 'properties', label: 'Propiedades y Renta', icon: Home, accentClass: 'text-[#C88A1E]' },
  { id: 'enter_university', label: 'Chula Univ. 3D', icon: GraduationCap, accentClass: 'text-[#DE5B8D]' },
  { id: 'enter_store', label: 'Tienda y autos', icon: Store, accentClass: 'text-[#C65341]' },
  { id: 'enter_park', label: 'Parque Lumpini 3D', icon: Trees, accentClass: 'text-[#0B6E69]' },
  { id: 'housing', label: 'Casas y villas', icon: Home, accentClass: 'text-[#0B6E69]' },
  { id: 'wardrobe', label: 'Ropa y estilo', icon: Shirt, accentClass: 'text-[#0B6E69]' },
  { id: 'resources', label: 'Descarga de recursos', icon: Download, accentClass: 'text-[#0B6E69]' },
  { id: 'cafe', label: 'Café Cha Yen', icon: Coffee, accentClass: 'text-[#D97706]' },
  { id: 'muaythai', label: 'Club Muay Thai', icon: Flame, accentClass: 'text-rose-700' },
  { id: 'spa', label: 'Spa Nuad Thai', icon: Flower2, accentClass: 'text-[#0B6E69]' },
  { id: 'jobs', label: 'Carrera y cursos', icon: Briefcase, accentClass: 'text-[#C88A1E]' },
  { id: 'market', label: 'Mercado y ciudad', icon: Building2, accentClass: 'text-[#0B6E69]' },
  { id: 'bank', label: 'Banco y monedas', icon: Coins, accentClass: 'text-[#C88A1E]' },
  { id: 'hospital', label: 'Hospital y salud', icon: HeartPulse, accentClass: 'text-emerald-700' },
  { id: 'government', label: 'Parlamento', icon: Landmark, accentClass: 'text-slate-700' },
  { id: 'social', label: 'Social y amigos', icon: Users, accentClass: 'text-[#0B6E69]' },
];

const PAGE_SIZE = 3;
const TOTAL_PAGES = Math.ceil(MENU_ITEMS.length / PAGE_SIZE);

export const GlassNavDock: React.FC<GlassNavDockProps> = ({
  onSelectMenuAction,
  notifications,
  unreadCount,
  onMarkNotificationsRead,
  dockPosition,
  onChangeDockPosition,
  lifeNeeds,
  day,
  onRest,
  onSleep,
  onOpenAccount,
  onOpenMultiplayer,
  onlineCount,
  multiplayerConnected,
}) => {
  const isOnline = useOnlineStatus();
  const [openPanel, setOpenPanel] = useState<'none' | 'menu' | 'notifications'>('none');
  const [menuPage, setMenuPage] = useState(0);
  // Close floating bubbles cleanly with Escape
  useEffect(() => {
    if (openPanel === 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPanel('none');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openPanel]);

  const toggleMenu = () => {
    setOpenPanel((prev) => (prev === 'menu' ? 'none' : 'menu'));
  };

  const toggleNotifications = () => {
    setOpenPanel((prev) => {
      const next = prev === 'notifications' ? 'none' : 'notifications';
      if (next === 'notifications') onMarkNotificationsRead?.();
      return next;
    });
  };

  const visibleMenuItems = MENU_ITEMS.slice(menuPage * PAGE_SIZE, menuPage * PAGE_SIZE + PAGE_SIZE);
  const visibleNotifications = notifications.slice(0, 3);

  return (
    <>
      {/* Subtle tap-outside catcher only when floating bubbles are open */}
      {openPanel !== 'none' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30"
          onClick={() => setOpenPanel('none')}
        />
      )}

      {/* Independent translucent floating bubbles — strictly 3 max, positioned past mid-screen outward */}
      {openPanel === 'menu' && (
        <div
          role="menu"
          aria-label="Más funciones"
          className="fixed right-3 top-[16%] z-40 flex max-h-[78dvh] w-[min(224px,76vw)] flex-col gap-2 overflow-y-auto overscroll-contain pr-0.5 sm:right-5 sm:w-[244px]"
        >
          {visibleMenuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectMenuAction(item.id);
                  setOpenPanel('none');
                }}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="float-bubble anim-bubble flex h-[44px] w-full items-center gap-2.5 rounded-full px-3.5 text-left text-slate-800"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/75 shadow-xs">
                  <Icon className={`h-3.5 w-3.5 ${item.accentClass}`} />
                </span>
                <span className="truncate text-xs font-semibold tracking-[-0.01em] text-slate-900">
                  {item.label}
                </span>
              </button>
            );
          })}

          <section className="float-bubble anim-bubble rounded-[22px] px-3 py-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-slate-800"><HeartPulse className="h-3.5 w-3.5 text-[#0B6E69]" /> ESTADO DE VIDA</span>
              <span className="text-[9px] text-slate-500">Día {day}</span>
            </div>
            {([['Hambre', lifeNeeds.hunger], ['Sueño', lifeNeeds.sleep], ['Fatiga', lifeNeeds.fatigue], ['Desgaste mental', 100 - lifeNeeds.motivation]] as const).map(([label, value]) => (
              <div key={label} className="mb-1.5">
                <div className="mb-0.5 flex justify-between text-[9px] font-medium text-slate-600"><span>{label}</span><span>{Math.round(value)}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#0B6E69] transition-all" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
              </div>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button type="button" onClick={onRest} className="bubble-pill-primary tap-spring h-8 rounded-full px-2 text-[10px] font-bold">Descansar</button>
              <button type="button" onClick={onSleep} className="bubble-pill tap-spring h-8 rounded-full px-2 text-[10px] font-bold text-slate-800">Siesta</button>
            </div>
          </section>

          <button type="button" role="menuitem" onClick={() => { onOpenAccount(); setOpenPanel('none'); }} className="float-bubble anim-bubble flex h-[42px] w-full items-center gap-2.5 rounded-full px-3.5 text-left text-slate-800">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 shadow-xs"><Cloud className="h-3.5 w-3.5 text-[#0B6E69]" /></span>
            <span className="text-xs font-semibold text-slate-900">Cuenta y guardado</span>
          </button>
          <button type="button" role="menuitem" onClick={() => { onOpenMultiplayer(); setOpenPanel('none'); }} className="float-bubble anim-bubble flex h-[42px] w-full items-center gap-2.5 rounded-full px-3.5 text-left text-slate-800">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/75 shadow-xs"><MessageCircle className="h-3.5 w-3.5 text-[#0B6E69]" /><span className={`absolute right-0 top-0 h-2 w-2 rounded-full ${multiplayerConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} /></span>
            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-900">Mundo y mensajes</span>
            <span className="text-[9px] font-bold text-slate-500">{onlineCount}</span>
          </button>

          <div className="anim-bubble flex items-center justify-between rounded-full px-2 py-1.5 text-[10px] font-semibold text-slate-700">
            <span>Orientación</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => onChangeDockPosition('bottom')} aria-label="Barra horizontal" aria-pressed={dockPosition === 'bottom'} className={`flex h-7 items-center gap-1 rounded-full px-2 ${dockPosition === 'bottom' ? 'bg-[#0B6E69] text-white' : 'float-bubble'}`}>
                <MoreHorizontal className="h-3.5 w-3.5" /><span>Horizontal</span>
              </button>
              <button type="button" onClick={() => onChangeDockPosition('left')} aria-label="Barra vertical" aria-pressed={dockPosition === 'left'} className={`flex h-7 items-center gap-1 rounded-full px-2 ${dockPosition === 'left' ? 'bg-[#0B6E69] text-white' : 'float-bubble'}`}>
                <MoreVertical className="h-3.5 w-3.5" /><span>Vertical</span>
              </button>
            </div>
          </div>

          {/* Compact pager pill to cycle through all 9 functions (always 3 bubbles visible) */}
          <div className="anim-bubble mt-0.5 flex items-center justify-end gap-1.5" style={{ animationDelay: '130ms' }}>
            <button
              type="button"
              onClick={() => setMenuPage((p) => (p - 1 + TOTAL_PAGES) % TOTAL_PAGES)}
              aria-label="Funciones anteriores"
              className="float-bubble flex h-7 w-7 items-center justify-center rounded-full text-slate-700"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num float-bubble flex h-7 items-center rounded-full px-2.5 text-[10px] font-semibold text-slate-700">
              {menuPage + 1}/{TOTAL_PAGES}
            </span>
            <button
              type="button"
              onClick={() => setMenuPage((p) => (p + 1) % TOTAL_PAGES)}
              aria-label="Siguientes funciones"
              className="float-bubble flex h-7 w-7 items-center justify-center rounded-full text-slate-700"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {openPanel === 'notifications' && (
        <div
          role="dialog"
          aria-label="Notificaciones recientes"
          className="fixed right-3 top-[52%] z-40 flex w-[224px] flex-col gap-2 sm:right-5 sm:w-[244px]"
        >
          {visibleNotifications.length > 0 ? (
            visibleNotifications.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onClick?.();
                  setOpenPanel('none');
                }}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="float-bubble anim-bubble flex w-full items-start gap-2.5 rounded-[22px] px-3.5 py-2.5 text-left"
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/80 ${
                    item.tone === 'gold'
                      ? 'text-[#C88A1E]'
                      : item.tone === 'warning'
                        ? 'text-rose-700'
                        : 'text-[#0B6E69]'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-slate-900">
                    {item.title}
                  </span>
                  <span className="line-clamp-2 block text-[10px] leading-snug text-slate-600">
                    {item.subtitle}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <div className="float-bubble anim-bubble rounded-[22px] px-4 py-3 text-center text-xs font-medium text-slate-700">
              Todo al día por ahora
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenPanel('none')}
              aria-label="Cerrar notificaciones"
              className="float-bubble anim-bubble flex h-7 w-7 items-center justify-center rounded-full text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Single compact translucent navigation bar (only online status, notifications, and ⋯) */}
      <div className={dockPosition === "bottom" ? "fixed bottom-4 left-1/2 z-40 -translate-x-1/2 pb-safe-dock select-none" : "fixed left-3 top-1/2 z-40 -translate-y-1/2 select-none"}>
        <nav
          aria-label="Barra de estado y menú"
          className={`nav-pill-glass flex ${dockPosition === "bottom" ? "h-[48px] flex-row items-center gap-1 px-2" : "min-h-[168px] w-[52px] flex-col items-center gap-1.5 px-1.5 py-2"} rounded-full`}
        >
          {/* Orientation is a local preference and works offline. */}
          {dockPosition === 'left' && <span className="text-[8px] font-bold text-slate-500 [writing-mode:vertical-rl]">MENÚ</span>}

          {/* Real online / offline status */}
          <div className={`flex items-center gap-2 rounded-full bg-white/55 ${dockPosition === "bottom" ? "px-3 py-1.5" : "h-9 w-9 justify-center"} text-xs font-semibold text-slate-800 whitespace-nowrap`}>
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            <span className={dockPosition === 'bottom' ? '' : 'sr-only'}>{isOnline ? 'En línea' : 'Sin conexión'}</span>
          </div>

          <span aria-hidden="true" className={dockPosition === "bottom" ? "mx-0.5 h-5 w-px bg-slate-900/10" : "my-0.5 h-px w-5 bg-slate-900/10"} />

          {/* Notifications button */}
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Notificaciones"
            aria-expanded={openPanel === 'notifications'}
            className={`tap-spring relative flex h-9 min-w-[40px] items-center justify-center rounded-full px-2.5 text-slate-800 transition-colors ${
              openPanel === 'notifications'
                ? 'bg-[#0B6E69] text-white'
                : 'hover:bg-white/70'
            }`}
          >
            <Bell className="h-[17px] w-[17px]" />
            {unreadCount > 0 && openPanel !== 'notifications' && (
              <span className="font-mono-num absolute -top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C88A1E] px-1 text-[9px] font-bold text-white shadow-xs">
                {Math.min(unreadCount, 9)}
              </span>
            )}
          </button>

          {/* Three dots button opening independent transparent floating bubbles */}
          <button
            type="button"
            onClick={toggleMenu}
            aria-label="Más funciones"
            aria-expanded={openPanel === 'menu'}
            className={`tap-spring flex h-9 min-w-[40px] items-center justify-center rounded-full px-2.5 text-slate-800 transition-colors ${
              openPanel === 'menu' ? 'bg-[#0B6E69] text-white' : 'hover:bg-white/70'
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
          </button>
        </nav>
      </div>
    </>
  );
};
