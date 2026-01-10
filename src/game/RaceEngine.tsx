import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PhysicsEngine, PHYSICS_CONSTANTS } from './Physics';
import { InputController } from './InputController';
import { HUD } from '@/components/ui/HUD';
import { TutorialOverlay } from '@/components/game/TutorialOverlay';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { audioManager } from './AudioManager';
import { CAR_STYLES, CarStyle } from './assets';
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
      if (physics.state.blownEngine) {
        audioManager.stopEngine();
        // We could play a breakdown sound here if we had one
      } else {
        audioManager.updateEngine(physics.state.rpm);
      }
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
            if (!physics.state.blownEngine) {
                audioManager.playSfx('finish');
            }
            // Record final point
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
                grade: physics.state.blownEngine ? null : calculateGrade(physics.state.finishTime),
                telemetry: telemetryRef.current,
                blownEngine: physics.state.blownEngine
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
      // Lane Configuration
      const LANE_OFFSET = 60; // Distance from center for each lane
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
      // Track Borders (Left/Right)
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00F0FF';
      ctx.beginPath();
      ctx.moveTo(centerX - 120, horizonY); // Left border
      ctx.lineTo(0, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + 120, horizonY); // Right border
      ctx.lineTo(canvas.width, canvas.height);
      ctx.stroke();
      // Center Divider (Dashed)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.setLineDash([20, 20]);
      ctx.lineDashOffset = -scrollOffset;
      ctx.beginPath();
      ctx.moveTo(centerX, horizonY);
      ctx.lineTo(centerX, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      // Side Pillars (Speed Sensation)
      const pillarOffset = (physics.state.distance * 50) % 500;
      ctx.fillStyle = '#222';
      for (let i = 0; i < 5; i++) {
          const z = (i * 100 + pillarOffset);
          const scale = 100 / (z + 10);
          if (scale > 2 || scale < 0.1) continue;
          const py = horizonY + (canvas.height - horizonY) * scale;
          const pxLeft = centerX - (400 * scale);
          const pxRight = centerX + (400 * scale);
          const pw = 20 * scale;
          const ph = 100 * scale;
          ctx.fillRect(pxLeft, py - ph, pw, ph);
          ctx.fillRect(pxRight, py - ph, pw, ph);
      }
      // --- FINISH LINE RENDERING ---
      const distToFinish = PHYSICS_CONSTANTS.TRACK_LENGTH - physics.state.distance;
      if (distToFinish < 500 && distToFinish > -50) {
          const z = Math.max(0, distToFinish);
          const scale = 10 / (z + 10);
          if (scale > 0 && scale < 5) {
              const py = horizonY + (canvas.height - horizonY) * scale;
              const width = canvas.width * scale * 3; // Wider for 2 lanes
              const height = 40 * scale;
              // Draw Checkerboard
              const checkSize = width / 12;
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(centerX - width/2, py, width, height);
              ctx.fillStyle = '#000000';
              for(let r=0; r<2; r++) {
                  for(let c=0; c<12; c++) {
                      if ((r+c)%2 === 0) {
                          ctx.fillRect(
                              centerX - width/2 + c*checkSize,
                              py + r*(height/2),
                              checkSize,
                              height/2
                          );
                      }
                  }
              }
              // Finish Banner Pillars
              const poleH = 200 * scale;
              ctx.fillStyle = '#444';
              ctx.fillRect(centerX - width/2 - 10*scale, py - poleH, 10*scale, poleH);
              ctx.fillRect(centerX + width/2, py - poleH, 10*scale, poleH);
              // Banner
              ctx.fillStyle = '#00F0FF';
              ctx.fillRect(centerX - width/2, py - poleH, width, 30*scale);
              ctx.fillStyle = '#000';
              ctx.font = `bold ${20*scale}px monospace`;
              ctx.textAlign = 'center';
              ctx.fillText("FINISH", centerX, py - poleH + 22*scale);
          }
      }
      // Car Constants
      const carY = canvas.height - 150;
      const carW = 80;
      const carH = 120;
      // --- GHOST RENDERING (Right Lane) ---
      if (ghostTelemetry && ghostTelemetry.length > 0 && launchEnabled) {
        const raceTime = now - physics.state.startTime;
        let ghostDist = 0;
        // Calculate Ghost Distance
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
        // Calculate Perspective for Ghost
        const relDist = ghostDist - physics.state.distance;
        const perspectiveStrength = 0.05;
        const scale = 1 / (1 + relDist * perspectiveStrength);
        if (scale > 0.1 && scale < 5) {
            const ghostY = horizonY + (carY - horizonY) * scale;
            const ghostWidth = carW * scale;
            const ghostHeight = carH * scale;
            // Lane Offset for Ghost (Right Lane)
            const ghostX = centerX + (LANE_OFFSET * scale);
            ctx.save();
            ctx.globalAlpha = 0.5; // Semi-transparent
            drawCar(ctx, ghostX, ghostY, ghostWidth, ghostHeight, { ...carStyle, color: '#00F0FF', accent: '#FFFFFF' }, 0, 0);
            // Ghost Name Tag
            if (opponentName && scale > 0.3) {
                ctx.globalAlpha = 0.8;
                ctx.fillStyle = '#00F0FF';
                ctx.font = `bold ${Math.max(10, 14 * scale)}px monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(opponentName, ghostX, ghostY - 10 * scale);
            }
            ctx.restore();
        }
      }
      // --- PLAYER CAR (Left Lane) ---
      const shake = (physics.state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 3;
      const shakeX = (Math.random() - 0.5) * shake;
      const shakeY = (Math.random() - 0.5) * shake;
      // Player is always in Left Lane
      const playerX = centerX - LANE_OFFSET;
      drawCar(ctx, playerX, carY, carW, carH, carStyle, shakeX, shakeY);
      // Exhaust
      if (physics.state.throttle && !physics.state.blownEngine) {
          ctx.fillStyle = '#FFA500';
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#FFA500';
          ctx.beginPath();
          ctx.arc(playerX - 20 + shakeX, carY + carH + shakeY, 5 + Math.random() * 8, 0, Math.PI * 2);
          ctx.arc(playerX + 20 + shakeX, carY + carH + shakeY, 5 + Math.random() * 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
      }
      // Blown Engine Smoke
      if (physics.state.blownEngine) {
          ctx.fillStyle = 'rgba(100, 100, 100, 0.5)';
          for(let i=0; i<5; i++) {
              ctx.beginPath();
              ctx.arc(
                  playerX + (Math.random() - 0.5) * 60,
                  carY + carH - 20 - Math.random() * 50,
                  10 + Math.random() * 30,
                  0, Math.PI * 2
              );
              ctx.fill();
          }
      }
      // --- SPEED LINES ---
      if (physics.state.speed > 28) { // > ~100 km/h
          const speedFactor = (physics.state.speed - 28) / 50; // 0 to 1+
          const lineCount = Math.floor(speedFactor * 20);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.lineWidth = 2;
          for(let i=0; i<lineCount; i++) {
              const angle = Math.random() * Math.PI * 2;
              const length = 50 + Math.random() * 100 * speedFactor;
              const startDist = 100 + Math.random() * 200;
              const x1 = centerX + Math.cos(angle) * startDist;
              const y1 = horizonY + Math.sin(angle) * startDist;
              const x2 = centerX + Math.cos(angle) * (startDist + length);
              const y2 = horizonY + Math.sin(angle) * (startDist + length);
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
          }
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
              drop.y += drop.speed + (physics.state.speed * 0.5);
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
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-50"
          >
            <span className="text-9xl font-display font-bold italic text-white drop-shadow-[0_0_30px_rgba(255,255,255,0.8)]">
              {countdown}
            </span>
            {opponentName && (
                <motion.span
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-2xl font-display italic text-neon-blue mt-4 drop-shadow-lg"
                >
                    VS {opponentName}
                </motion.span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
// Helper to draw detailed car
function drawCar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    style: CarStyle,
    shakeX: number,
    shakeY: number
) {
    const cx = x + shakeX;
    const cy = y + shakeY;
    const hw = w/2;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + h - 5, w/1.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body Base
    ctx.fillStyle = style.color;
    ctx.beginPath();
    // Rounded chassis shape
    ctx.moveTo(cx - hw + 10, cy);
    ctx.lineTo(cx + hw - 10, cy);
    ctx.quadraticCurveTo(cx + hw, cy, cx + hw, cy + 20);
    ctx.lineTo(cx + hw, cy + h - 10);
    ctx.quadraticCurveTo(cx + hw, cy + h, cx + hw - 10, cy + h);
    ctx.lineTo(cx - hw + 10, cy + h);
    ctx.quadraticCurveTo(cx - hw, cy + h, cx - hw, cy + h - 10);
    ctx.lineTo(cx - hw, cy + 20);
    ctx.quadraticCurveTo(cx - hw, cy, cx - hw + 10, cy);
    ctx.fill();
    // Accent Stripes
    ctx.fillStyle = style.accent;
    ctx.fillRect(cx - 10, cy, 20, h);
    // Windshield (Rear view)
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(cx - hw + 15, cy + 10);
    ctx.lineTo(cx + hw - 15, cy + 10);
    ctx.lineTo(cx + hw - 10, cy + 40);
    ctx.lineTo(cx - hw + 10, cy + 40);
    ctx.fill();
    // Tail Lights
    ctx.fillStyle = '#FF0000';
    ctx.shadowColor = '#FF0000';
    ctx.shadowBlur = 15;
    ctx.fillRect(cx - hw + 5, cy + 15, 10, 20);
    ctx.fillRect(cx + hw - 15, cy + 15, 10, 20);
    ctx.shadowBlur = 0;
    // Glow underbody
    ctx.shadowColor = style.accent;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = style.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - hw, cy + h - 5, w, 2);
    ctx.shadowBlur = 0;
}
function calculateGrade(timeMs: number): 'S' | 'A' | 'B' | 'C' {
  const seconds = timeMs / 1000;
  if (seconds < 10.0) return 'S';
  if (seconds < 12.0) return 'A';
  if (seconds < 15.0) return 'B';
  return 'C';
}