import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Clock, User, PlayCircle, Loader2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { api } from '@/lib/api-client';
import type { GhostData } from '@shared/types';
import { toast } from 'sonner';
export function LeaderboardView() {
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const setupGhostRace = useGameStore(s => s.setupGhostRace);
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const leaderboard = useUserStore(s => s.leaderboard);
  const fetchLeaderboard = useUserStore(s => s.fetchLeaderboard);
  const fetchUserProfile = useUserStore(s => s.fetchUserProfile);
  const isLoading = useUserStore(s => s.isLoading);
  const currentUser = useUserStore(s => s.user);
  const [loadingGhostId, setLoadingGhostId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('daily');
  useEffect(() => {
    const dateStr = new Date().toISOString().split('T')[0];
    const id = activeTab === 'daily' ? `daily-${dateStr}` : 'global-alltime';
    fetchLeaderboard(id);
  }, [fetchLeaderboard, activeTab]);
  const handleRaceGhost = async (ghostId: string, username: string) => {
    if (!ghostId) return;
    setLoadingGhostId(ghostId);
    try {
      const ghostData = await api<GhostData>(`/api/ghost/${ghostId}`);
      if (ghostData && ghostData.telemetry) {
        setupGhostRace(ghostData.telemetry, username);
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
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neon-blue/5 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="p-6 z-10 flex flex-col gap-4 border-b border-white/5 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={resetToMenu} className="text-muted-foreground hover:text-white">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold italic text-white flex items-center gap-2">
              <Trophy className="w-6 h-6 text-neon-blue" />
              LEADERBOARDS
            </h1>
          </div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2 bg-white/5">
            <TabsTrigger value="daily">Daily Challenge</TabsTrigger>
            <TabsTrigger value="alltime">All Time</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>
      {/* List */}
      <main className="flex-1 relative z-10 overflow-hidden p-4 max-w-3xl mx-auto w-full">
        {isLoading && leaderboard.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">
            Loading rankings...
          </div>
        ) : (
          <ScrollArea className="h-full pr-4">
            <div className="space-y-2 pb-20">
              {leaderboard.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground">
                  No records yet. Be the first!
                </div>
              ) : (
                leaderboard.map((entry, index) => (
                  <motion.div
                    key={entry.userId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`
                      flex items-center justify-between p-4 rounded-lg border backdrop-blur-sm
                      ${entry.userId === currentUser?.id 
                        ? 'bg-neon-blue/10 border-neon-blue/50 shadow-[0_0_15px_rgba(0,240,255,0.1)]' 
                        : 'bg-white/5 border-white/10 hover:bg-white/10'}
                    `}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`
                        w-8 h-8 flex items-center justify-center rounded font-mono font-bold
                        ${index < 3 ? 'text-black bg-neon-blue' : 'text-muted-foreground bg-white/5'}
                      `}>
                        {index + 1}
                      </div>
                      <div className="flex flex-col cursor-pointer" onClick={() => handleViewProfile(entry.userId)}>
                        <span className={`font-bold hover:underline ${entry.userId === currentUser?.id ? 'text-neon-blue' : 'text-white'}`}>
                          {entry.username}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <User className="w-3 h-3" /> {entry.userId.slice(0, 6)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                      <div className="text-right hidden sm:block">
                        <div className="font-mono font-bold text-white text-lg">
                          {(entry.timeMs / 1000).toFixed(3)}s
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3" /> {new Date(entry.date).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-white"
                          onClick={() => handleViewProfile(entry.userId)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {entry.ghostId && entry.userId !== currentUser?.id && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 border-neon-blue/30 text-neon-blue hover:bg-neon-blue/10"
                            onClick={() => handleRaceGhost(entry.ghostId!, entry.username)}
                            disabled={loadingGhostId === entry.ghostId}
                          >
                            {loadingGhostId === entry.ghostId ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <PlayCircle className="w-4 h-4 sm:mr-1" /> 
                                <span className="hidden sm:inline">VS</span>
                              </>
                            )}
                          </Button>
                        )}
                      </div>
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