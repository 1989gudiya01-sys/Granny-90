import React from 'react';
import { ASSET_URLS } from '../game/textures';
import type { JumpscareKind } from '../game/types';

interface JumpscareOverlayProps {
  kind: JumpscareKind;
  nextDay: number;
  fatalGameOver: boolean;
  onContinue: () => void;
  onMenu: () => void;
}

export const JumpscareOverlay: React.FC<JumpscareOverlayProps> = ({
  kind,
  nextDay,
  fatalGameOver,
  onContinue,
  onMenu,
}) => {
  const imageSrc =
    kind === 'spider' ? ASSET_URLS.spiderJumpscare : ASSET_URLS.grannyFace;

  const cropClass =
    kind === 'eye'
      ? 'object-[52%_14%] scale-[2.6] brightness-105 contrast-135'
      : kind === 'teeth'
        ? 'object-[53%_20%] scale-[3.0] brightness-105 contrast-150'
        : kind === 'bat'
          ? 'object-[52%_18%] scale-[2.2] brightness-90 contrast-145 sepia-[0.2]'
          : kind === 'door_grab'
            ? 'object-[52%_18%] scale-[2.0] brightness-95 contrast-135'
            : 'object-cover w-full h-full scale-110 contrast-125';

  const titleLabel =
    kind === 'eye'
      ? 'Bloodshot Eye Lunge'
      : kind === 'teeth'
        ? 'Rotten Teeth Bite'
        : kind === 'spider'
          ? 'Spider Pounce'
          : kind === 'door_grab'
            ? 'Door Grab Ambush'
            : 'Bloody Bat Swing';

  return (
    <div className="fixed inset-0 z-50 bg-[#090202] flex flex-col items-center justify-center overflow-hidden">
      {/* Photorealistic Horror Jumpscare Lunge */}
      <div className="absolute inset-0 flex items-center justify-center animate-jumpscare-shake">
        <div className="w-full h-full animate-jumpscare-zoom relative overflow-hidden">
          <img
            src={imageSrc}
            alt={titleLabel}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${cropClass}`}
          />

          {/* Dynamic impact overlay for Bloody Bat Swing */}
          {kind === 'bat' && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(128deg, rgba(130,8,8,0) 32%, rgba(92,50,24,0.92) 47%, rgba(160,12,12,0.9) 55%, rgba(130,8,8,0) 68%)',
              }}
            />
          )}

          {/* Doorframe + Grabbing Hands for Door Grab Ambush */}
          {kind === 'door_grab' && (
            <div className="absolute inset-0 pointer-events-none flex justify-between">
              <div className="w-[14vw] h-full bg-[#1a110b] border-r-4 border-[#3a2618] shadow-2xl" />
              <div className="w-[14vw] h-full bg-[#1a110b] border-l-4 border-[#3a2618] shadow-2xl" />
              <div className="absolute bottom-[18%] left-[10vw] w-28 h-16 rounded-full bg-[#8c6b5e]/85 border-2 border-[#3b201b] rotate-12" />
              <div className="absolute bottom-[22%] right-[10vw] w-28 h-16 rounded-full bg-[#8c6b5e]/85 border-2 border-[#3b201b] -rotate-12" />
            </div>
          )}
        </div>
      </div>

      {/* Heavy Blood Vignette */}
      <div className="absolute inset-0 blood-vignette opacity-95 pointer-events-none" />

      {/* Recovery panel */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-[#0b0808]/95 border border-white/30 px-8 py-5 flex flex-col items-center gap-3 min-w-[290px] max-w-[90vw]">
        <p className="text-[11px] font-condensed tracking-[0.24em] uppercase text-[#c97e78]">
          {titleLabel}
        </p>
        <h2 className="font-horror text-2xl sm:text-3xl tracking-widest text-[#f2ece4]">
          {fatalGameOver ? 'GAME OVER' : `DAY ${nextDay}`}
        </h2>
        <p className="text-sm text-[#c7b9b0] text-center">
          {fatalGameOver
            ? 'Five days have passed. Granny claimed your soul.'
            : 'You awake back in the Master Bedroom. Escape before Day 5 ends.'}
        </p>
        <div className="flex items-center gap-3 mt-1">
          {!fatalGameOver ? (
            <button
              onClick={onContinue}
              className="px-6 py-2.5 bg-[#7a1d19] hover:bg-[#962520] text-white font-semibold tracking-wider text-sm border border-white/35 transition-colors cursor-pointer whitespace-nowrap"
            >
              Wake Up (Day {nextDay})
            </button>
          ) : (
            <button
              onClick={onMenu}
              className="px-6 py-2.5 bg-[#7a1d19] hover:bg-[#962520] text-white font-semibold tracking-wider text-sm border border-white/35 transition-colors cursor-pointer whitespace-nowrap"
            >
              Return to Menu
            </button>
          )}
          {!fatalGameOver && (
            <button
              onClick={onMenu}
              className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm border border-white/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              Main Menu
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
