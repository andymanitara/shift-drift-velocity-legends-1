import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PhysicsEngine, PHYSICS_CONSTANTS } from './Physics';
import { InputController } from './InputController';
import { HUD } from '@/components/ui/HUD';
import { useGameStore } from '@/store/gameStore';
import { audioManager } from './AudioManager';
import type { RunTelemetry } from '@shared/types';
export function RaceEngine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(new PhysicsEngine());
  const telemetryRef = useRef<RunTelemetry>([]);
  // Zustand selectors (primitive only)
  const gameState = useGameStore(s => s.gameState);
  const setGameState = useGameStore(s => s.setGameState);
  const finishRace = useGameStore(s => s.finishRace);
  const ghostTelemetry = useGameStore(s => s.ghostTelemetry);
  const opponentName = useGameStore(s => s.opponentName);
  const [countdown, setCountdown] = useState<number | null>(null);
  // Audio & Countdown Logic
  useEffect(() => {
    // Start engine sound on mount
    audioManager.startEngine();
    if (gameState === 'COUNTDOWN') {
      // Reset physics for new run
      physicsRef.current.reset();
      physicsRef.current.state.gear = 0; // Neutral for revving
      telemetryRef.current = []; // Reset telemetry
      let count = 3;
      setCountdown(count);
      audioManager.playSfx('start');
      const interval = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdown(count);
          audioManager.playSfx('start');
        } else {
          // GO!
          clearInterval(interval);
          setCountdown(null);
          audioManager.playSfx('go');
          setGameState('RACING');
          // Engage gear 1
          physicsRef.current.state.gear = 1;
          physicsRef.current.state.startTime = performance.now();
        }
      }, 1000);
      return () => clearInterval(interval);
    }
    return () => {
      audioManager.stopEngine();
    };
  }, [gameState, setGameState]);
  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId: number;
    let lastTime = performance.now();
    let lastTelemetryTime = 0;
    const physics = physicsRef.current;
    const render = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // 1. Update Physics
      physics.update(dt);
      // 2. Update Audio
      audioManager.updateEngine(physics.state.rpm);
      // 3. Record Telemetry (approx every 100ms)
      if (gameState === 'RACING' && !physics.state.finished) {
        if (now - lastTelemetryTime > 100) {
          telemetryRef.current.push({
            t: now - physics.state.startTime,
            rpm: physics.state.rpm,
            speed: physics.state.speed,
            gear: physics.state.gear,
            d: physics.state.distance
          });
          lastTelemetryTime = now;
        }
      }
      // 4. Check End Condition (Only if RACING)
      if (gameState === 'RACING' && physics.state.finished) {
        audioManager.playSfx('finish');
        // Final telemetry point
        telemetryRef.current.push({
          t: physics.state.finishTime,
          rpm: physics.state.rpm,
          speed: physics.state.speed,
          gear: physics.state.gear,
          d: physics.state.distance
        });
        finishRace({
            timeMs: physics.state.finishTime,
            perfectShifts: physics.state.perfectShifts,
            maxSpeed: physics.state.speed,
            grade: calculateGrade(physics.state.finishTime),
            telemetry: telemetryRef.current
        });
        return; // Stop loop
      }
      // 5. Render
      // Clear
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Draw Track (Scrolling Lines)
      const centerX = canvas.width / 2;
      const horizonY = canvas.height * 0.2;
      // Scrolling floor texture
      const scrollOffset = (physics.state.distance * 100) % 200;
      // Grid Floor
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      // Horizontal lines (moving down)
      for (let i = 0; i < 10; i++) {
          const y = canvas.height - ((i * 100 + scrollOffset) % canvas.height);
          if (y < horizonY) continue;
          // Perspective scale
          const scale = (y - horizonY) / (canvas.height - horizonY);
          const width = canvas.width * scale * 2;
          ctx.beginPath();
          ctx.moveTo(centerX - width/2, y);
          ctx.lineTo(centerX + width/2, y);
          ctx.stroke();
      }
      // Vertical lines (perspective)
      ctx.strokeStyle = '#00F0FF'; // Neon Blue
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00F0FF';
      ctx.beginPath();
      ctx.moveTo(centerX - 20, horizonY);
      ctx.lineTo(0, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + 20, horizonY);
      ctx.lineTo(canvas.width, canvas.height);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // Car Constants
      const carY = canvas.height - 150;
      const carW = 80;
      const carH = 120;
      // --- GHOST RENDERING ---
      if (ghostTelemetry && ghostTelemetry.length > 0 && gameState === 'RACING') {
        const raceTime = now - physics.state.startTime;
        let ghostDist = 0;
        // Interpolate Ghost Distance
        if (raceTime <= 0) {
            ghostDist = 0;
        } else {
            const lastPt = ghostTelemetry[ghostTelemetry.length - 1];
            if (raceTime >= lastPt.t) {
                ghostDist = lastPt.d;
            } else {
                // Find surrounding points
                // Simple linear scan is fast enough for small telemetry arrays (< 300 points)
                const nextIdx = ghostTelemetry.findIndex(p => p.t >= raceTime);
                if (nextIdx === 0) {
                    ghostDist = ghostTelemetry[0].d;
                } else if (nextIdx !== -1) {
                    const prev = ghostTelemetry[nextIdx - 1];
                    const next = ghostTelemetry[nextIdx];
                    const ratio = (raceTime - prev.t) / (next.t - prev.t);
                    ghostDist = prev.d + (next.d - prev.d) * ratio;
                } else {
                    ghostDist = lastPt.d;
                }
            }
        }
        // Calculate Screen Position
        const relDist = ghostDist - physics.state.distance;
        // Perspective Projection Logic
        // Scale = 1.0 when relDist = 0
        // Scale < 1.0 when relDist > 0 (ahead)
        // Scale > 1.0 when relDist < 0 (behind)
        // Using a simple inverse projection for pseudo-3D feel
        const perspectiveStrength = 0.05;
        const scale = 1 / (1 + relDist * perspectiveStrength);
        // Only draw if visible (not too far, not too close/behind camera)
        if (scale > 0.1 && scale < 5) {
            const ghostY = horizonY + (carY - horizonY) * scale;
            const ghostWidth = carW * scale;
            const ghostHeight = carH * scale;
            ctx.save();
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = '#00F0FF';
            ctx.fillStyle = 'rgba(0, 240, 255, 0.1)';
            ctx.lineWidth = 2 * scale;
            // Ghost Body
            ctx.fillRect(centerX - ghostWidth/2, ghostY, ghostWidth, ghostHeight);
            ctx.strokeRect(centerX - ghostWidth/2, ghostY, ghostWidth, ghostHeight);
            // Ghost Name
            if (opponentName && scale > 0.3) {
                ctx.globalAlpha = 0.8;
                ctx.fillStyle = '#00F0FF';
                ctx.font = `bold ${Math.max(10, 14 * scale)}px monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(opponentName, centerX, ghostY - 10 * scale);
            }
            ctx.restore();
        }
      }
      // --- PLAYER CAR RENDERING ---
      // Engine Shake Effect
      const shake = (physics.state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 3;
      const shakeX = (Math.random() - 0.5) * shake;
      const shakeY = (Math.random() - 0.5) * shake;
      // Car Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(centerX + shakeX, carY + carH - 10 + shakeY, carW/1.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Car Body (Placeholder Rect)
      ctx.fillStyle = '#111';
      ctx.strokeStyle = '#FF003C'; // Neon Pink
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#FF003C';
      // Apply shake to car body
      ctx.fillRect(centerX - carW/2 + shakeX, carY + shakeY, carW, carH);
      ctx.strokeRect(centerX - carW/2 + shakeX, carY + shakeY, carW, carH);
      ctx.shadowBlur = 0;
      // Exhaust Flames
      if (physics.state.throttle) {
          ctx.fillStyle = '#FFA500';
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#FFA500';
          ctx.beginPath();
          ctx.arc(centerX - 20 + shakeX, carY + carH + shakeY, 5 + Math.random() * 8, 0, Math.PI * 2);
          ctx.arc(centerX + 20 + shakeX, carY + carH + shakeY, 5 + Math.random() * 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    // Handle Resize
    const handleResize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
    };
  }, [gameState, finishRace, ghostTelemetry, opponentName]);
  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <HUD physics={physicsRef} />
      <InputController physics={physicsRef} />
      {/* Countdown Overlay */}
      <AnimatePresence>
        {countdown !== null && (
          <motion.div
            key={countdown}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1.5, opacity: 1 }}
            exit={{ scale: 2, opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
          >
            <span className="text-9xl font-display font-bold italic text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.8)]">
              {countdown}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
function calculateGrade(timeMs: number): 'S' | 'A' | 'B' | 'C' {
  const seconds = timeMs / 1000;
  if (seconds < 10.0) return 'S';
  if (seconds < 12.0) return 'A';
  if (seconds < 15.0) return 'B';
  return 'C';
}