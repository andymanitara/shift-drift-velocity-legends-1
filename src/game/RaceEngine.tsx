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
import { RotateCcw, X, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
// --- PARTICLE SYSTEM TYPES ---
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: 'SMOKE' | 'FLAME' | 'SPARK';
  alpha: number;
}
export function RaceEngine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(new PhysicsEngine());
  const telemetryRef = useRef<RunTelemetry>([]);
  const lastFeedbackIdRef = useRef(0);
  const skidMarksRef = useRef<{ d: number, x: number, alpha: number }[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  // Track previous gears to detect shifts for FX
  const lastGearRef = useRef<number>(0);
  const lastGhostGearRef = useRef<number>(0);
  // Replay State
  const replayStartTimeRef = useRef<number>(0);
  // Finishing State for Coasting Sequence
  const finishingStateRef = useRef({
    isFinishing: false,
    finishTime: 0,
    visualDistance: 0
  });
  // Zustand selectors
  const gameState = useGameStore(s => s.gameState);
  const gameMode = useGameStore(s => s.gameMode);
  const finishRace = useGameStore(s => s.finishRace);
  const ghostTelemetry = useGameStore(s => s.ghostTelemetry);
  const ghostVehicleId = useGameStore(s => s.ghostVehicleId);
  const ghostReactionTime = useGameStore(s => s.ghostReactionTime);
  const opponentName = useGameStore(s => s.opponentName);
  const tutorialStep = useGameStore(s => s.tutorialStep);
  const setTutorialStep = useGameStore(s => s.setTutorialStep);
  const setGameState = useGameStore(s => s.setGameState);
  const lastRun = useGameStore(s => s.lastRun);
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
    // Reset Finishing State
    finishingStateRef.current = {
        isFinishing: false,
        finishTime: 0,
        visualDistance: 0
    };
    // REPLAY MODE INIT
    if (gameState === 'REPLAY') {
        physicsRef.current.reset();
        telemetryRef.current = [];
        skidMarksRef.current = [];
        particlesRef.current = [];
        lastGearRef.current = 0;
        lastGhostGearRef.current = 0;
        replayStartTimeRef.current = performance.now();
        setLaunchEnabled(false);
        setCountdown(null);
        return;
    }
    // STANDARD RACE START
    if (gameState === 'COUNTDOWN' && gameMode !== 'TUTORIAL') {
      physicsRef.current.reset();
      physicsRef.current.state.gear = 0;
      telemetryRef.current = [];
      skidMarksRef.current = []; // Clear skids
      particlesRef.current = []; // Clear particles
      lastGearRef.current = 0;
      lastGhostGearRef.current = 0;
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
          // Set Global Race Start Time (Green Light)
          physicsRef.current.state.raceStartTime = performance.now();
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
            particlesRef.current = [];
            setLaunchEnabled(false);
        }
    }
    return () => {
      audioManager.stopEngine();
      audioManager.stopSkid();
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
                        // Set Global Race Start Time for Tutorial too
                        physicsRef.current.state.raceStartTime = performance.now();
                        setLaunchEnabled(true);
                    }
                }, 1000);
            }
        }, 100);
        return () => clearInterval(checkThrottle);
    }
  }, [gameMode, tutorialStep, setTutorialStep]);
  // --- PARTICLE HELPERS ---
  const spawnParticle = (
    x: number,
    y: number,
    type: 'SMOKE' | 'FLAME' | 'SPARK',
    baseSpeed: number
  ) => {
    const angle = (Math.random() - 0.5) * 1.5; // Spread
    let vx = Math.sin(angle) * 20;
    let vy = baseSpeed; // Move with track/exhaust
    let life = 1.0;
    let size = 5;
    let color = '#fff';
    if (type === 'SMOKE') {
        size = 10 + Math.random() * 10;
        life = 0.5 + Math.random() * 0.5;
        color = `rgba(200, 200, 200, ${0.2 + Math.random() * 0.3})`;
        vx = (Math.random() - 0.5) * 30;
        vy = baseSpeed + 50 + Math.random() * 50; // Move down faster than track
    } else if (type === 'FLAME') {
        size = 8 + Math.random() * 6;
        life = 0.2 + Math.random() * 0.2;
        const r = 255;
        const g = 100 + Math.floor(Math.random() * 155);
        color = `rgba(${r}, ${g}, 0, 0.8)`;
        vx = (Math.random() - 0.5) * 10;
        vy = baseSpeed + 150; // Shoot out fast
    } else if (type === 'SPARK') {
        size = 2;
        life = 0.3;
        color = '#ffff00';
        vx = (Math.random() - 0.5) * 100;
        vy = baseSpeed + (Math.random() - 0.5) * 100;
    }
    particlesRef.current.push({
        x, y, vx, vy, life, maxLife: life, size, color, type, alpha: 1
    });
  };
  const updateParticles = (dt: number) => {
    for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= dt;
        if (p.life <= 0) {
            particlesRef.current.splice(i, 1);
            continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'SMOKE') {
            p.size += 20 * dt; // Expand
            p.alpha = p.life / p.maxLife;
        } else if (p.type === 'FLAME') {
            p.size -= 10 * dt; // Shrink
            p.alpha = p.life / p.maxLife;
        }
    }
  };
  const drawParticles = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    for (const p of particlesRef.current) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
  };
  const drawHeadlights = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Create gradient for light beam
    const grad = ctx.createLinearGradient(0, 0, 0, -300);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    // Left Beam
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-60, -300);
    ctx.lineTo(10, -300);
    ctx.lineTo(-10, 0);
    ctx.fill();
    // Right Beam
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(60, -300);
    ctx.lineTo(-10, -300);
    ctx.lineTo(10, 0);
    ctx.fill();
    ctx.restore();
  };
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
    const render = (_now: number) => {
      // Use performance.now() for consistent timing across physics and rendering
      const perfNow = performance.now();
      const dt = (perfNow - lastTime) / 1000;
      lastTime = perfNow;
      // --- REPLAY MODE LOGIC ---
      if (gameState === 'REPLAY' && lastRun?.telemetry && lastRun.telemetry.length > 0) {
        const replayT = perfNow - replayStartTimeRef.current;
        const totalDuration = lastRun.telemetry[lastRun.telemetry.length - 1].t;
        // Loop Replay
        if (replayT > totalDuration + 2000) {
            replayStartTimeRef.current = perfNow;
            // Clear particles on loop
            particlesRef.current = [];
            skidMarksRef.current = [];
        }
        // Sync raceStartTime for HUD
        physics.state.raceStartTime = replayStartTimeRef.current;
        // Interpolate Telemetry
        let currentPt = lastRun.telemetry[0];
        if (replayT > 0) {
            // Find segment
            // Simple linear scan (optimization: remember last index)
            for (let i = 0; i < lastRun.telemetry.length - 1; i++) {
                if (replayT >= lastRun.telemetry[i].t && replayT < lastRun.telemetry[i+1].t) {
                    const p0 = lastRun.telemetry[i];
                    const p1 = lastRun.telemetry[i+1];
                    const ratio = (replayT - p0.t) / (p1.t - p0.t);
                    currentPt = {
                        t: replayT,
                        rpm: p0.rpm + (p1.rpm - p0.rpm) * ratio,
                        speed: p0.speed + (p1.speed - p0.speed) * ratio,
                        gear: p0.gear, // Discrete
                        d: p0.d + (p1.d - p0.d) * ratio
                    };
                    break;
                }
            }
            if (replayT >= totalDuration) {
                currentPt = lastRun.telemetry[lastRun.telemetry.length - 1];
            }
        }
        // Update Physics State for Visuals
        physics.state.rpm = currentPt.rpm;
        physics.state.speed = currentPt.speed;
        physics.state.gear = currentPt.gear;
        physics.state.distance = currentPt.d;
        physics.state.throttle = true; // Assume throttle for visuals
        // Replay Audio (Simplified)
        audioManager.updateEngine(physics.state.rpm);
      } else {
        // --- NORMAL GAMEPLAY LOGIC ---
        // 1. Update Physics
        physics.update(dt, launchEnabled);
        // 2. Update Audio
        if (physics.state.blownEngine) {
            audioManager.stopEngine();
            audioManager.stopSkid();
        } else {
            audioManager.updateEngine(physics.state.rpm);
            // Skid Audio
            if (physics.state.isSkidding && physics.state.speed > 5) {
                audioManager.startSkid();
            } else {
                audioManager.stopSkid();
            }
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
            if (perfNow - lastTelemetryTime > 100 && physics.state.startTime > 0) {
            telemetryRef.current.push({
                t: perfNow - physics.state.startTime,
                rpm: physics.state.rpm,
                speed: physics.state.speed,
                gear: physics.state.gear,
                d: physics.state.distance
            });
            lastTelemetryTime = perfNow;
            }
        }
        // 4. Check End Condition & Handle Coasting
        if (physics.state.finished) {
            if (!finishingStateRef.current.isFinishing) {
                // First frame of finish
                finishingStateRef.current.isFinishing = true;
                finishingStateRef.current.finishTime = perfNow;
                finishingStateRef.current.visualDistance = physics.state.distance;
                // Record final point
                // Ensure telemetry is not empty before accessing last element
                const finalTelemetryTime = finishingStateRef.current.finishTime - physics.state.startTime;
                if (telemetryRef.current.length === 0 || telemetryRef.current[telemetryRef.current.length - 1].t !== finalTelemetryTime) {
                    telemetryRef.current.push({
                        t: finalTelemetryTime,
                        rpm: physics.state.rpm,
                        speed: physics.state.speed,
                        gear: physics.state.gear,
                        d: physics.state.distance
                    });
                }
                // Calculate Reaction Time
                const reactionTime = Math.max(0, physics.state.startTime - physics.state.raceStartTime);
                const stats = {
                    timeMs: telemetryRef.current.length > 0 ? telemetryRef.current[telemetryRef.current.length - 1].t : 0,
                    perfectShifts: physics.state.perfectShifts,
                    badShifts: physics.state.badShifts, // Added
                    maxSpeed: physics.state.speed,
                    grade: physics.state.blownEngine ? null : calculateGrade(telemetryRef.current.length > 0 ? telemetryRef.current[telemetryRef.current.length - 1].t : 0),
                    telemetry: telemetryRef.current,
                    blownEngine: physics.state.blownEngine,
                    reactionTime: reactionTime
                };
                if (physics.state.blownEngine) {
                    // Immediate stop for blown engine
                    audioManager.stopEngine();
                    audioManager.stopSkid();
                    finishRace(stats);
                    return; // Stop rendering immediately
                } else {
                    // Coasting sequence
                    audioManager.playSfx('finish');
                    // Delay transition to results
                    setTimeout(() => {
                        finishRace(stats);
                    }, 1500);
                }
            }
            if (physics.state.blownEngine) return; // Should have returned above, but safety check
            // Coasting Physics (Visual Only)
            // Simulate coasting by incrementing visual distance based on decayed speed
            const timeSinceFinish = (perfNow - finishingStateRef.current.finishTime) / 1000;
            const decay = Math.pow(0.95, timeSinceFinish); // Decaying speed factor
            const currentVisualSpeed = physics.state.speed * decay;
            finishingStateRef.current.visualDistance += currentVisualSpeed * dt;
        }
      }
      // Determine Render Distance
      // Use physics distance normally, but switch to visual distance during coasting
      const renderDistance = finishingStateRef.current.isFinishing
        ? finishingStateRef.current.visualDistance
        : physics.state.distance;
      // 5. Render - PURE 2D TOP-DOWN
      // Clear Screen
      ctx.fillStyle = '#111'; // Dark background
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const playerScreenY = canvas.height * 0.7; // Fixed player Y position
      // Calculate Scroll Offset (World Y)
      const scrollY = renderDistance * PIXELS_PER_METER;
      const trackSpeedPx = physics.state.speed * PIXELS_PER_METER;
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
          const screenY = playerScreenY + (renderDistance - distMeters) * PIXELS_PER_METER;
          if (screenY > -50 && screenY < canvas.height + 50) {
              ctx.fillStyle = color;
              ctx.fillRect(trackLeft, screenY - width/2, TRACK_WIDTH, width);
          }
      };
      // Draw Start Line
      drawHorizontalLine(0, '#fff', 10); // Start line at 0m
      // Draw Finish Line
      const finishDist = PHYSICS_CONSTANTS.TRACK_LENGTH;
      const finishScreenY = playerScreenY + (renderDistance - finishDist) * PIXELS_PER_METER;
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
              d: renderDistance,
              x: playerX - tireOffset,
              alpha: 1.0
          });
          skidMarksRef.current.push({
              d: renderDistance,
              x: playerX + tireOffset,
              alpha: 1.0
          });
      }
      // Draw Skid Marks
      ctx.save();
      ctx.fillStyle = '#111'; // Dark skid mark
      for (let i = 0; i < skidMarksRef.current.length; i++) {
          const mark = skidMarksRef.current[i];
          const screenY = playerScreenY + (renderDistance - mark.d) * PIXELS_PER_METER;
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
      if (ghostTelemetry && ghostTelemetry.length > 0) {
        // Calculate Ghost Time relative to Race Start (Green Light)
        // If in Replay, use replay time. If Racing, use time since Green Light.
        let ghostTime = 0;
        if (gameState === 'REPLAY') {
            ghostTime = perfNow - replayStartTimeRef.current;
        } else {
            // If race has started (green light), ghost moves.
            // Use the global raceStartTime set in the countdown logic
            // Apply Reaction Time Delay: Ghost waits at start line until reaction time passes
            const timeSinceGreen = physics.state.raceStartTime > 0 ? (perfNow - physics.state.raceStartTime) : 0;
            ghostTime = timeSinceGreen - (ghostReactionTime ?? 0);
        }
        const ghostAlpha = 0.6;
        let ghostDist = 0;
        let ghostGear = 0;
        // Calculate Ghost Distance & Gear
        if (ghostTime <= 0) {
            ghostDist = 0;
            ghostGear = 0;
        } else {
            const lastPt = ghostTelemetry[ghostTelemetry.length - 1];
            if (ghostTime >= lastPt.t) {
                ghostDist = lastPt.d;
                ghostGear = lastPt.gear;
            } else {
                // Robust segment search
                let found = false;
                for (let i = 0; i < ghostTelemetry.length - 1; i++) {
                    if (ghostTime >= ghostTelemetry[i].t && ghostTime < ghostTelemetry[i+1].t) {
                        const t0 = ghostTelemetry[i].t;
                        const t1 = ghostTelemetry[i+1].t;
                        const d0 = ghostTelemetry[i].d;
                        const d1 = ghostTelemetry[i+1].d;
                        const ratio = (ghostTime - t0) / (t1 - t0);
                        ghostDist = d0 + (d1 - d0) * ratio;
                        ghostGear = ghostTelemetry[i].gear;
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    // Fallback if time is within range but loop missed (shouldn't happen with sorted data)
                    // or if it's before the first point (handled by <= 0 check usually, but just in case)
                    ghostDist = ghostTelemetry[0].d;
                    ghostGear = ghostTelemetry[0].gear;
                }
            }
        }
        // Calculate Ghost Screen Position
        const ghostX = centerX + LANE_WIDTH / 2;
        const ghostScreenY = playerScreenY + (renderDistance - ghostDist) * PIXELS_PER_METER;
        // Only draw if on screen
        if (ghostScreenY > -CAR_HEIGHT - 300 && ghostScreenY < canvas.height + CAR_HEIGHT) {
            // Draw Headlights
            drawHeadlights(ctx, ghostX, ghostScreenY - CAR_HEIGHT/2 + 10);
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
                // Fallback
                ctx.fillStyle = '#fff';
                ctx.fillRect(ghostX - CAR_WIDTH/2, ghostScreenY - CAR_HEIGHT/2, CAR_WIDTH, CAR_HEIGHT);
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
            // Ghost Exhaust Flames
            if (ghostGear > lastGhostGearRef.current && ghostGear > 1) {
                spawnParticle(ghostX - 15, ghostScreenY + CAR_HEIGHT/2, 'FLAME', trackSpeedPx);
                spawnParticle(ghostX + 15, ghostScreenY + CAR_HEIGHT/2, 'FLAME', trackSpeedPx);
            }
            lastGhostGearRef.current = ghostGear;
        }
      }
      // --- PLAYER CAR RENDERING ---
      const playerX = centerX - LANE_WIDTH / 2;
      // Camera Shake (2D Translation)
      const shakeIntensity = (physics.state.speed / 50) + (physics.state.currentStreak * 1.0);
      const shakeX = (Math.random() - 0.5) * shakeIntensity;
      const shakeY = (Math.random() - 0.5) * shakeIntensity;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      // Draw Headlights
      drawHeadlights(ctx, playerX, playerScreenY - CAR_HEIGHT/2 + 10);
      // Player Exhaust Flames & Shift Logic
      if (physics.state.gear > lastGearRef.current && physics.state.gear > 1) {
          spawnParticle(playerX - 15, playerScreenY + CAR_HEIGHT/2, 'FLAME', trackSpeedPx);
          spawnParticle(playerX + 15, playerScreenY + CAR_HEIGHT/2, 'FLAME', trackSpeedPx);
      }
      lastGearRef.current = physics.state.gear;
      // Player Smoke (Skidding)
      if (physics.state.isSkidding) {
          // Spawn smoke at rear tires
          if (Math.random() > 0.5) spawnParticle(playerX - 20, playerScreenY + CAR_HEIGHT/2 - 10, 'SMOKE', trackSpeedPx);
          if (Math.random() > 0.5) spawnParticle(playerX + 20, playerScreenY + CAR_HEIGHT/2 - 10, 'SMOKE', trackSpeedPx);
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
          // Fallback
          ctx.fillStyle = playerCarStyle.color;
          ctx.fillRect(playerX - CAR_WIDTH/2, playerScreenY - CAR_HEIGHT/2, CAR_WIDTH, CAR_HEIGHT);
      }
      // Blown Engine Smoke
      if (physics.state.blownEngine) {
          if (Math.random() > 0.8) {
              spawnParticle(playerX + (Math.random() - 0.5) * 20, playerScreenY - 40, 'SMOKE', trackSpeedPx * 0.5);
          }
      }
      ctx.restore(); // End Camera Shake
      // --- PARTICLES RENDERING ---
      updateParticles(dt);
      drawParticles(ctx);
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
  }, [gameState, finishRace, ghostTelemetry, opponentName, launchEnabled, gameMode, weather, playerCarStyle, ghostCarStyle, lastRun, ghostReactionTime]);
  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <HUD physics={physicsRef} ghostTelemetry={ghostTelemetry} />
      {/* Only show input controller if NOT in replay */}
      {gameState !== 'REPLAY' && <InputController physics={physicsRef} />}
      {gameMode === 'TUTORIAL' && <TutorialOverlay physics={physicsRef} />}
      {/* Replay Overlay */}
      {gameState === 'REPLAY' && (
        <div className="absolute inset-0 z-50 pointer-events-none flex flex-col justify-between p-6">
            <div className="flex justify-center">
                <div className="bg-neon-blue/20 border border-neon-blue/50 px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-md">
                    <PlayCircle className="w-4 h-4 text-neon-blue animate-pulse" />
                    <span className="text-neon-blue font-bold tracking-widest text-xs">REPLAY MODE</span>
                </div>
            </div>
            <div className="flex justify-center pointer-events-auto">
                <Button
                    onClick={() => setGameState('FINISHED')}
                    className="bg-red-500/20 hover:bg-red-500/40 text-red-500 border border-red-500/50 backdrop-blur-md"
                >
                    <X className="w-4 h-4 mr-2" /> EXIT REPLAY
                </Button>
            </div>
        </div>
      )}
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
function calculateGrade(timeMs: number): 'S' | 'A' | 'B' | 'C' {
  const seconds = timeMs / 1000;
  if (seconds < 10.0) return 'S';
  if (seconds < 12.0) return 'A';
  if (seconds < 15.0) return 'B';
  return 'C';
}