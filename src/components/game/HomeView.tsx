import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Trophy, User, Calendar, Home as HomeIcon, CloudRain, Sun, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { audioManager } from '@/game/AudioManager';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import type { LeaderboardEntry, GhostData, UserProfile } from '@shared/types';
import { SettingsDialog } from './SettingsDialog';
import { useSearchParams } from 'react-router-dom';
export function HomeView() {
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const setGameMode = useGameStore(s => s.setGameMode);
  const setupGhostRace = useGameStore(s => s.setupGhostRace);
  const clearGhost = useGameStore(s => s.clearGhost);
  const user = useUserStore(s => s.user);
  const isLoading = useUserStore(s => s.isLoading);
  const dailyConfig = useUserStore(s => s.dailyConfig);
  const fetchDailyConfig = useUserStore(s => s.fetchDailyConfig);
  const clearViewedProfile = useUserStore(s => s.clearViewedProfile);
  const [startingRace, setStartingRace] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    fetchDailyConfig();
    clearViewedProfile(); // Ensure we are not viewing someone else when on home
  }, [fetchDailyConfig, clearViewedProfile]);
  // Handle Challenge Link
  useEffect(() => {
    const challengeId = searchParams.get('challenge');
    if (challengeId) {
        const loadChallenge = async () => {
            try {
                // We don't auto-start audio here as it requires interaction
                const ghost = await api<GhostData>(`/api/ghost/${challengeId}`);
                if (ghost && ghost.telemetry) {
                    let challengerName = "Challenger";
                    try {
                        const profile = await api<UserProfile>(`/api/users/${ghost.userId}`);
                        challengerName = profile.name;
                    } catch (e) {
                        // ignore
                    }
                    setupGhostRace(ghost.telemetry, ghost.vehicleId || 'default', `Challenger: ${challengerName}`, ghost.reactionTime);
                    setGameMode('QUICK');
                    toast.success(`Challenge Accepted: Racing vs ${challengerName}`);
                    // Clear param
                    setSearchParams(params => {
                        params.delete('challenge');
                        return params;
                    });
                }
            } catch (e) {
                console.error("Failed to load challenge", e);
                toast.error("Invalid or expired challenge link");
            }
        };
        loadChallenge();
    }
  }, [searchParams, setSearchParams, setupGhostRace, setGameMode]);
  const handleStart = async () => {
    setStartingRace(true);
    setGameMode('QUICK');
    await audioManager.resumeContext();
    try {
      // If we already have a ghost setup (e.g. from challenge link), use it
      // Otherwise check for PB
      const currentGhost = useGameStore.getState().ghostTelemetry;
      if (!currentGhost) {
          if (user?.bestGhostId) {
            try {
              const ghost = await api<GhostData>(`/api/ghost/${user.bestGhostId}`);
              if (ghost && ghost.telemetry) {
                setupGhostRace(ghost.telemetry, ghost.vehicleId || 'default', "Personal Best", ghost.reactionTime);
                toast.info("Racing against your Personal Best!");
              } else {
                clearGhost();
              }
            } catch (e) {
              console.warn("Failed to load PB ghost", e);
              clearGhost();
            }
          } else {
            clearGhost();
          }
      }
    } catch (e) {
      console.error("Error starting race", e);
      clearGhost();
    } finally {
      setStartingRace(false);
      startCountdown();
    }
  };
  const handleDaily = async () => {
    if (!user?.tutorialCompleted) {
      toast.error("Complete the Tutorial first!");
      return;
    }
    setStartingRace(true);
    setGameMode('DAILY');
    await audioManager.resumeContext();
    try {
        const dateStr = new Date().toISOString().split('T')[0];
        const lb = await api<LeaderboardEntry[]>(`/api/leaderboard/daily-${dateStr}`);
        if (lb && lb.length > 0 && lb[0].ghostId) {
            const ghost = await api<GhostData>(`/api/ghost/${lb[0].ghostId}`);
            if (ghost && ghost.telemetry) {
                setupGhostRace(ghost.telemetry, ghost.vehicleId || 'default', `Daily Leader: ${lb[0].username}`, ghost.reactionTime);
            } else {
                clearGhost();
            }
        } else {
            clearGhost();
            toast.info("You're the first to run today!");
        }
    } catch (e) {
        console.error("Failed to load daily ghost", e);
        clearGhost();
    } finally {
        setStartingRace(false);
        startCountdown();
    }
  };
  const isTutorialComplete = user?.tutorialCompleted ?? false;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-background">
      {/* Realistic Background */}
      <div className="absolute inset-0 bg-asphalt-texture opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/80" />
      {/* Header */}
      <header className="flex justify-between items-center p-4 z-20 pt-safe">
        <div className="flex flex-col cursor-pointer" onClick={() => setGameState('PROFILE')}>
          <h1 className="text-2xl font-display font-bold italic text-white tracking-wider">
            VELOCITY
          </h1>
          <div className="flex items-center gap-2 text-[10px] text-gray-400 font-mono hover:text-white transition-colors">
            {isLoading ? (
              <span className="animate-pulse">LOADING...</span>
            ) : (
              <>
                <User className="w-3 h-3" />
                <span>{user?.name || 'GUEST'}</span>
                <span className="text-gray-600">•</span>
                <span>{user?.currency || 0} CR</span>
              </>
            )}
          </div>
        </div>
        <SettingsDialog />
      </header>
      {/* Main Content - CTAs */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-20 px-6 gap-6 w-full max-w-md mx-auto">
        {/* Quick Race - Primary CTA */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full"
        >
          <Button
            onClick={handleStart}
            disabled={startingRace}
            className="w-full h-24 text-2xl font-display italic uppercase tracking-widest btn-primary shadow-glow"
          >
            {startingRace ? (
                <span className="animate-pulse">PREPARING...</span>
            ) : (
                <div className="flex flex-col items-center">
                    <span className="flex items-center gap-2"><Play className="w-6 h-6 fill-current" /> QUICK RACE</span>
                    <span className="text-[10px] font-mono opacity-70 tracking-normal mt-1 text-gray-600">
                        {useGameStore.getState().ghostTelemetry ? "VS CHALLENGER" : "VS PERSONAL BEST"}
                    </span>
                </div>
            )}
          </Button>
        </motion.div>
        {/* Secondary Actions Grid */}
        <div className="grid grid-cols-2 gap-4 w-full">
            {/* Daily Challenge */}
            <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
            >
                <Button
                    onClick={handleDaily}
                    disabled={startingRace || !isTutorialComplete}
                    variant="outline"
                    className={`w-full h-20 border-gray-600 bg-gray-800 hover:bg-gray-700 text-white relative overflow-hidden flex flex-col items-center justify-center gap-1 ${!isTutorialComplete ? 'opacity-50' : ''}`}
                >
                    {!isTutorialComplete && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
                            <Lock className="w-5 h-5 text-white" />
                        </div>
                    )}
                    <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
                        <Calendar className="w-4 h-4" /> DAILY
                    </div>
                    {dailyConfig && (
                        <span className="text-[9px] opacity-80 flex items-center gap-1 font-mono text-gray-400">
                            {dailyConfig.weather === 'RAIN' ? <CloudRain className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                            {dailyConfig.gearWindowMod < 1.0 ? 'HARD' : 'NORMAL'}
                        </span>
                    )}
                </Button>
            </motion.div>
            {/* Rankings */}
            <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
            >
                <Button
                    onClick={() => setGameState('LEADERBOARD')}
                    variant="outline"
                    className="w-full h-20 border-gray-600 bg-gray-800 hover:bg-gray-700 text-white flex flex-col items-center justify-center gap-1"
                >
                    <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
                        <Trophy className="w-4 h-4 text-yellow-500" /> RANKINGS
                    </div>
                    <span className="text-[9px] text-gray-400 font-mono">GLOBAL ELITE</span>
                </Button>
            </motion.div>
        </div>
        {/* House Entry - Large Footer Button */}
        <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-full mt-4"
        >
            <Button
                onClick={() => setGameState('HOUSE')}
                className="w-full h-16 bg-gradient-to-r from-gray-800 to-gray-900 border border-gray-600 hover:border-gray-400 text-white font-display italic uppercase tracking-widest text-lg shadow-lg"
            >
                <HomeIcon className="mr-2 w-5 h-5" /> ENTER HOUSE
            </Button>
        </motion.div>
      </main>
      {/* Footer */}
      <footer className="p-4 pb-safe text-center z-20">
        <p className="text-[10px] text-gray-600 font-mono">
            Built with ❤��� by Aurelia | Your AI Co-founder
        </p>
      </footer>
    </div>
  );
}