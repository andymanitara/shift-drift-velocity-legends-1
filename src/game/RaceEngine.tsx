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
  const lastFeedbackIdRef = useRef(0);
  const skidMarksRef = useRef<{ d: number, x: number, alpha: number }[]>([]);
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
      skidMarksRef.current = []; // Clear skids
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
            skidMarksRef.current = [];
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
  // Game Loop (Rendering & Physics)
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
        for (let i = 0; i < 150; i++) {
            rainDrops.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                speed: 15 + Math.random() * 25,
                len: 15 + Math.random() * 25
            });
        }
    }
    // 2D Rendering Constants
    const PIXELS_PER_METER = 20; // Scale: 1m = 20px
    const TRACK_WIDTH = 320; // Fixed track width in pixels
    const LANE_WIDTH = TRACK_WIDTH / 2;
    const CAR_WIDTH = 60;
    const CAR_HEIGHT = 120;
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
      // 5. Render - PURE 2D TOP-DOWN
      // Clear Screen
      ctx.fillStyle = '#111'; // Dark background
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const playerScreenY = canvas.height * 0.7; // Fixed player Y position
      // Calculate Scroll Offset (World Y)
      const scrollY = physics.state.distance * PIXELS_PER_METER;
      // --- TRACK RENDERING ---
      ctx.save();
      // Draw Grass/Dirt Sides
      ctx.fillStyle = '#1a1a1a'; // Darker surroundings
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Draw Asphalt Track
      const trackLeft = centerX - TRACK_WIDTH / 2;
      if (assetsRef.current.trackPattern) {
          ctx.fillStyle = assetsRef.current.trackPattern;
          // Offset pattern by scrollY to create movement illusion
          ctx.save();
          ctx.translate(0, scrollY % 200); // 200 is pattern tile size assumption
          ctx.fillRect(trackLeft, -200, TRACK_WIDTH, canvas.height + 200);
          ctx.restore();
      } else {
          ctx.fillStyle = '#333';
          ctx.fillRect(trackLeft, 0, TRACK_WIDTH, canvas.height);
      }
      // Draw Lane Markings
      // Center Line (Dashed)
      ctx.strokeStyle = '#e5e5e5';
      ctx.lineWidth = 4;
      ctx.setLineDash([40, 40]); // 2m dash, 2m gap approx
      ctx.lineDashOffset = -scrollY;
      ctx.beginPath();
      ctx.moveTo(centerX, 0);
      ctx.lineTo(centerX, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
      // Edge Lines (Solid)
      ctx.strokeStyle = '#fbbf24'; // Yellow
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(trackLeft, 0);
      ctx.lineTo(trackLeft, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(trackLeft + TRACK_WIDTH, 0);
      ctx.lineTo(trackLeft + TRACK_WIDTH, canvas.height);
      ctx.stroke();
      // Start Line
      const drawHorizontalLine = (distMeters: number, color: string, width: number) => {
          const screenY = playerScreenY + (physics.state.distance - distMeters) * PIXELS_PER_METER;
          if (screenY > -50 && screenY < canvas.height + 50) {
              ctx.fillStyle = color;
              ctx.fillRect(trackLeft, screenY - width/2, TRACK_WIDTH, width);
          }
      };
      // Draw Start Line
      drawHorizontalLine(0, '#fff', 10); // Start line at 0m
      // Draw Finish Line
      const finishDist = PHYSICS_CONSTANTS.TRACK_LENGTH;
      const finishScreenY = playerScreenY + (physics.state.distance - finishDist) * PIXELS_PER_METER;
      if (finishScreenY > -200 && finishScreenY < canvas.height + 200) {
          // Checkerboard pattern
          const checkSize = 20;
          const rows = 4;
          const cols = TRACK_WIDTH / checkSize;
          for(let r=0; r<rows; r++) {
              for(let c=0; c<cols; c++) {
                  ctx.fillStyle = (r+c)%2 === 0 ? '#fff' : '#000';
                  ctx.fillRect(
                      trackLeft + c*checkSize,
                      finishScreenY - (rows*checkSize)/2 + r*checkSize,
                      checkSize,
                      checkSize
                  );
              }
          }
          // Banner Pillars
          ctx.fillStyle = '#444';
          ctx.fillRect(trackLeft - 20, finishScreenY - 20, 20, 40);
          ctx.fillRect(trackLeft + TRACK_WIDTH, finishScreenY - 20, 20, 40);
      }
      // --- SKID MARKS RENDERING ---
      // Update Skid Marks
      if (physics.state.isSkidding) {
          const playerX = centerX - LANE_WIDTH / 2;
          const tireOffset = 20;
          skidMarksRef.current.push({
              d: physics.state.distance,
              x: playerX - tireOffset,
              alpha: 1.0
          });
          skidMarksRef.current.push({
              d: physics.state.distance,
              x: playerX + tireOffset,
              alpha: 1.0
          });
      }
      // Draw Skid Marks
      ctx.save();
      ctx.fillStyle = '#111'; // Dark skid mark
      for (let i = 0; i < skidMarksRef.current.length; i++) {
          const mark = skidMarksRef.current[i];
          const screenY = playerScreenY + (physics.state.distance - mark.d) * PIXELS_PER_METER;
          // Pruning & Visibility Check
          if (screenY > canvas.height + 100) {
              // Optimization: Could remove from array here, but for MVP just skip
              continue;
          }
          if (screenY < -100) continue;
          ctx.globalAlpha = mark.alpha * 0.5;
          ctx.fillRect(mark.x - 4, screenY, 8, 4);
      }
      ctx.restore();
      // --- GHOST CAR RENDERING ---
      if (ghostTelemetry && ghostTelemetry.length > 0 && launchEnabled) {
        const raceTime = now - physics.state.startTime;
        // GHOST VISIBILITY RULE:
        // Invisible at start. Fades in after 1.5s.
        let ghostAlpha = 0;
        if (raceTime > 1500) {
            ghostAlpha = Math.min(0.6, (raceTime - 1500) / 1000); // Fade to 0.6 over 1s
        }
        if (ghostAlpha > 0) {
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
            // Calculate Ghost Screen Position
            // Ghost is in Right Lane
            const ghostX = centerX + LANE_WIDTH / 2;
            const ghostScreenY = playerScreenY + (physics.state.distance - ghostDist) * PIXELS_PER_METER;
            // Only draw if on screen
            if (ghostScreenY > -CAR_HEIGHT && ghostScreenY < canvas.height + CAR_HEIGHT) {
                ctx.save();
                ctx.globalAlpha = ghostAlpha;
                // Draw Ghost
                if (assetsRef.current.ghostCar) {
                    ctx.drawImage(
                        assetsRef.current.ghostCar,
                        ghostX - CAR_WIDTH/2,
                        ghostScreenY - CAR_HEIGHT/2,
                        CAR_WIDTH,
                        CAR_HEIGHT
                    );
                } else {
                    drawCarFallback(ctx, ghostX, ghostScreenY, CAR_WIDTH, CAR_HEIGHT, { ...ghostCarStyle, color: '#fff' });
                }
                // Name Tag
                if (opponentName) {
                    ctx.globalAlpha = ghostAlpha + 0.2;
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 12px monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText(opponentName, ghostX, ghostScreenY - CAR_HEIGHT/2 - 10);
                }
                ctx.restore();
            }
        }
      }
      // --- PLAYER CAR RENDERING ---
      // Player is in Left Lane
      const playerX = centerX - LANE_WIDTH / 2;
      // Camera Shake (2D Translation)
      const shakeIntensity = (physics.state.speed / 50) + (physics.state.currentStreak * 1.0);
      const shakeX = (Math.random() - 0.5) * shakeIntensity;
      const shakeY = (Math.random() - 0.5) * shakeIntensity;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      // Exhaust Flames (Top Down)
      if (physics.state.isShifting && physics.state.currentStreak > 0) {
          const flameLen = 20 + (physics.state.currentStreak * 5);
          ctx.fillStyle = `rgba(255, ${100 + Math.random()*100}, 0, 0.8)`;
          // Left Exhaust
          ctx.beginPath();
          ctx.moveTo(playerX - 15, playerScreenY + CAR_HEIGHT/2);
          ctx.lineTo(playerX - 15, playerScreenY + CAR_HEIGHT/2 + flameLen);
          ctx.lineTo(playerX - 5, playerScreenY + CAR_HEIGHT/2);
          ctx.fill();
          // Right Exhaust
          ctx.beginPath();
          ctx.moveTo(playerX + 15, playerScreenY + CAR_HEIGHT/2);
          ctx.lineTo(playerX + 15, playerScreenY + CAR_HEIGHT/2 + flameLen);
          ctx.lineTo(playerX + 5, playerScreenY + CAR_HEIGHT/2);
          ctx.fill();
      }
      // Draw Player Car
      if (assetsRef.current.playerCar) {
          ctx.drawImage(
              assetsRef.current.playerCar,
              playerX - CAR_WIDTH/2,
              playerScreenY - CAR_HEIGHT/2,
              CAR_WIDTH,
              CAR_HEIGHT
          );
      } else {
          drawCarFallback(ctx, playerX, playerScreenY, CAR_WIDTH, CAR_HEIGHT, playerCarStyle);
      }
      // Blown Engine Smoke
      if (physics.state.blownEngine) {
          ctx.fillStyle = 'rgba(50, 50, 50, 0.6)';
          for(let i=0; i<5; i++) {
              ctx.beginPath();
              ctx.arc(
                  playerX + (Math.random() - 0.5) * 40,
                  playerScreenY - 20 - Math.random() * 40,
                  10 + Math.random() * 20,
                  0, Math.PI * 2
              );
              ctx.fill();
          }
      }
      ctx.restore(); // End Camera Shake
      // --- SPEED LINES ---
      if (physics.state.speed > 20) {
          const speedFactor = Math.min(1, (physics.state.speed - 20) / 80);
          const lineCount = Math.floor(speedFactor * 20);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 * speedFactor})`;
          ctx.lineWidth = 2;
          for(let i=0; i<lineCount; i++) {
              const x = Math.random() * canvas.width;
              const y = Math.random() * canvas.height;
              const len = 50 + Math.random() * 100;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x, y + len);
              ctx.stroke();
          }
      }
      // --- WEATHER RENDERING ---
      if (weather === 'RAIN' || weather === 'NEON_STORM') {
          const isStorm = weather === 'NEON_STORM';
          ctx.strokeStyle = isStorm ? 'rgba(200, 0, 255, 0.6)' : 'rgba(200, 200, 255, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (const drop of rainDrops) {
              ctx.moveTo(drop.x, drop.y);
              ctx.lineTo(drop.x, drop.y + drop.len);
              // Update drop
              drop.y += drop.speed + (physics.state.speed * PIXELS_PER_METER * 0.02); // Rain falls faster when moving
              if (drop.y > canvas.height) {
                  drop.y = -drop.len;
                  drop.x = Math.random() * canvas.width;
              }
          }
          ctx.stroke();
          // Lightning
          if (isStorm && Math.random() < 0.005) {
             ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.3 + 0.1})`;
             ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
      }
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
// Fallback renderer (Simple 2D Rectangle)
function drawCarFallback(
    ctx: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    w: number, 
    h: number, 
    style: CarStyle
) {
    const hw = w/2;
    const hh = h/2;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x - hw + 5, y - hh + 5, w, h);
    // Body
    ctx.fillStyle = style.color;
    ctx.fillRect(x - hw, y - hh, w, h);
    // Roof
    ctx.fillStyle = '#111';
    ctx.fillRect(x - hw + 5, y - hh + 30, w - 10, h - 50);
    // Lights
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - hw + 5, y - hh + 2, 10, 5);
    ctx.fillRect(x + hw - 15, y - hh + 2, 10, 5);
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(x - hw + 5, y + hh - 5, 10, 3);
    ctx.fillRect(x + hw - 15, y + hh - 5, 10, 3);
}
function calculateGrade(timeMs: number): 'S' | 'A' | 'B' | 'C' {
  const seconds = timeMs / 1000;
  if (seconds < 10.0) return 'S';
  if (seconds < 12.0) return 'A';
  if (seconds < 15.0) return 'B';
  return 'C';
}