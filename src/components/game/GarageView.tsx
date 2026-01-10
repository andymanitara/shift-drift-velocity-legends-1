import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, Trophy, Settings, Volume2, VolumeX, User, Calendar, Home, Lock, CloudRain, Sun, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { audioManager } from '@/game/AudioManager';
import { toast } from 'sonner';
export function GarageView() {
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const setGameMode = useGameStore(s => s.setGameMode);
  const isAudioEnabled = useGameStore(s => s.isAudioEnabled);
  const toggleAudio = useGameStore(s => s.toggleAudio);
  const user = useUserStore(s => s.user);
  const isLoading = useUserStore(s => s.isLoading);
  const dailyConfig = useUserStore(s => s.dailyConfig);
  const fetchDailyConfig = useUserStore(s => s.fetchDailyConfig);
  useEffect(() => {
    fetchDailyConfig();
  }, [fetchDailyConfig]);
  const handleStart = async () => {
    setGameMode('QUICK');
    await audioManager.resumeContext();
    startCountdown();
  };
  const handleDaily = async () => {
    if (!user?.tutorialCompleted) {
      toast.error("Complete the Tutorial first!");
      return;
    }
    setGameMode('DAILY');
    await audioManager.resumeContext();
    startCountdown();
  };
  const handleToggleAudio = () => {
    toggleAudio();
    audioManager.toggleMute();
  };
  const isTutorialComplete = user?.tutorialCompleted ?? false;
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,_var(--tw-gradient-stops))] from-neon-blue/10 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="flex justify-between items-center p-6 z-10">
        <div className="flex flex-col cursor-pointer" onClick={() => setGameState('PROFILE')}>
          <h1 className="text-2xl font-display font-bold italic text-white">GARAGE</h1>
          <div className="flex items-center gap-2 text-xs text-neon-blue font-mono hover:text-white transition-colors">
            {isLoading ? (
              <span className="animate-pulse">LOADING PROFILE...</span>
            ) : (
              <>
                <User className="w-3 h-3" />
                <span>{user?.name || 'GUEST'}</span>
                <span className="text-muted-foreground">•</span>
                <span>{user?.currency || 0} CR</span>
              </>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={handleToggleAudio} className="text-muted-foreground hover:text-white">
            {isAudioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setGameState('HOUSE')} className="text-muted-foreground hover:text-white">
            <Home className="w-5 h-5" />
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
              <span>Best Time</span>
              <span className="text-white font-mono">
                {user?.bestTime && user.bestTime !== Infinity
                  ? `${(user.bestTime / 1000).toFixed(3)}s`
                  : '--'}
              </span>
            </div>
            <Progress value={user?.bestTime && user.bestTime < 15000 ? 80 : 40} className="h-1.5 bg-secondary/20" />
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
          <Button
            onClick={() => setGameState('LEADERBOARD')}
            variant="outline"
            className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-muted-foreground"
          >
            <Trophy className="mr-2 w-4 h-4" />
            Rankings
          </Button>
          <Button
            onClick={handleDaily}
            variant="outline"
            className={`h-12 border-neon-pink/20 bg-neon-pink/5 hover:bg-neon-pink/10 text-neon-pink relative overflow-hidden ${!isTutorialComplete ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {!isTutorialComplete && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
                <Lock className="w-4 h-4 text-white" />
              </div>
            )}
            <div className="flex items-center">
              <Calendar className="mr-2 w-4 h-4" />
              <div className="flex flex-col items-start leading-none">
                <span className="text-xs font-bold">DAILY RUN</span>
                {dailyConfig && (
                  <span className="text-[10px] opacity-70 flex items-center gap-1 mt-0.5">
                    {dailyConfig.weather === 'RAIN' ? <CloudRain className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                    {dailyConfig.gearWindowMod < 1.0 ? 'HARD' : 'NORMAL'}
                  </span>
                )}
              </div>
            </div>
          </Button>
        </motion.div>
      </footer>
    </div>
  );
}