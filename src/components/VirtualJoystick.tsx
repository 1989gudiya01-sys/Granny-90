import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  side: 'left' | 'right';
  size: number;
  opacity: number;
  onChange: (x: number, y: number) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  side,
  size,
  opacity,
  onChange,
}) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = size * 0.36;

  const updateFromEvent = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, dy / maxR);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        width: size,
        height: size,
        opacity,
        bottom: 'calc(22px + env(safe-area-inset-bottom))',
        left: side === 'left' ? 'calc(22px + env(safe-area-inset-left))' : undefined,
        right: side === 'right' ? 'calc(22px + env(safe-area-inset-right))' : undefined,
      }}
      className="fixed z-30 rounded-full border-[3.5px] border-white bg-black/38 shadow-[0_0_10px_rgba(0,0,0,0.65)] touch-none flex items-center justify-center"
      aria-label="Movement Joystick"
    >
      <div
        style={{
          width: size * 0.72,
          height: size * 0.72,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className="absolute rounded-full bg-white shadow-[inset_0_-3px_8px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.45)] pointer-events-none"
      />
    </div>
  );
};
