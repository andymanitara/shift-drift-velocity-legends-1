import React, { useEffect, useRef } from 'react';
import { PhysicsEngine } from './Physics';
interface InputControllerProps {
  physics: React.MutableRefObject<PhysicsEngine>;
}
export function InputController({ physics }: InputControllerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleStart = (e: TouchEvent | MouseEvent) => {
      e.preventDefault(); // Prevent scroll/zoom
      let isGas = false;
      // Simple logic: Right half bottom = Gas, Else = Shift
      // For multi-touch, we iterate touches
      if (e instanceof TouchEvent) {
        for (let i = 0; i < e.touches.length; i++) {
          const t = e.touches[i];
          const x = t.clientX;
          const y = t.clientY;
          const w = window.innerWidth;
          const h = window.innerHeight;
          // Gas Zone: Bottom Right Quadrant
          if (x > w * 0.5 && y > h * 0.6) {
            isGas = true;
          } else {
            // Shift Zone: Anywhere else (on tap start)
            // We only trigger shift on new touches in this zone
            // But for simplicity in this loop, we might trigger multiple times if not careful.
            // Better: Handle 'touchstart' specifically for shift
          }
        }
      } else {
        // Mouse fallback
        const x = e.clientX;
        const y = e.clientY;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (x > w * 0.5 && y > h * 0.6) {
            isGas = true;
        }
      }
      if (isGas) {
        physics.current.setThrottle(true);
      }
    };
    const handleEnd = (e: TouchEvent | MouseEvent) => {
      e.preventDefault();
      // If no touches remain in gas zone, release throttle
      // Simplified for MVP: If any touch ends, re-eval or just release if it was the gas finger
      // Robust way: Track touch IDs.
      // MVP Way: Check if ANY remaining touch is in gas zone.
      let gasHeld = false;
      if (e instanceof TouchEvent) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            if (t.clientX > w * 0.5 && t.clientY > h * 0.6) {
                gasHeld = true;
            }
        }
      }
      if (!gasHeld) {
        physics.current.setThrottle(false);
      }
    };
    // Separate handler for Shift to ensure it's a "Tap"
    const handleTap = (e: TouchEvent | MouseEvent) => {
        // e.preventDefault(); // Already handled
        const x = (e instanceof TouchEvent) ? e.changedTouches[0].clientX : e.clientX;
        const y = (e instanceof TouchEvent) ? e.changedTouches[0].clientY : e.clientY;
        const w = window.innerWidth;
        const h = window.innerHeight;
        // If NOT in gas zone, it's a shift
        if (!(x > w * 0.5 && y > h * 0.6)) {
            physics.current.shift();
        }
    };
    container.addEventListener('touchstart', handleStart, { passive: false });
    container.addEventListener('touchend', handleEnd, { passive: false });
    container.addEventListener('touchstart', handleTap, { passive: false }); // Using start for instant shift
    // Mouse for desktop testing
    container.addEventListener('mousedown', handleStart);
    container.addEventListener('mouseup', handleEnd);
    container.addEventListener('mousedown', handleTap);
    return () => {
      container.removeEventListener('touchstart', handleStart);
      container.removeEventListener('touchend', handleEnd);
      container.removeEventListener('touchstart', handleTap);
      container.removeEventListener('mousedown', handleStart);
      container.removeEventListener('mouseup', handleEnd);
      container.removeEventListener('mousedown', handleTap);
    };
  }, [physics]);
  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 z-30 cursor-crosshair"
      style={{ touchAction: 'none' }}
    />
  );
}