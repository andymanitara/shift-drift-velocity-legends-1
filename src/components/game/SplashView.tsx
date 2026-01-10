import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUserStore } from '@/store/userStore';
import { useGameStore } from '@/store/gameStore';
import { audioManager } from '@/game/AudioManager';
export function SplashView() {
  const [isEntering, setIsEntering] = useState(false);
  const initAuth = useUserStore(s => s.initAuth);
  const user = useUserStore(s => s.user);
  const setGameState = useGameStore(s => s.setGameState);
  const setGameMode = useGameStore(s => s.setGameMode);
  const handleEnter = async () => {
    setIsEntering(true);
    // Initialize Audio Context (must be done on user interaction)
    await audioManager.resumeContext();
    audioManager.playSfx('start');
    // Initialize Auth (Guest)
    await initAuth();
    // We need to check the user state AFTER initAuth resolves
    // Since we can't easily access the updated store state immediately in the same closure 
    // without a ref or subscription, we'll rely on the fact that initAuth sets the user in the store.
    // However, for safety, we can check the localStorage or just wait a tick.
    // Better: useUserStore.getState().user
    const currentUser = useUserStore.getState().user;
    setTimeout(() => {
      if (currentUser && currentUser.totalRaces === 0) {
        // New User -> Tutorial
        setGameMode('TUTORIAL');
        setGameState('RACING'); // Tutorial starts directly in engine
      } else {
        // Returning User -> Garage
        setGameState('MENU');
      }
    }, 1500); // Fake loading for dramatic effect
  };
  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center overflow-hidden z-50">
      {/* Background Video/Effect Placeholder */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neon-blue/20 via-black to-black opacity-60" />
      {/* Grid Floor Effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#111_1px,transparent_1px),linear-gradient(to_bottom,#111_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1 }}
        className="relative z-10 flex flex-col items-center space-y-12"
      >
        {/* Logo / Title */}
        <div className="text-center space-y-2">
          <motion.h1 
            className="text-6xl md:text-8xl font-display font-bold italic text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-white drop-shadow-[0_0_25px_rgba(0,240,255,0.5)]"
            animate={{ textShadow: ["0 0 20px #00F0FF", "0 0 40px #00F0FF", "0 0 20px #00F0FF"] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            VELOCITY
          </motion.h1>
          <motion.h2 
            className="text-4xl md:text-6xl font-display font-bold italic text-neon-pink drop-shadow-[0_0_15px_rgba(255,0,60,0.5)]"
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            LEGENDS
          </motion.h2>
        </div>
        {/* CTA */}
        <div className="h-20 flex items-center justify-center">
          {isEntering ? (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-2 text-neon-blue"
            >
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="font-mono text-sm tracking-widest animate-pulse">IGNITING ENGINE...</span>
            </motion.div>
          ) : (
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button 
                onClick={handleEnter}
                className="h-16 px-12 text-xl font-display italic uppercase tracking-widest btn-neon bg-black/50 backdrop-blur-md border-neon-blue/50 hover:bg-neon-blue/20"
              >
                <Play className="mr-2 w-6 h-6 fill-current" />
                Tap to Start
              </Button>
            </motion.div>
          )}
        </div>
      </motion.div>
      {/* Footer */}
      <div className="absolute bottom-8 text-xs text-muted-foreground font-mono">
        v0.2.0 • AURELIA ENGINE
      </div>
    </div>
  );
}