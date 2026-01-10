import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PhysicsEngine, PHYSICS_CONSTANTS } from '@/game/Physics';
import { useGameStore } from '@/store/gameStore';
import { ArrowUp, ArrowDown } from 'lucide-react';
interface TutorialOverlayProps {
  physics: React.MutableRefObject<PhysicsEngine>;
}
export function TutorialOverlay({ physics }: TutorialOverlayProps) {
  const tutorialStep = useGameStore(s => s.tutorialStep);
  const setTutorialStep = useGameStore(s => s.setTutorialStep);
  const [message, setMessage] = useState('');
  const [subMessage, setSubMessage] = useState('');
  useEffect(() => {
    let rafId: number;
    const checkProgress = () => {
      const state = physics.current.state;
      // STEP 0: REV PRACTICE
      if (tutorialStep === 0) {
        setMessage("HOLD GAS TO REV");
        setSubMessage("Press and hold the button in the bottom right");
        if (state.rpm > 5000) {
          setTutorialStep(1);
        }
      }
      // STEP 1: RELEASE
      else if (tutorialStep === 1) {
        setMessage("GOOD! NOW RELEASE");
        setSubMessage("Let the engine idle");
        if (state.rpm < 2000) {
          setTutorialStep(2);
        }
      }
      // STEP 2: PREPARE TO LAUNCH
      else if (tutorialStep === 2) {
        setMessage("PREPARE TO LAUNCH");
        setSubMessage("Hold Gas when you see the countdown!");
        // Transition handled by RaceEngine when user holds gas
      }
      // STEP 3: LAUNCHING (Countdown active)
      else if (tutorialStep === 3) {
        setMessage("KEEP HOLDING GAS!");
        setSubMessage("Build RPM for a perfect launch");
        if (state.gear > 0) {
           setTutorialStep(4);
        }
      }
      // STEP 4: SHIFTING
      else if (tutorialStep === 4) {
        setMessage("WATCH THE RPM BAR");
        setSubMessage("Wait for the GREEN zone...");
        if (state.rpm > PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN - 500) {
             setMessage("TAP LEFT TO SHIFT!");
             setSubMessage("Tap anywhere on the left side NOW!");
        }
        if (state.gear > 1) {
            setTutorialStep(5);
        }
      }
      // STEP 5: FREE DRIVE
      else if (tutorialStep === 5) {
        setMessage("KEEP GOING!");
        setSubMessage("Shift at the green line");
      }
      rafId = requestAnimationFrame(checkProgress);
    };
    rafId = requestAnimationFrame(checkProgress);
    return () => cancelAnimationFrame(rafId);
  }, [tutorialStep, setTutorialStep, physics]);
  return (
    <div className="absolute inset-0 pointer-events-none z-40 flex flex-col items-center justify-center pb-32">
      <AnimatePresence mode="wait">
        <motion.div
          key={tutorialStep}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-black/80 backdrop-blur-md border border-neon-blue/30 px-8 py-6 rounded-xl text-center max-w-xs mx-4 shadow-[0_0_30px_rgba(0,240,255,0.2)]"
        >
          <h3 className="text-2xl font-display font-bold italic text-white mb-2">{message}</h3>
          <p className="text-sm font-mono text-neon-blue">{subMessage}</p>
        </motion.div>
      </AnimatePresence>
      {/* Visual Pointers */}
      {tutorialStep === 0 && (
        <motion.div 
            animate={{ y: [0, 10, 0] }} 
            transition={{ repeat: Infinity, duration: 1 }}
            className="absolute bottom-10 right-16 text-neon-pink"
        >
            <ArrowDown className="w-12 h-12" />
        </motion.div>
      )}
      {tutorialStep === 4 && (
        <motion.div 
            animate={{ scale: [1, 1.2, 1] }} 
            transition={{ repeat: Infinity, duration: 0.5 }}
            className="absolute top-1/3 left-1/4 text-neon-blue"
        >
            <div className="w-24 h-24 rounded-full border-4 border-neon-blue opacity-50 flex items-center justify-center">
                <span className="font-bold">TAP</span>
            </div>
        </motion.div>
      )}
    </div>
  );
}