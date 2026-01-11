import React, { useEffect, useRef } from 'react';
import { PhysicsEngine, PHYSICS_CONSTANTS } from '@/game/Physics';
import { useGameStore } from '@/store/gameStore';
import type { RunTelemetry } from '@shared/types';
interface HUDProps {
  physics: React.MutableRefObject<PhysicsEngine>;
  ghostTelemetry?: RunTelemetry | null;
}
export function HUD({ physics, ghostTelemetry }: HUDProps) {
  const rpmBarRef = useRef<HTMLDivElement>(null);
  const rpmTextRef = useRef<HTMLDivElement>(null);
  const speedTextRef = useRef<HTMLDivElement>(null);
  const gearTextRef = useRef<HTMLDivElement>(null);
  const distTextRef = useRef<HTMLDivElement>(null);
  const shiftLightRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const launchZoneRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const perfectZoneRef = useRef<HTMLDivElement>(null);
  const gasPedalRef = useRef<HTMLDivElement>(null);
  const dangerOverlayRef = useRef<HTMLDivElement>(null);
  // Progress Rail Refs
  const playerMarkerRef = useRef<HTMLDivElement>(null);
  const ghostMarkerRef = useRef<HTMLDivElement>(null);
  // We use a ref to track the last feedback ID to avoid re-triggering animations unnecessarily
  const lastFeedbackIdRef = useRef<number>(0);
  // Access game state for conditional rendering (Launch Zone)
  const gameState = useGameStore(s => s.gameState);
  const ghostReactionTime = useGameStore(s => s.ghostReactionTime);
  useEffect(() => {
    let rafId: number;
    const update = () => {
      const state = physics.current.state;
      const modifiers = physics.current.modifiers;
      // Update RPM Bar
      if (rpmBarRef.current) {
        const pct = Math.min(100, (state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 100);
        rpmBarRef.current.style.height = `${pct}%`;
        // Color logic
        if (state.rpm > PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN && state.rpm < PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX) {
            rpmBarRef.current.style.backgroundColor = '#22c55e'; // Green (Perfect)
        } else if (state.rpm >= PHYSICS_CONSTANTS.REDLINE_RPM) {
            rpmBarRef.current.style.backgroundColor = '#ef4444'; // Red
        } else {
            rpmBarRef.current.style.backgroundColor = '#ffffff'; // White
        }
      }
      // Dynamic Perfect Zone Rendering
      if (perfectZoneRef.current) {
          const baseCenter = (PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN + PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX) / 2;
          const baseWidth = PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX - PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN;
          const scaledWidth = baseWidth * modifiers.gearWindowScale;
          const minRPM = baseCenter - (scaledWidth / 2);
          const maxRPM = baseCenter + (scaledWidth / 2);
          const bottomPct = (minRPM / PHYSICS_CONSTANTS.MAX_RPM) * 100;
          const heightPct = ((maxRPM - minRPM) / PHYSICS_CONSTANTS.MAX_RPM) * 100;
          perfectZoneRef.current.style.bottom = `${bottomPct}%`;
          perfectZoneRef.current.style.height = `${heightPct}%`;
      }
      // Gas Pedal Feedback
      if (gasPedalRef.current) {
          if (state.throttle) {
              gasPedalRef.current.style.backgroundColor = 'rgba(255, 255, 255, 0.3)';
              gasPedalRef.current.style.transform = 'scale(0.95)';
              gasPedalRef.current.style.borderColor = 'rgba(255, 255, 255, 0.8)';
              gasPedalRef.current.style.boxShadow = '0 0 15px rgba(255, 255, 255, 0.2)';
          } else {
              gasPedalRef.current.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
              gasPedalRef.current.style.transform = 'scale(1)';
              gasPedalRef.current.style.borderColor = 'rgba(255, 255, 255, 0.2)';
              gasPedalRef.current.style.boxShadow = 'none';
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
            shiftLightRef.current.style.opacity = '0.2';
        } else {
            shiftLightRef.current.style.opacity = '0';
        }
      }
      // Streak Counter
      if (streakRef.current) {
        if (state.currentStreak > 1) {
            streakRef.current.style.opacity = '1';
            streakRef.current.innerText = `STREAK x${state.currentStreak}`;
            // Subtle pulse
            const pulse = 1 + Math.sin(Date.now() / 100) * 0.05;
            streakRef.current.style.transform = `translate(-50%, -50%) scale(${pulse})`;
        } else {
            streakRef.current.style.opacity = '0';
        }
      }
      // Launch Zone Reactive Feedback
      if (launchZoneRef.current) {
          if (state.rpm >= PHYSICS_CONSTANTS.LAUNCH_WINDOW_MIN && state.rpm <= PHYSICS_CONSTANTS.LAUNCH_WINDOW_MAX) {
              launchZoneRef.current.className = "absolute w-full bg-green-500/80 shadow-[0_0_15px_rgba(34,197,94,0.8)] transition-all duration-75";
              const textSpan = launchZoneRef.current.querySelector('span');
              if (textSpan) textSpan.style.transform = "translateY(-50%) scale(1.2)";
          } else {
              launchZoneRef.current.className = "absolute w-full bg-blue-500/50 transition-all duration-300";
              const textSpan = launchZoneRef.current.querySelector('span');
              if (textSpan) textSpan.style.transform = "translateY(-50%) scale(1)";
          }
      }
      // Redline Danger Overlay
      if (dangerOverlayRef.current) {
          const ratio = state.redlineDuration / 3.0;
          if (ratio > 0) {
              // Opacity ramps up
              dangerOverlayRef.current.style.opacity = Math.min(0.8, ratio).toString();
              // Pulse intensity increases with danger
              const pulse = 1 + Math.sin(Date.now() / 50) * 0.05 * ratio;
              dangerOverlayRef.current.style.transform = `scale(${pulse})`;
          } else {
              dangerOverlayRef.current.style.opacity = '0';
          }
      }
      // Feedback System
      if (state.feedback && state.feedback.id > lastFeedbackIdRef.current) {
        lastFeedbackIdRef.current = state.feedback.id;
        if (feedbackRef.current) {
            feedbackRef.current.innerText = state.feedback.text;
            feedbackRef.current.className = `absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl font-display font-bold italic tracking-wider drop-shadow-lg transition-all duration-500 scale-150 opacity-100 ${
                state.feedback.type === 'positive' ? 'text-neon-blue' :
                state.feedback.type === 'negative' ? 'text-red-500' : 'text-yellow-500'
            }`;
            // Reset animation after delay
            setTimeout(() => {
                if (feedbackRef.current) {
                    feedbackRef.current.className = "absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl font-display font-bold italic tracking-wider drop-shadow-lg transition-all duration-500 scale-100 opacity-0";
                }
            }, 1000);
        }
      }
      // --- RACE PROGRESS RAIL (LEFT SIDE) ---
      // Player Progress
      if (playerMarkerRef.current) {
          const playerProgress = Math.min(1, Math.max(0, state.distance / PHYSICS_CONSTANTS.TRACK_LENGTH));
          playerMarkerRef.current.style.bottom = `${playerProgress * 100}%`;
      }
      // Ghost Progress
      if (ghostMarkerRef.current) {
          if (ghostTelemetry && ghostTelemetry.length > 0) {
              // Use raceStartTime for ghost sync
              const timeSinceGreen = state.raceStartTime > 0 ? performance.now() - state.raceStartTime : 0;
              const ghostTime = timeSinceGreen - (ghostReactionTime ?? 0);
              let ghostDist = 0;
              if (ghostTime <= 0) {
                  ghostDist = 0;
              } else {
                  // Find interpolation point
                  const lastPt = ghostTelemetry[ghostTelemetry.length - 1];
                  if (ghostTime >= lastPt.t) {
                      ghostDist = lastPt.d;
                  } else {
                      // Find segment
                      for (let i = 0; i < ghostTelemetry.length - 1; i++) {
                          if (ghostTime >= ghostTelemetry[i].t && ghostTime < ghostTelemetry[i+1].t) {
                              const t0 = ghostTelemetry[i].t;
                              const t1 = ghostTelemetry[i+1].t;
                              const d0 = ghostTelemetry[i].d;
                              const d1 = ghostTelemetry[i+1].d;
                              const ratio = (ghostTime - t0) / (t1 - t0);
                              ghostDist = d0 + (d1 - d0) * ratio;
                              break;
                          }
                      }
                  }
              }
              const ghostProgress = Math.min(1, Math.max(0, ghostDist / PHYSICS_CONSTANTS.TRACK_LENGTH));
              ghostMarkerRef.current.style.bottom = `${ghostProgress * 100}%`;
              ghostMarkerRef.current.style.opacity = '1';
          } else {
              ghostMarkerRef.current.style.opacity = '0';
          }
      }
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [physics, ghostTelemetry, ghostReactionTime]);
  // Toggle Launch Zone visibility based on game state
  useEffect(() => {
    if (launchZoneRef.current) {
        launchZoneRef.current.style.opacity = gameState === 'COUNTDOWN' ? '1' : '0';
    }
  }, [gameState]);
  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 overflow-hidden">
      {/* Shift Light Overlay */}
      <div ref={shiftLightRef} className="absolute inset-0 bg-green-500 transition-opacity duration-75 opacity-0" />
      {/* Redline Danger Overlay */}
      <div
        ref={dangerOverlayRef}
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(220,38,38,0.8)_100%)] transition-opacity duration-75 opacity-0 z-10"
      />
      {/* Dynamic Feedback Text */}
      <div ref={feedbackRef} className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl font-display font-bold italic tracking-wider drop-shadow-lg opacity-0 pointer-events-none whitespace-nowrap z-20">
        READY
      </div>
      {/* Streak Counter */}
      <div
        ref={streakRef}
        className="absolute top-[20%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl font-display font-bold italic text-neon-pink drop-shadow-[0_0_15px_rgba(255,0,60,0.8)] opacity-0 transition-opacity duration-300 pointer-events-none whitespace-nowrap z-20"
      >
        STREAK x2
      </div>
      {/* --- RACE PROGRESS RAIL (LEFT SIDE) --- */}
      <div className="absolute left-4 top-24 bottom-32 w-1.5 bg-white/10 rounded-full z-30 flex flex-col items-center">
        {/* Finish Line Marker */}
        <div className="absolute top-0 w-4 h-0.5 bg-white/50" />
        {/* Start Line Marker */}
        <div className="absolute bottom-0 w-4 h-0.5 bg-white/50" />
        {/* Ghost Marker (Hollow) */}
        <div
            ref={ghostMarkerRef}
            className="absolute w-3 h-3 rounded-full border-2 border-white/60 bg-transparent -ml-[0.5px] transition-opacity duration-200"
            style={{ bottom: '0%', left: '50%', transform: 'translate(-50%, 50%)' }}
        />
        {/* Player Marker (Solid) */}
        <div
            ref={playerMarkerRef}
            className="absolute w-3 h-3 rounded-full bg-neon-blue shadow-[0_0_8px_rgba(0,240,255,0.8)] -ml-[0.5px]"
            style={{ bottom: '0%', left: '50%', transform: 'translate(-50%, 50%)' }}
        />
      </div>
      {/* Top Info */}
      <div className="absolute top-0 left-0 right-0 flex justify-between px-4 pt-safe mt-4 z-20 pl-12"> {/* Added pl-12 to avoid overlap with rail */}
        <div className="flex flex-col">
            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Dist</span>
            <span ref={distTextRef} className="text-xl font-mono font-bold text-white">0m</span>
        </div>
        <div className="flex flex-col items-end">
            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Time</span>
            <span className="text-xl font-mono font-bold text-white">--:--</span>
        </div>
      </div>
      {/* Center Gear - Minimal */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20">
        <div className="w-24 h-24 rounded-full border-4 border-white/20 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <span ref={gearTextRef} className="text-6xl font-display font-bold text-white">N</span>
        </div>
        <span className="mt-2 text-[10px] text-gray-400 uppercase tracking-widest font-bold">Gear</span>
      </div>
      {/* Speed - Right Aligned */}
      <div className="absolute top-1/3 right-12 -translate-y-1/2 text-right z-20">
         <span ref={speedTextRef} className="text-4xl font-display font-bold text-white block">0</span>
         <span className="text-xs text-gray-400 font-mono">KM/H</span>
      </div>
      {/* RPM Bar (Right Edge) */}
      <div className="absolute right-0 top-0 bottom-0 w-4 bg-black/80 border-l border-white/10 z-20">
        {/* Launch Zone Marker (Blue/Green) - Only visible during countdown */}
        <div
            ref={launchZoneRef}
            className="absolute w-full bg-blue-500/50 transition-all duration-300"
            style={{
                bottom: `${(PHYSICS_CONSTANTS.LAUNCH_WINDOW_MIN / PHYSICS_CONSTANTS.MAX_RPM) * 100}%`,
                height: `${((PHYSICS_CONSTANTS.LAUNCH_WINDOW_MAX - PHYSICS_CONSTANTS.LAUNCH_WINDOW_MIN) / PHYSICS_CONSTANTS.MAX_RPM) * 100}%`,
                opacity: 0
            }}
        >
            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[8px] text-blue-400 font-bold whitespace-nowrap tracking-widest transition-transform duration-75">LAUNCH</span>
        </div>
        {/* Perfect Zone Marker (Green) - Dynamic Ref */}
        <div
            ref={perfectZoneRef}
            className="absolute w-full bg-green-900/50 transition-all duration-300"
            style={{
                bottom: '0%', // Set by JS
                height: '0%'  // Set by JS
            }}
        />
        {/* Redline Marker (Red) */}
        <div
            className="absolute w-full bg-red-900/50 top-0"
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
      <div className="absolute bottom-40 right-8 text-right z-20">
        <span ref={rpmTextRef} className="text-xl font-mono text-gray-400">1000</span>
        <span className="text-[10px] text-gray-500 block">RPM</span>
      </div>
      {/* Gas Pedal Visual (Bottom Right - Thumb Optimized) */}
      <div className="absolute bottom-0 right-0 pb-safe pr-4 mb-6 z-20">
        <div
            ref={gasPedalRef}
            className="w-28 h-36 border-2 border-white/20 bg-white/5 rounded-xl flex items-center justify-center backdrop-blur-sm transition-all duration-75"
        >
            <span className="text-white/50 font-display text-lg tracking-widest pointer-events-none">GAS</span>
        </div>
      </div>
      {/* Shift Hint */}
      <div className="absolute bottom-0 left-0 pb-safe pl-6 mb-12 text-white/30 text-xs font-mono max-w-[120px] z-20">
        TAP LEFT TO SHIFT
      </div>
    </div>
  );
}