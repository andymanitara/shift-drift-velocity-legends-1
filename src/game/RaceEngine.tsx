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
import { loadImage, createPattern, getAsphaltTextureURI } from './CanvasUtils';
import type { RunTelemetry } from '@shared/types';
export function RaceEngine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(new PhysicsEngine());
  const telemetryRef = useRef<RunTelemetry>([]);
  const cameraOffsetRef = useRef(0);
  const lastFeedbackIdRef = useRef(0);
  // Zustand selectors
  const gameState = useGameStore(s => s.gameState);
  const gameMode = useGameStore(s => s.gameMode);
  const finishRace = useGameStore(s => s.finishRace);
  const ghostTelemetry = useGameStore(s => s.ghostTelemetry);
  const ghostVehicleId = useGameStore(s => s.ghostVehicleId);
  const opponentName = useGameStore(s => s.opponentName);
  const tutorialStep = useGameStore(s => s.tutorialStep);
  const setTutorialStep = useGameStore(s => s.setTutorialStep);
  const setGameState = useGameStore(s => s.setGameState);
  // User & Config
  const user = useUserStore(s => s.user);
  const dailyConfig = useUserStore(s => s.dailyConfig);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [launchEnabled, setLaunchEnabled] = useState(false);
  // Asset Refs
  const assetsRef = useRef<{
    playerCar: HTMLImageElement | null;
    ghostCar: HTMLImageElement | null;
    trackPattern: CanvasPattern | null;
  }>({
    playerCar: null,
    ghostCar: null,
    trackPattern: null
  });
  // Determine Car Style
  const playerCarId = user?.equippedCarId || 'default';
  const playerCarStyle = CAR_STYLES[playerCarId] || CAR_STYLES['default'];
  const ghostCarId = ghostVehicleId || 'default';
  const ghostCarStyle = CAR_STYLES[ghostCarId] || CAR_STYLES['default'];
  // Determine Weather
  const weather = gameMode === 'DAILY' && dailyConfig ? dailyConfig.weather : 'CLEAR';
  // Preload Assets
  useEffect(() => {
    let isMounted = true;
    const loadAssets = async () => {
      try {
        // Load Player Car
        const pCar = await loadImage(playerCarStyle.svg);
        // Load Ghost Car (if needed)
        let gCar = null;
        if (ghostTelemetry) {
          gCar = await loadImage(ghostCarStyle.svg);
        }
        // Load Track Texture
        if (isMounted) {
          assetsRef.current.playerCar = pCar;
          assetsRef.current.ghostCar = gCar;
        }
      } catch (e) {
        console.error("Failed to load race assets", e);
      }
    };
    loadAssets();
    return () => { isMounted = false; };
  }, [playerCarStyle, ghostCarStyle, ghostTelemetry]);
  // Initialize Track Pattern once canvas is available
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const initPattern = async () => {
      const pattern = await createPattern(ctx, getAsphaltTextureURI());
      if (pattern) {
        assetsRef.current.trackPattern = pattern;
      }
    };
    initPattern();
  }, []);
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
    let lastSpeed = 0;
    const physics = physicsRef.current;
    // Weather State
    const rainDrops: { x: number, y: number, speed: number, len: number }[] = [];
    if (weather === 'RAIN' || weather === 'NEON_STORM') {
        for (let i = 0; i < 150; i++) {
            rainDrops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: 15 + Math.random() * 25,
                len: 15 + Math.random() * 25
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
      } else {
        audioManager.updateEngine(physics.state.rpm);
      }
      // Check for Boost Audio Trigger
      if (physics.state.feedback && physics.state.feedback.id > lastFeedbackIdRef.current) {
        lastFeedbackIdRef.current = physics.state.feedback.id;
        if (physics.state.feedback.text.includes("PERFECT") || physics.state.feedback.text.includes("BOOST")) {
            audioManager.playBoost();
        }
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
      // --- DYNAMIC CAMERA ---
      // Calculate acceleration for camera lag
      const accel = (physics.state.speed - lastSpeed) / dt;
      lastSpeed = physics.state.speed;
      // Target camera Y offset (positive = down/lag)
      // Only lag when accelerating
      const targetCameraY = physics.state.throttle ? Math.min(30, accel * 3) : 0;
      // Smoothly interpolate
      cameraOffsetRef.current = cameraOffsetRef.current + (targetCameraY - cameraOffsetRef.current) * 5 * dt;
      // Shake Effect (increases with speed and streak)
      const shakeIntensity = (physics.state.speed / 40) + (physics.state.currentStreak * 1.5);
      const shakeX = (Math.random() - 0.5) * shakeIntensity;
      const shakeY = (Math.random() - 0.5) * shakeIntensity;
      // Apply Camera Transform
      ctx.save();
      ctx.translate(0, cameraOffsetRef.current + shakeY);
      const horizonY = canvas.height * 0.2;
      // --- SKY RENDERING ---
      if (weather === 'NEON_STORM') {
          const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
          grad.addColorStop(0, '#0f0014'); // Dark purple
          grad.addColorStop(1, '#2d0036'); // Lighter purple
          ctx.fillStyle = grad;
      } else {
          // Clear Night Sky
          ctx.fillStyle = '#0a0a0a';
      }
      ctx.fillRect(0, -50, canvas.width, horizonY + 50); // Fill top part
      // --- GROUND RENDERING ---
      // Grass/Dirt on sides
      ctx.fillStyle = '#2d3748'; // Dark dirt/grass
      ctx.fillRect(0, horizonY, canvas.width, canvas.height - horizonY);
      const centerX = canvas.width / 2;
      const scrollOffset = (physics.state.distance * 100) % 200;
      // Lane Configuration
      const LANE_OFFSET = 60; // Distance from center for each lane
      // Track Surface (Perspective Trapezoid)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX - 200, canvas.height);
      ctx.lineTo(centerX - 50, horizonY);
      ctx.lineTo(centerX + 50, horizonY);
      ctx.lineTo(centerX + 200, canvas.height);
      ctx.clip(); // Clip drawing to track area
      // Draw Asphalt Texture inside track
      if (assetsRef.current.trackPattern) {
          // Scroll effect for texture
          const textureScroll = (physics.state.distance * 500) % 200;
          ctx.translate(0, textureScroll);
          ctx.fillStyle = assetsRef.current.trackPattern;
          ctx.fillRect(centerX - 200, horizonY - textureScroll, 400, canvas.height - horizonY + 200); // Oversize to cover scroll
          ctx.translate(0, -textureScroll); // Reset
      } else {
          ctx.fillStyle = '#1a1a1a';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.restore();
      // Lane Markings
      // Center Divider (White Dashed)
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 2;
      ctx.setLineDash([30, 30]);
      ctx.lineDashOffset = -scrollOffset;
      ctx.beginPath();
      ctx.moveTo(centerX, horizonY);
      ctx.lineTo(centerX, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
      // Edge Lines (Yellow Solid)
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(centerX - 50, horizonY); // Left edge
      ctx.lineTo(centerX - 200, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + 50, horizonY); // Right edge
      ctx.lineTo(centerX + 200, canvas.height);
      ctx.stroke();
      // Concrete Barriers
      const barrierOffset = (physics.state.distance * 50) % 500;
      ctx.fillStyle = '#4a4a4a'; // Concrete
      for (let i = 0; i < 5; i++) {
          const z = (i * 100 + barrierOffset);
          const scale = 100 / (z + 10);
          if (scale > 2 || scale < 0.1) continue;
          const py = horizonY + (canvas.height - horizonY) * scale;
          const pxLeft = centerX - (220 * scale);
          const pxRight = centerX + (220 * scale);
          const pw = 40 * scale;
          const ph = 30 * scale;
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
              const width = canvas.width * scale * 3;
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
              ctx.fillStyle = '#111';
              ctx.fillRect(centerX - width/2, py - poleH, width, 30*scale);
              ctx.fillStyle = '#fff';
              ctx.font = `bold ${20*scale}px monospace`;
              ctx.textAlign = 'center';
              ctx.fillText("FINISH", centerX, py - poleH + 22*scale);
          }
      }
      // Car Constants
      const carY = canvas.height - 180;
      const carW = 70;
      const carH = 140;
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
            ctx.globalAlpha = 0.6; // Semi-transparent
            // Draw Ghost Car Image if loaded, else fallback
            if (assetsRef.current.ghostCar) {
                // Draw Shadow
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.beginPath();
                ctx.ellipse(ghostX, ghostY + ghostHeight - 5*scale, ghostWidth/1.4, 8*scale, 0, 0, Math.PI * 2);
                ctx.fill();
                // Draw Image
                ctx.drawImage(assetsRef.current.ghostCar, ghostX - ghostWidth/2, ghostY, ghostWidth, ghostHeight);
            } else {
                drawCarFallback(ctx, ghostX, ghostY, ghostWidth, ghostHeight, { ...ghostCarStyle, color: '#ffffff', accent: '#cccccc' }, 0, 0);
            }
            // Ghost Name Tag
            if (opponentName && scale > 0.3) {
                ctx.globalAlpha = 0.8;
                ctx.fillStyle = '#fff';
                ctx.font = `bold ${Math.max(10, 14 * scale)}px monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(opponentName, ghostX, ghostY - 10 * scale);
            }
            ctx.restore();
        }
      }
      // --- PLAYER CAR (Left Lane) ---
      // Player is always in Left Lane
      const playerX = centerX - LANE_OFFSET;
      // EXHAUST FLAMES (Visual FX)
      if (physics.state.isShifting && physics.state.currentStreak > 0) {
          const flameScale = 1 + (physics.state.currentStreak * 0.2);
          const flicker = Math.random() * 0.5 + 0.5;
          ctx.save();
          ctx.translate(playerX, carY + carH);
          // Left Exhaust
          ctx.fillStyle = `rgba(255, ${100 + Math.random()*100}, 0, ${0.8 * flicker})`;
          ctx.beginPath();
          ctx.moveTo(-25, 0);
          ctx.lineTo(-20, 20 * flameScale * flicker);
          ctx.lineTo(-15, 0);
          ctx.fill();
          // Right Exhaust
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(20, 20 * flameScale * flicker);
          ctx.lineTo(25, 0);
          ctx.fill();
          ctx.restore();
      }
      if (assetsRef.current.playerCar) {
          // Draw Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.ellipse(playerX, carY + carH - 5, carW/1.4, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Draw Image
          ctx.drawImage(assetsRef.current.playerCar, playerX - carW/2, carY, carW, carH);
      } else {
          drawCarFallback(ctx, playerX, carY, carW, carH, playerCarStyle, 0, 0);
      }
      // Exhaust Smoke (Realistic)
      if (physics.state.throttle && !physics.state.blownEngine) {
          ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
          ctx.beginPath();
          ctx.arc(playerX - 20, carY + carH, 5 + Math.random() * 5, 0, Math.PI * 2);
          ctx.arc(playerX + 20, carY + carH, 5 + Math.random() * 5, 0, Math.PI * 2);
          ctx.fill();
      }
      // Blown Engine Smoke
      if (physics.state.blownEngine) {
          ctx.fillStyle = 'rgba(50, 50, 50, 0.6)';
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
      // --- SPEED LINES (Enhanced) ---
      if (physics.state.speed > 28) { // > ~100 km/h
          const speedFactor = (physics.state.speed - 28) / 50;
          // More lines if streak is active
          const streakFactor = 1 + (physics.state.currentStreak * 0.5);
          const lineCount = Math.floor(speedFactor * 10 * streakFactor);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.05 * streakFactor})`;
          ctx.lineWidth = 1;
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
          const isStorm = weather === 'NEON_STORM';
          ctx.strokeStyle = isStorm ? 'rgba(200, 0, 255, 0.6)' : 'rgba(200, 200, 255, 0.5)'; // Purple rain for storm
          ctx.lineWidth = 1.5;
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
          // Lightning Effect
          if (isStorm) {
             // Random lightning flash
             if (Math.random() < 0.005) { // Low probability per frame
                 ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.3 + 0.1})`;
                 ctx.fillRect(0, 0, canvas.width, canvas.height);
             }
          }
      }
      // Restore Camera Transform
      ctx.restore();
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
  }, [gameState, finishRace, ghostTelemetry, opponentName, launchEnabled, gameMode, weather, playerCarStyle, ghostCarStyle]);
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
            <span className="text-9xl font-display font-bold italic text-white drop-shadow-lg">
              {countdown}
            </span>
            {opponentName && (
                <motion.span
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-2xl font-display italic text-white mt-4 drop-shadow-md"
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
// Fallback renderer if image fails to load
function drawCarFallback(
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
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + h - 5, w/1.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body Base
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.moveTo(cx - hw + 5, cy);
    ctx.lineTo(cx + hw - 5, cy);
    ctx.lineTo(cx + hw, cy + h * 0.3);
    ctx.lineTo(cx + hw, cy + h - 5);
    ctx.lineTo(cx - hw, cy + h - 5);
    ctx.lineTo(cx - hw, cy + h * 0.3);
    ctx.closePath();
    ctx.fill();
    // Roof/Cabin
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(cx - hw + 10, cy + h * 0.3);
    ctx.lineTo(cx + hw - 10, cy + h * 0.3);
    ctx.lineTo(cx + hw - 12, cy + h * 0.7);
    ctx.lineTo(cx - hw + 12, cy + h * 0.7);
    ctx.closePath();
    ctx.fill();
    // Tail Lights
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(cx - hw + 5, cy + h - 10, 15, 5);
    ctx.fillRect(cx + hw - 20, cy + h - 10, 15, 5);
}
function calculateGrade(timeMs: number): 'S' | 'A' | 'B' | 'C' {
  const seconds = timeMs / 1000;
  if (seconds < 10.0) return 'S';
  if (seconds < 12.0) return 'A';
  if (seconds < 15.0) return 'B';
  return 'C';
}