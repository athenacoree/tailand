import React, { useRef, useState } from 'react';
import { ArrowDownCircle, Eye, Footprints, Orbit } from 'lucide-react';

export type CameraMode = 'orbit' | 'first';
export type WalkSpeedMode = 'calm' | 'fast' | 'run';

export const WALK_SPEED_VALUES: Record<WalkSpeedMode, number> = {
  calm: 2.35,
  fast: 4.25,
  run: 6.4,
};

interface SceneControlsHUDProps {
  cameraMode: CameraMode;
  onToggleCameraMode: () => void;
  onJoystickMove: (x: number, y: number) => void;
  ridingLabel?: string | null;
  onExitRide?: () => void;
  showHint?: boolean;
}

/**
 * Compact WebGL-safe overlay (zero backdrop-filter!) providing:
 * - Toggle between panoramic/3rd-person orbit view and eye-level 1st-person view
 * - Touch/pointer virtual joystick STRICTLY ONLY visible when in 1st-person view
 * - Riding banner with quick Dismount / Bajar button when seated on a ride or skateboard
 * (Speed & weather controls live cleanly inside the top-right 3-dot iOS bubble menu.)
 */
export const SceneControlsHUD: React.FC<SceneControlsHUDProps> = ({
  cameraMode,
  onToggleCameraMode,
  onJoystickMove,
  ridingLabel,
  onExitRide,
  showHint = true,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateFromClient = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    draggingRef.current = false;
    setKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <>
      {/* Top-right compact camera mode bubble (1ª vista ↔ 3ª vista) */}
      <div className="fixed top-[58px] right-2 z-40 flex flex-col items-end gap-1.5">
        <button
          type="button"
          onClick={onToggleCameraMode}
          className={`nav-pill-glass tap-spring inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[10px] font-semibold transition-colors ${
            cameraMode === 'first'
              ? 'text-white ring-1 ring-white/60'
              : 'text-slate-900 hover:bg-white'
          }`}
          style={
            cameraMode === 'first'
              ? { background: '#0B6E69', color: '#FFFFFF' }
              : undefined
          }
        >
          {cameraMode === 'first' ? (
            <>
              <Orbit className="h-3 w-3" />
              <span>3ª vista</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 text-[#0B6E69]" />
              <span>1ª vista</span>
            </>
          )}
        </button>

        {showHint && !ridingLabel && cameraMode === 'first' && (
          <div className="nav-pill-glass hidden rounded-full px-3 py-1 text-[10.5px] font-medium text-slate-700 sm:block">
            Toca el suelo para caminar · Arrastra para mirar
          </div>
        )}
      </div>

      {/* Active ride / skateboard banner with Dismount action */}
      {ridingLabel && onExitRide && (
        <div className="fixed bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
          <div className="nav-pill-glass flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4 text-xs font-semibold text-slate-900">
            <span className="max-w-[165px] truncate">{ridingLabel}</span>
            <button
              type="button"
              onClick={onExitRide}
              className="tap-spring inline-flex h-8 items-center gap-1 rounded-full bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <ArrowDownCircle className="h-3.5 w-3.5" />
              <span>Bajar</span>
            </button>
          </div>
        </div>
      )}

      {/* Virtual walking joystick: ONLY visible when in 1ª vista (first-person) & not seated */}
      {cameraMode === 'first' && !ridingLabel && (
        <div className="fixed bottom-16 left-3 z-40 flex flex-col items-center gap-1 select-none">
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              draggingRef.current = true;
              updateFromClient(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              e.stopPropagation();
              updateFromClient(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              resetStick();
            }}
            onPointerCancel={resetStick}
            aria-label="Joystick para caminar"
            className="nav-pill-glass relative flex h-[48px] w-[48px] touch-none items-center justify-center rounded-full"
          >
            <div className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-slate-400/45" />
            <div
              className="pointer-events-none flex h-5 w-5 items-center justify-center rounded-full bg-[#0B6E69] text-white shadow-md"
              style={{
                transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
              }}
            >
              <Footprints className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
