import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Clock, Trophy, Zap, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function ProfileView() {
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const viewedProfile = useUserStore(s => s.viewedProfile);
  const currentUser = useUserStore(s => s.user);
  const clearViewedProfile = useUserStore(s => s.clearViewedProfile);
  // If no viewed profile, show current user
  const profile = viewedProfile || currentUser;
  useEffect(() => {
    return () => clearViewedProfile();
  }, [clearViewedProfile]);
  if (!profile) return null;
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-neon-blue/10 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="p-6 z-10 flex items-center gap-4 border-b border-white/5 bg-black/20 backdrop-blur-sm">
        <Button variant="ghost" size="icon" onClick={resetToMenu} className="text-muted-foreground hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold italic text-white flex items-center gap-2">
            <User className="w-6 h-6 text-neon-blue" />
            DRIVER PROFILE
          </h1>
          <span className="text-xs text-muted-foreground font-mono">ID: {profile.id.slice(0, 8)}</span>
        </div>
      </header>
      <main className="flex-1 relative z-10 overflow-y-auto p-6 max-w-2xl mx-auto w-full space-y-8">
        {/* Avatar & Name */}
        <div className="flex flex-col items-center justify-center py-8">
          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-neon-blue to-purple-600 p-1 mb-4 shadow-[0_0_30px_rgba(0,240,255,0.3)]">
            <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-4xl">
              👤
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white">{profile.name}</h2>
          <div className="flex gap-2 mt-2">
            <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-mono text-white border border-white/10">
              TIER {profile.houseTier}
            </span>
            <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-xs font-mono text-yellow-500 border border-yellow-500/20">
              {profile.currency} CR
            </span>
          </div>
        </div>
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <Clock className="w-6 h-6 text-neon-blue mb-2" />
            <div className="text-xs text-muted-foreground uppercase">Best Time</div>
            <div className="text-2xl font-mono font-bold text-white">
              {profile.bestTime === Infinity ? '--' : (profile.bestTime / 1000).toFixed(3)}s
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <Car className="w-6 h-6 text-neon-pink mb-2" />
            <div className="text-xs text-muted-foreground uppercase">Races</div>
            <div className="text-2xl font-mono font-bold text-white">
              {profile.totalRaces}
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <Trophy className="w-6 h-6 text-yellow-500 mb-2" />
            <div className="text-xs text-muted-foreground uppercase">Trophies</div>
            <div className="text-2xl font-mono font-bold text-white">
              {profile.trophies?.length || 0}
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <Zap className="w-6 h-6 text-green-500 mb-2" />
            <div className="text-xs text-muted-foreground uppercase">Cars</div>
            <div className="text-2xl font-mono font-bold text-white">
              {profile.unlockedCars?.length || 1}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}