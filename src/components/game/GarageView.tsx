import React from 'react';
import { motion } from 'framer-motion';
import { Play, Trophy, Settings, Lock, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useGameStore } from '@/store/gameStore';
import { audioManager } from '@/game/AudioManager';
export function GarageView() {
  const startCountdown = useGameStore(s => s.startCountdown);
  const isAudioEnabled = useGameStore(s => s.isAudioEnabled);
  const toggleAudio = useGameStore(s => s.toggleAudio);
  const handleStart = async () => {
    await audioManager.resumeContext();
    startCountdown();
  };
  const handleToggleAudio = () => {
    toggleAudio();
    audioManager.toggleMute();
  };
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,_var(--tw-gradient-stops))] from-neon-blue/10 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="flex justify-between items-center p-6 z-10">
        <div className="flex flex-col">
          <h1 className="text-2xl font-display font-bold italic text-white">GARAGE</h1>
          <span className="text-xs text-neon-blue font-mono">LEVEL 1 • ROOKIE</span>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={handleToggleAudio} className="text-muted-foreground hover:text-white">
            {isAudioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-white">
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </header>
      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-4">
        {/* Car Visual */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative w-full max-w-md aspect-square flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-neon-blue/5 rounded-full blur-3xl animate-pulse" />
          <div className="relative z-10 w-64 h-64 md:w-80 md:h-80 bg-black/40 border border-white/10 rounded-full flex items-center justify-center shadow-2xl shadow-neon-blue/20 backdrop-blur-sm">
             <span className="text-6xl md:text-8xl filter drop-shadow-[0_0_15px_rgba(0,240,255,0.5)]">🏎️</span>
             <div className="absolute bottom-8 text-xs font-mono text-muted-foreground">STREET CLASS D</div>
          </div>
        </motion.div>
        {/* Stats */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="w-full max-w-sm space-y-4 mt-8"
        >
          <div className="space-y-1">
            <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground">
              <span>Top Speed</span>
              <span className="text-white">180 KM/H</span>
            </div>
            <Progress value={45} className="h-1.5 bg-secondary/20" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground">
              <span>Acceleration</span>
              <span className="text-white">4.2s</span>
            </div>
            <Progress value={60} className="h-1.5 bg-secondary/20" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground">
              <span>Shift Window</span>
              <span className="text-white">Normal</span>
            </div>
            <Progress value={70} className="h-1.5 bg-secondary/20" />
          </div>
        </motion.div>
      </main>
      {/* Footer Actions */}
      <footer className="p-6 pb-8 z-10 space-y-3 max-w-md mx-auto w-full">
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Button 
            onClick={handleStart}
            className="w-full h-14 text-lg font-display italic uppercase tracking-wider btn-neon group"
          >
            <Play className="mr-2 w-5 h-5 fill-current group-hover:scale-110 transition-transform" />
            Quick Race
          </Button>
        </motion.div>
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-2 gap-3"
        >
          <Button variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-muted-foreground">
            <Trophy className="mr-2 w-4 h-4" />
            Leaderboard
          </Button>
          <Button variant="outline" disabled className="h-12 border-white/10 bg-white/5 text-muted-foreground opacity-50">
            <Lock className="mr-2 w-4 h-4" />
            Daily Event
          </Button>
        </motion.div>
      </footer>
    </div>
  );
}