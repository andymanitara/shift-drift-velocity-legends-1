import React, { useEffect, useRef } from 'react';
import { PhysicsEngine, PHYSICS_CONSTANTS } from '@/game/Physics';
import { cn } from '@/lib/utils';
interface HUDProps {
  physics: React.MutableRefObject<PhysicsEngine>;
}
export function HUD({ physics }: HUDProps) {
  const rpmBarRef = useRef<HTMLDivElement>(null);
  const rpmTextRef = useRef<HTMLDivElement>(null);
  const speedTextRef = useRef<HTMLDivElement>(null);
  const gearTextRef = useRef<HTMLDivElement>(null);
  const distTextRef = useRef<HTMLDivElement>(null);
  const shiftLightRef = useRef<HTMLDivElement>(null);
  const perfectPulseRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let rafId: number;
    const update = () => {
      const state = physics.current.state;
      // Update RPM Bar
      if (rpmBarRef.current) {
        const pct = Math.min(100, (state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 100);
        rpmBarRef.current.style.height = `${pct}%`;
        // Color logic
        if (state.rpm > PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN && state.rpm < PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX) {
            rpmBarRef.current.style.backgroundColor = '#00F0FF'; // Cyan (Perfect)
            rpmBarRef.current.style.boxShadow = '0 0 20px #00F0FF';
            // Trigger Pulse if entering zone
            if (perfectPulseRef.current && perfectPulseRef.current.style.opacity === '0') {
                perfectPulseRef.current.style.opacity = '0.2';
                setTimeout(() => {
                    if (perfectPulseRef.current) perfectPulseRef.current.style.opacity = '0';
                }, 100);
            }
        } else if (state.rpm >= PHYSICS_CONSTANTS.REDLINE_RPM) {
            rpmBarRef.current.style.backgroundColor = '#FF003C'; // Red
            rpmBarRef.current.style.boxShadow = '0 0 20px #FF003C';
        } else {
            rpmBarRef.current.style.backgroundColor = '#F3F4F6'; // White/Gray
            rpmBarRef.current.style.boxShadow = 'none';
        }
      }
      // Update Text
      if (rpmTextRef.current) rpmTextRef.current.innerText = Math.floor(state.rpm).toString();
      if (speedTextRef.current) speedTextRef.current.innerText = Math.floor(state.speed * 3.6).toString(); // km/h
      if (gearTextRef.current) gearTextRef.current.innerText = state.gear === 0 ? 'N' : state.gear.toString();
      // Distance
      if (distTextRef.current) {
          const dist = Math.min(PHYSICS_CONSTANTS.TRACK_LENGTH, state.distance);
          distTextRef.current.innerText = `${dist.toFixed(0)}m`;
      }
      // Shift Light (Whole screen flash)
      if (shiftLightRef.current) {
        if (state.rpm >= PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN && state.rpm <= PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX) {
            shiftLightRef.current.style.opacity = '0.1';
        } else {
            shiftLightRef.current.style.opacity = '0';
        }
      }
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [physics]);
  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 overflow-hidden">
      {/* Shift Light Overlay */}
      <div ref={shiftLightRef} className="absolute inset-0 bg-neon-blue transition-opacity duration-75 opacity-0" />
      <div ref={perfectPulseRef} className="absolute inset-0 bg-white transition-opacity duration-75 opacity-0 mix-blend-overlay" />
      {/* Top Info */}
      <div className="absolute top-0 left-0 right-0 flex justify-between px-4 pt-safe mt-4">
        <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Dist</span>
            <span ref={distTextRef} className="text-xl font-mono font-bold text-white">0m</span>
        </div>
        <div className="flex flex-col items-end">
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Time</span>
            <span className="text-xl font-mono font-bold text-white">--:--</span>
        </div>
      </div>
      {/* Center Gear - Larger & Centered */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div className="w-28 h-28 border-4 border-white/10 rounded-full flex items-center justify-center bg-black/40 backdrop-blur-sm shadow-[0_0_30px_rgba(0,0,0,0.5)]">
            <span ref={gearTextRef} className="text-7xl font-display font-bold text-white italic drop-shadow-lg">N</span>
        </div>
        <span className="mt-2 text-[10px] text-neon-blue uppercase tracking-widest font-bold">Gear</span>
      </div>
      {/* Speed - Right Aligned */}
      <div className="absolute top-1/3 right-12 -translate-y-1/2 text-right">
         <span ref={speedTextRef} className="text-4xl font-display font-bold text-white block">0</span>
         <span className="text-xs text-muted-foreground font-mono">KM/H</span>
      </div>
      {/* RPM Bar (Right Edge) */}
      <div className="absolute right-0 top-0 bottom-0 w-3 bg-gray-900/90 border-l border-white/10">
        {/* Perfect Zone Marker */}
        <div
            className="absolute w-full bg-green-500/50"
            style={{
                bottom: `${(PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN / PHYSICS_CONSTANTS.MAX_RPM) * 100}%`,
                height: `${((PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX - PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN) / PHYSICS_CONSTANTS.MAX_RPM) * 100}%`
            }}
        />
        {/* Redline Marker */}
        <div
            className="absolute w-full bg-red-500/50 top-0"
            style={{
                height: `${((PHYSICS_CONSTANTS.MAX_RPM - PHYSICS_CONSTANTS.REDLINE_RPM) / PHYSICS_CONSTANTS.MAX_RPM) * 100}%`
            }}
        />
        {/* The Bar */}
        <div
            ref={rpmBarRef}
            className="absolute bottom-0 left-0 right-0 bg-white transition-all duration-75 ease-linear"
            style={{ height: '0%' }}
        />
      </div>
      {/* RPM Text */}
      <div className="absolute bottom-40 right-6 text-right">
        <span ref={rpmTextRef} className="text-xl font-mono text-muted-foreground">1000</span>
        <span className="text-[10px] text-muted-foreground block">RPM</span>
      </div>
      {/* Gas Pedal Visual (Bottom Right - Thumb Optimized) */}
      <div className="absolute bottom-0 right-0 pb-safe pr-4 mb-6">
        <div className="w-32 h-40 border-2 border-neon-pink/50 bg-neon-pink/5 rounded-2xl flex items-center justify-center opacity-60 backdrop-blur-sm">
            <span className="text-neon-pink font-display text-lg tracking-widest animate-pulse">GAS</span>
        </div>
      </div>
      {/* Shift Hint */}
      <div className="absolute bottom-0 left-0 pb-safe pl-6 mb-12 text-white/30 text-xs font-mono animate-pulse max-w-[120px]">
        TAP LEFT AREA TO SHIFT
      </div>
    </div>
  );
}