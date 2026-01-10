import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Trophy, User, Calendar, Home, Lock, CloudRain, Sun, Check, Ghost, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { audioManager } from '@/game/AudioManager';
import { toast } from 'sonner';
import { CAR_STYLES } from '@/game/assets';
import { api } from '@/lib/api-client';
import type { LeaderboardEntry, GhostData } from '@shared/types';
import { SettingsDialog } from './SettingsDialog';
export function GarageView() {
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const setGameMode = useGameStore(s => s.setGameMode);
  const setupGhostRace = useGameStore(s => s.setupGhostRace);
  const clearGhost = useGameStore(s => s.clearGhost);
  const user = useUserStore(s => s.user);
  const isLoading = useUserStore(s => s.isLoading);
  const dailyConfig = useUserStore(s => s.dailyConfig);
  const fetchDailyConfig = useUserStore(s => s.fetchDailyConfig);
  const equipCar = useUserStore(s => s.equipCar);
  const [selectedCarId, setSelectedCarId] = useState<string>('default');
  const [loadingGhost, setLoadingGhost] = useState(false);
  const [startingRace, setStartingRace] = useState(false);
  useEffect(() => {
    fetchDailyConfig();
  }, [fetchDailyConfig]);
  useEffect(() => {
    if (user?.equippedCarId) {
      setSelectedCarId(user.equippedCarId);
    }
  }, [user?.equippedCarId]);
  const handleStart = async () => {
    setStartingRace(true);
    setGameMode('QUICK');
    await audioManager.resumeContext();
    // Attempt to load Personal Best Ghost
    if (user?.bestGhostId) {
        try {
            const ghost = await api<GhostData>(`/api/ghost/${user.bestGhostId}`);
            if (ghost && ghost.telemetry) {
                setupGhostRace(ghost.telemetry, "PERSONAL BEST");
            } else {
                clearGhost();
            }
        } catch (e) {
            console.error("Failed to load PB ghost", e);
            clearGhost();
        }
    } else {
        clearGhost();
    }
    setStartingRace(false);
    startCountdown();
  };
  const handleDaily = async () => {
    if (!user?.tutorialCompleted) {
      toast.error("Complete the Tutorial first!");
      return;
    }
    setGameMode('DAILY');
    clearGhost(); // No ghost in daily for now, or could fetch daily top ghost later
    await audioManager.resumeContext();
    startCountdown();
  };
  const handleChallengeTopGhost = async () => {
    if (!user?.tutorialCompleted) {
      toast.error("Complete the Tutorial first!");
      return;
    }
    setLoadingGhost(true);
    try {
        // Fetch top leaderboard entry
        const lb = await api<LeaderboardEntry[]>('/api/leaderboard/global-alltime');
        if (lb && lb.length > 0 && lb[0].ghostId) {
            const ghost = await api<GhostData>(`/api/ghost/${lb[0].ghostId}`);
            if (ghost && ghost.telemetry) {
                setupGhostRace(ghost.telemetry, lb[0].username);
                setGameMode('QUICK');
                await audioManager.resumeContext();
                startCountdown();
            } else {
                toast.error("Ghost data unavailable");
            }
        } else {
            toast.error("No ghosts available yet");
        }
    } catch (e) {
        console.error(e);
        toast.error("Failed to load ghost");
    } finally {
        setLoadingGhost(false);
    }
  };
  const handleEquip = async (carId: string) => {
    // Safe check for unlocked cars
    const unlocked = user?.unlockedCars || ['default'];
    if (!unlocked.includes(carId)) return;
    await equipCar(carId);
  };
  const isTutorialComplete = user?.tutorialCompleted ?? false;
  const currentStyle = CAR_STYLES[selectedCarId] || CAR_STYLES['default'];
  // Safe check for unlocked status
  const isUnlocked = user?.unlockedCars?.includes(selectedCarId) ?? false;
  const isEquipped = user?.equippedCarId === selectedCarId;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-background">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,_var(--tw-gradient-stops))] from-neon-blue/10 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="flex justify-between items-center p-4 z-10 pt-safe">
        <div className="flex flex-col cursor-pointer" onClick={() => setGameState('PROFILE')}>
          <h1 className="text-xl font-display font-bold italic text-white">GARAGE</h1>
          <div className="flex items-center gap-2 text-[10px] text-neon-blue font-mono hover:text-white transition-colors">
            {isLoading ? (
              <span className="animate-pulse">LOADING...</span>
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
          <SettingsDialog />
          <Button variant="ghost" size="icon" onClick={() => setGameState('HOUSE')} className="text-muted-foreground hover:text-white h-8 w-8">
            <Home className="w-4 h-4" />
          </Button>
        </div>
      </header>
      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-4 gap-4 overflow-y-auto">
        {/* Car Visual */}
        <motion.div
          key={selectedCarId}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="relative w-full max-w-[300px] aspect-square flex items-center justify-center shrink-0"
        >
          <div
            className="absolute inset-0 rounded-full blur-3xl animate-pulse opacity-20"
            style={{ backgroundColor: currentStyle.accent }}
          />
          <div
            className="relative z-10 w-56 h-56 rounded-full flex items-center justify-center shadow-2xl backdrop-blur-sm border border-white/10"
            style={{
                backgroundColor: 'rgba(0,0,0,0.4)',
                boxShadow: `0 0 30px ${currentStyle.accent}40`
            }}
          >
             <span className="text-6xl filter drop-shadow-lg">🏎️</span>
             {/* Dynamic Car Body Color Overlay (Simulated) */}
             <div
                className="absolute inset-0 rounded-full opacity-10 mix-blend-overlay"
                style={{ backgroundColor: currentStyle.color }}
             />
             <div className="absolute bottom-6 text-center w-full px-4">
                <div className="text-lg font-display font-bold italic text-white truncate">{currentStyle.name}</div>
                <div className="text-[10px] font-mono text-muted-foreground truncate">{isUnlocked ? currentStyle.description : 'LOCKED'}</div>
             </div>
          </div>
        </motion.div>
        {/* Car Selector */}
        <div className="w-full max-w-md shrink-0">
            <ScrollArea className="w-full whitespace-nowrap rounded-md border border-white/10 bg-black/20 p-3">
                <div className="flex w-max space-x-3">
                    {Object.entries(CAR_STYLES).map(([id, style]) => {
                        // Safe check for unlocked status inside map
                        const unlocked = user?.unlockedCars?.includes(id) ?? false;
                        const equipped = user?.equippedCarId === id;
                        return (
                            <button
                                key={id}
                                onClick={() => setSelectedCarId(id)}
                                className={`
                                    relative flex flex-col items-center justify-center w-20 h-20 rounded-lg border-2 transition-all
                                    ${selectedCarId === id ? 'border-neon-blue bg-white/10' : 'border-transparent bg-white/5 hover:bg-white/10'}
                                    ${!unlocked ? 'opacity-50' : ''}
                                `}
                            >
                                <div
                                    className="w-10 h-10 rounded-full mb-1 border border-white/20"
                                    style={{ backgroundColor: style.color }}
                                >
                                    <div className="w-full h-full rounded-full opacity-50" style={{ backgroundColor: style.accent }} />
                                </div>
                                {equipped && (
                                    <div className="absolute top-1 right-1 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
                                        <Check className="w-2 h-2 text-black" />
                                    </div>
                                )}
                                {!unlocked && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-lg">
                                        <Lock className="w-5 h-5 text-white" />
                                    </div>
                                )}
                                <span className="text-[9px] font-bold text-white uppercase truncate w-full text-center px-1">
                                    {style.name}
                                </span>
                            </button>
                        );
                    })}
                </div>
                <ScrollBar orientation="horizontal" />
            </ScrollArea>
            {/* Equip Action */}
            <div className="mt-3 flex justify-center h-10">
                {isUnlocked ? (
                    isEquipped ? (
                        <div className="flex items-center gap-2 text-green-500 font-bold font-mono text-sm">
                            <Check className="w-4 h-4" /> EQUIPPED
                        </div>
                    ) : (
                        <Button
                            onClick={() => handleEquip(selectedCarId)}
                            size="sm"
                            className="w-full bg-white text-black hover:bg-gray-200 font-bold uppercase"
                        >
                            EQUIP CAR
                        </Button>
                    )
                ) : (
                    <div className="flex items-center gap-2 text-muted-foreground font-mono text-xs">
                        <Lock className="w-3 h-3" />
                        {selectedCarId === 'neon_runner' ? 'COMPLETE 5 RACES' : 'COMPLETE 10 RACES'}
                    </div>
                )}
            </div>
        </div>
      </main>
      {/* Footer Actions */}
      <footer className="p-4 pb-safe z-10 space-y-3 max-w-md mx-auto w-full">
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            onClick={handleStart}
            disabled={startingRace}
            className="w-full h-14 text-lg font-display italic uppercase tracking-wider btn-neon group relative overflow-hidden"
          >
            {startingRace ? (
                <span className="animate-pulse">LOADING...</span>
            ) : (
                <>
                    <Play className="mr-2 w-5 h-5 fill-current group-hover:scale-110 transition-transform" />
                    Quick Race
                    {user?.bestGhostId && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-black/40 px-2 py-1 rounded text-[9px] text-neon-blue border border-neon-blue/30">
                            <Zap className="w-3 h-3" /> VS PB
                        </div>
                    )}
                </>
            )}
          </Button>
        </motion.div>
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-2 gap-2"
        >
          <Button
            onClick={() => setGameState('LEADERBOARD')}
            variant="outline"
            className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-muted-foreground text-xs"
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
                <span className="text-[10px] font-bold">DAILY RUN</span>
                {dailyConfig && (
                  <span className="text-[9px] opacity-70 flex items-center gap-1 mt-0.5">
                    {dailyConfig.weather === 'RAIN' ? <CloudRain className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                    {dailyConfig.gearWindowMod < 1.0 ? 'HARD' : 'NORMAL'}
                  </span>
                )}
              </div>
            </div>
          </Button>
        </motion.div>
        {/* Challenge Top Ghost Button */}
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
        >
             <Button
                onClick={handleChallengeTopGhost}
                variant="ghost"
                disabled={loadingGhost || !isTutorialComplete}
                className="w-full h-8 text-xs text-neon-blue hover:text-white hover:bg-neon-blue/10"
            >
                {loadingGhost ? (
                    <span className="animate-pulse">FETCHING GHOST...</span>
                ) : (
                    <>
                        <Ghost className="w-3 h-3 mr-2" />
                        CHALLENGE #1 GHOST
                    </>
                )}
            </Button>
        </motion.div>
      </footer>
    </div>
  );
}