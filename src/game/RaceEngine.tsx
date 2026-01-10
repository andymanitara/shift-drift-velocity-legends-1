import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PhysicsEngine, PHYSICS_CONSTANTS } from './Physics';
import { InputController } from './InputController';
import { HUD } from '@/components/ui/HUD';
import { TutorialOverlay } from '@/components/game/TutorialOverlay';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { audioManager } from './AudioManager';
import { CAR_STYLES } from './assets';
import type { RunTelemetry } from '@shared/types';
export function RaceEngine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(new PhysicsEngine());
  const telemetryRef = useRef<RunTelemetry>([]);
  // Zustand selectors
  const gameState = useGameStore(s => s.gameState);
  const gameMode = useGameStore(s => s.gameMode);
  const finishRace = useGameStore(s => s.finishRace);
  const ghostTelemetry = useGameStore(s => s.ghostTelemetry);
  const opponentName = useGameStore(s => s.opponentName);
  const tutorialStep = useGameStore(s => s.tutorialStep);
  const setTutorialStep = useGameStore(s => s.setTutorialStep);
  const setGameState = useGameStore(s => s.setGameState);
  // User & Config
  const user = useUserStore(s => s.user);
  const dailyConfig = useUserStore(s => s.dailyConfig);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [launchEnabled, setLaunchEnabled] = useState(false);
  // Determine Car Style
  const carStyle = CAR_STYLES[user?.equippedCarId || 'default'] || CAR_STYLES['default'];
  // Determine Weather
  const weather = gameMode === 'DAILY' && dailyConfig ? dailyConfig.weather : 'CLEAR';
  // Audio & Countdown Logic
  useEffect(() => {
    audioManager.startEngine();
    // Apply Daily Modifiers
    if (gameMode === 'DAILY' && dailyConfig) {
      physicsRef.current.setModifiers({ gearWindowScale: dailyConfig.gearWindowMod });
    } else {
      physicsRef.current.setModifiers({ gearWindowScale: 1.0 });
    }
    // STANDARD RACE START
    if (gameState === 'COUNTDOWN' && gameMode !== 'TUTORIAL') {
      physicsRef.current.reset();
      physicsRef.current.state.gear = 0;
      telemetryRef.current = [];
      setLaunchEnabled(false);
      let count = 3;
      setCountdown(count);
      audioManager.playSfx('start');
      const interval = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdown(count);
          audioManager.playSfx('start');
        } else {
          clearInterval(interval);
          setCountdown(null);
          audioManager.playSfx('go');
          setGameState('RACING');
          setLaunchEnabled(true);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
    // TUTORIAL START LOGIC
    if (gameMode === 'TUTORIAL') {
        if (tutorialStep === 0) {
            physicsRef.current.reset();
            physicsRef.current.state.gear = 0;
            setLaunchEnabled(false);
        }
    }
    return () => {
      audioManager.stopEngine();
    };
  }, [gameState, gameMode, setGameState, tutorialStep, dailyConfig]);
  // Tutorial Specific Countdown Trigger
  useEffect(() => {
    if (gameMode === 'TUTORIAL' && tutorialStep === 2) {
        const checkThrottle = setInterval(() => {
            if (physicsRef.current.state.throttle) {
                clearInterval(checkThrottle);
                setTutorialStep(3);
                let count = 3;
                setCountdown(count);
                audioManager.playSfx('start');
                const interval = setInterval(() => {
                    count--;
                    if (count > 0) {
                        setCountdown(count);
                        audioManager.playSfx('start');
                    } else {
                        clearInterval(interval);
                        setCountdown(null);
                        audioManager.playSfx('go');
                        setLaunchEnabled(true);
                    }
                }, 1000);
            }
        }, 100);
        return () => clearInterval(checkThrottle);
    }
  }, [gameMode, tutorialStep, setTutorialStep]);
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
    // Weather State
    const rainDrops: { x: number, y: number, speed: number, len: number }[] = [];
    if (weather === 'RAIN' || weather === 'NEON_STORM') {
        for (let i = 0; i < 100; i++) {
            rainDrops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: 10 + Math.random() * 20,
                len: 10 + Math.random() * 20
            });
        }
    }
    const render = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // 1. Update Physics
      physics.update(dt, launchEnabled);
      // 2. Update Audio
      audioManager.updateEngine(physics.state.rpm);
      // 3. Record Telemetry
      if ((gameState === 'RACING' || (gameMode === 'TUTORIAL' && launchEnabled)) && !physics.state.finished) {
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
      // 4. Check End Condition
      if (physics.state.finished) {
        if (gameState !== 'FINISHED') {
            audioManager.playSfx('finish');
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
        }
        return;
      }
      // 5. Render
      // Clear
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Neon Storm Flash
      if (weather === 'NEON_STORM' && Math.random() < 0.01) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      // Draw Track
      const centerX = canvas.width / 2;
      const horizonY = canvas.height * 0.2;
      const scrollOffset = (physics.state.distance * 100) % 200;
      // Grid Floor
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
          const y = canvas.height - ((i * 100 + scrollOffset) % canvas.height);
          if (y < horizonY) continue;
          const scale = (y - horizonY) / (canvas.height - horizonY);
          const width = canvas.width * scale * 2;
          ctx.beginPath();
          ctx.moveTo(centerX - width/2, y);
          ctx.lineTo(centerX + width/2, y);
          ctx.stroke();
      }
      // Vertical lines
      ctx.strokeStyle = '#00F0FF';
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
      // Side Pillars (Speed Sensation)
      const pillarOffset = (physics.state.distance * 50) % 500;
      ctx.fillStyle = '#222';
      for (let i = 0; i < 5; i++) {
          const z = (i * 100 + pillarOffset); // distance from camera roughly
          // Simple perspective projection
          const scale = 100 / (z + 10); // fake z
          if (scale > 2 || scale < 0.1) continue;
          const py = horizonY + (canvas.height - horizonY) * scale;
          const pxLeft = centerX - (300 * scale);
          const pxRight = centerX + (300 * scale);
          const pw = 20 * scale;
          const ph = 100 * scale;
          ctx.fillRect(pxLeft, py - ph, pw, ph);
          ctx.fillRect(pxRight, py - ph, pw, ph);
      }
      // Car Constants
      const carY = canvas.height - 150;
      const carW = 80;
      const carH = 120;
      // --- GHOST RENDERING ---
      if (ghostTelemetry && ghostTelemetry.length > 0 && launchEnabled) {
        const raceTime = now - physics.state.startTime;
        let ghostDist = 0;
        if (raceTime > 0) {
            const lastPt = ghostTelemetry[ghostTelemetry.length - 1];
            if (raceTime >= lastPt.t) {
                ghostDist = lastPt.d;
            } else {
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
        const relDist = ghostDist - physics.state.distance;
        const perspectiveStrength = 0.05;
        const scale = 1 / (1 + relDist * perspectiveStrength);
        if (scale > 0.1 && scale < 5) {
            const ghostY = horizonY + (carY - horizonY) * scale;
            const ghostWidth = carW * scale;
            const ghostHeight = carH * scale;
            ctx.save();
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = '#00F0FF';
            ctx.fillStyle = 'rgba(0, 240, 255, 0.1)';
            ctx.lineWidth = 2 * scale;
            ctx.fillRect(centerX - ghostWidth/2, ghostY, ghostWidth, ghostHeight);
            ctx.strokeRect(centerX - ghostWidth/2, ghostY, ghostWidth, ghostHeight);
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
      // --- PLAYER CAR ---
      const shake = (physics.state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 3;
      const shakeX = (Math.random() - 0.5) * shake;
      const shakeY = (Math.random() - 0.5) * shake;
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(centerX + shakeX, carY + carH - 10 + shakeY, carW/1.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body (Dynamic Color)
      ctx.fillStyle = carStyle.color;
      ctx.strokeStyle = carStyle.accent;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = carStyle.accent;
      ctx.fillRect(centerX - carW/2 + shakeX, carY + shakeY, carW, carH);
      ctx.strokeRect(centerX - carW/2 + shakeX, carY + shakeY, carW, carH);
      ctx.shadowBlur = 0;
      // Exhaust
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
      // --- WEATHER RENDERING ---
      if (weather === 'RAIN' || weather === 'NEON_STORM') {
          ctx.strokeStyle = weather === 'NEON_STORM' ? '#00F0FF' : 'rgba(200, 200, 255, 0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (const drop of rainDrops) {
              ctx.moveTo(drop.x, drop.y);
              ctx.lineTo(drop.x, drop.y + drop.len);
              // Update drop
              drop.y += drop.speed + (physics.state.speed * 0.5); // Rain falls faster when moving
              if (drop.y > canvas.height) {
                  drop.y = -drop.len;
                  drop.x = Math.random() * canvas.width;
              }
          }
          ctx.stroke();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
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
  }, [gameState, finishRace, ghostTelemetry, opponentName, launchEnabled, gameMode, weather, carStyle]);
  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <HUD physics={physicsRef} />
      <InputController physics={physicsRef} />
      {gameMode === 'TUTORIAL' && <TutorialOverlay physics={physicsRef} />}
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