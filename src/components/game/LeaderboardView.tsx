import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, User, PlayCircle, Loader2, Ghost } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { api } from '@/lib/api-client';
import type { GhostData } from '@shared/types';
import { toast } from 'sonner';
import { audioManager } from '@/game/AudioManager';
export function LeaderboardView() {
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const setupGhostRace = useGameStore(s => s.setupGhostRace);
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const setGameMode = useGameStore(s => s.setGameMode);
  const leaderboard = useUserStore(s => s.leaderboard);
  const fetchLeaderboard = useUserStore(s => s.fetchLeaderboard);
  const fetchUserProfile = useUserStore(s => s.fetchUserProfile);
  const isLoading = useUserStore(s => s.isLoading);
  const currentUser = useUserStore(s => s.user);
  const [loadingGhostId, setLoadingGhostId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('daily');
  useEffect(() => {
    let id = 'global-alltime';
    if (activeTab === 'daily') {
      const dateStr = new Date().toISOString().split('T')[0];
      id = `daily-${dateStr}`;
    } else if (activeTab === 'weekly') {
      id = 'global-weekly'; // Backend resolves this to current week
    }
    fetchLeaderboard(id);
  }, [fetchLeaderboard, activeTab]);
  const handleRaceGhost = async (ghostId: string, username: string) => {
    if (!ghostId) return;
    setLoadingGhostId(ghostId);
    try {
      await audioManager.resumeContext();
      const ghostData = await api<GhostData>(`/api/ghost/${ghostId}`);
      if (ghostData && ghostData.telemetry) {
        setupGhostRace(ghostData.telemetry, ghostData.vehicleId || 'default', username, ghostData.reactionTime);
        setGameMode('QUICK'); // Ghost races are technically quick races with an opponent
        startCountdown();
      } else {
        toast.error("Ghost data corrupted or missing");
      }
    } catch (err) {
      console.error("Failed to load ghost", err);
      toast.error("Failed to load ghost replay");
    } finally {
      setLoadingGhostId(null);
    }
  };
  const handleViewProfile = async (userId: string) => {
    await fetchUserProfile(userId);
    setGameState('PROFILE');
  };
  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neon-blue/5 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="p-4 z-10 flex flex-col gap-4 border-b border-white/5 bg-black/40 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={resetToMenu} className="text-muted-foreground hover:text-white">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold italic text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-neon-blue" />
              LEADERBOARDS
            </h1>
          </div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-3 bg-white/5">
            <TabsTrigger value="daily" className="text-xs">Daily</TabsTrigger>
            <TabsTrigger value="weekly" className="text-xs">Weekly</TabsTrigger>
            <TabsTrigger value="alltime" className="text-xs">All Time</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>
      {/* List */}
      <main className="flex-1 relative z-10 overflow-hidden w-full max-w-3xl mx-auto">
        {isLoading && leaderboard.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">
            <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading...
          </div>
        ) : (
          <ScrollArea className="h-full">
            <div className="p-4 space-y-2 pb-24">
              {leaderboard.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground">
                  No records yet. Be the first!
                </div>
              ) : (
                leaderboard.map((entry, index) => (
                  <motion.div
                    key={entry.userId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className={`
                      flex items-center justify-between p-3 rounded-lg border backdrop-blur-sm
                      ${entry.userId === currentUser?.id
                        ? 'bg-neon-blue/10 border-neon-blue/50 shadow-[0_0_10px_rgba(0,240,255,0.1)]'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'}
                    `}
                  >
                    {/* Left: Rank & Name */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`
                        w-8 h-8 flex-shrink-0 flex items-center justify-center rounded font-mono font-bold text-sm
                        ${index < 3 ? 'text-black bg-neon-blue' : 'text-muted-foreground bg-white/5'}
                      `}>
                        {index + 1}
                      </div>
                      <div className="flex flex-col min-w-0 cursor-pointer" onClick={() => handleViewProfile(entry.userId)}>
                        <span className={`font-bold truncate text-sm ${entry.userId === currentUser?.id ? 'text-neon-blue' : 'text-white'}`}>
                          {entry.username}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                          <User className="w-3 h-3" /> {entry.userId.slice(0, 6)}
                        </span>
                      </div>
                    </div>
                    {/* Right: Time & Actions */}
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-mono font-bold text-white text-base">
                          {(entry.timeMs / 1000).toFixed(3)}s
                        </div>
                      </div>
                      {/* Race Ghost Button */}
                      {entry.ghostId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-neon-blue hover:text-white hover:bg-neon-blue/20 rounded-full"
                          onClick={() => handleRaceGhost(entry.ghostId!, entry.username)}
                          disabled={loadingGhostId === entry.ghostId}
                          title="Race Ghost"
                        >
                          {loadingGhostId === entry.ghostId ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Ghost className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </main>
    </div>
  );
}