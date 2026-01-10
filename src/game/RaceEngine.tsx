import React, { useEffect, useRef } from 'react';
import { PhysicsEngine, PHYSICS_CONSTANTS } from './Physics';
import { InputController } from './InputController';
import { HUD } from '@/components/ui/HUD';
import { useGameStore } from '@/store/gameStore';
import { ASSETS } from './assets';
export function RaceEngine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(new PhysicsEngine());
  const finishRace = useGameStore(s => s.finishRace);
  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId: number;
    let lastTime = performance.now();
    const physics = physicsRef.current;
    // Reset physics on mount
    physics.reset();
    const render = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // 1. Update Physics
      physics.update(dt);
      // 2. Check End Condition
      if (physics.state.finished) {
        finishRace({
            timeMs: physics.state.finishTime,
            perfectShifts: physics.state.perfectShifts,
            maxSpeed: physics.state.speed,
            grade: 'A' // Placeholder logic
        });
        return; // Stop loop
      }
      // 3. Render
      // Clear
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Draw Track (Scrolling Lines)
      // Perspective effect: Lines converge to center top
      const centerX = canvas.width / 2;
      const horizonY = canvas.height * 0.2;
      // Scrolling floor texture
      const scrollOffset = (physics.state.distance * 100) % 200;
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
      ctx.beginPath();
      ctx.moveTo(centerX - 20, horizonY);
      ctx.lineTo(0, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(centerX + 20, horizonY);
      ctx.lineTo(canvas.width, canvas.height);
      ctx.stroke();
      // Draw Car (Player)
      // Simple SVG or Rect for now
      const carY = canvas.height - 150;
      const carW = 80;
      const carH = 120;
      // Car Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(centerX, carY + carH - 10, carW/1.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Car Body (Placeholder Rect)
      ctx.fillStyle = '#111';
      ctx.strokeStyle = '#FF003C'; // Neon Pink
      ctx.lineWidth = 3;
      ctx.fillRect(centerX - carW/2, carY, carW, carH);
      ctx.strokeRect(centerX - carW/2, carY, carW, carH);
      // Engine Shake Effect
      const shake = (physics.state.rpm / PHYSICS_CONSTANTS.MAX_RPM) * 2;
      const shakeX = (Math.random() - 0.5) * shake;
      // Exhaust Flames
      if (physics.state.throttle) {
          ctx.fillStyle = '#FFA500';
          ctx.beginPath();
          ctx.arc(centerX - 20 + shakeX, carY + carH, 5 + Math.random() * 5, 0, Math.PI * 2);
          ctx.arc(centerX + 20 + shakeX, carY + carH, 5 + Math.random() * 5, 0, Math.PI * 2);
          ctx.fill();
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
  }, [finishRace]);
  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <HUD physics={physicsRef} />
      <InputController physics={physicsRef} />
    </div>
  );
}