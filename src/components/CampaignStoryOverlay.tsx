import React from 'react';

interface CampaignStoryOverlayProps {
  line: string;
  choiceOpen: boolean;
  onChoice: (choice: 'honor' | 'betray') => void;
  onDismiss: () => void;
}

/** Minimal cinematic subtitles: no mission panels, markers or floating labels. */
export const CampaignStoryOverlay: React.FC<CampaignStoryOverlayProps> = ({ line, choiceOpen, onChoice, onDismiss }) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[65] flex justify-center px-5">
    <div className="pointer-events-auto max-w-2xl text-center text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
      <p className="text-sm font-medium leading-relaxed sm:text-base">{line}</p>
      {choiceOpen ? (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-xs font-bold tracking-wide">
          <button type="button" onClick={() => onChoice('honor')} className="border-b border-amber-200/80 pb-1 text-amber-100 hover:text-white">CUMPLIR EL ACUERDO</button>
          <button type="button" onClick={() => onChoice('betray')} className="border-b border-white/60 pb-1 text-white/85 hover:text-white">QUEDARTE CON EL DINERO</button>
        </div>
      ) : (
        <button type="button" onClick={onDismiss} className="mt-2 text-[10px] font-semibold tracking-widest text-white/65 hover:text-white">CONTINUAR</button>
      )}
    </div>
  </div>
);