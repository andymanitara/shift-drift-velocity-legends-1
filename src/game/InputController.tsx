import React, { useEffect, useRef } from 'react';
import { PhysicsEngine } from './Physics';
import { useGameStore } from '@/store/gameStore';
interface InputControllerProps {
  physics: React.MutableRefObject<PhysicsEngine>;
}
export function InputController({ physics }: InputControllerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isHapticsEnabled = useGameStore(s => s.isHapticsEnabled);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const vibrate = (pattern: number | number[]) => {
      if (isHapticsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(pattern);
        } catch (e) {
          // Ignore vibration errors
        }
      }
    };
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
        vibrate(20); // Light vibration for gas press
      }
    };
    const handleEnd = (e: TouchEvent | MouseEvent) => {
      e.preventDefault();
      // If no touches remain in gas zone, release throttle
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
        const x = (e instanceof TouchEvent) ? e.changedTouches[0].clientX : e.clientX;
        const y = (e instanceof TouchEvent) ? e.changedTouches[0].clientY : e.clientY;
        const w = window.innerWidth;
        const h = window.innerHeight;
        // If NOT in gas zone, it's a shift
        if (!(x > w * 0.5 && y > h * 0.6)) {
            physics.current.shift();
            vibrate(40); // Stronger vibration for shift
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
  }, [physics, isHapticsEnabled]);
  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-30 cursor-crosshair"
      style={{ touchAction: 'none' }}
    />
  );
}