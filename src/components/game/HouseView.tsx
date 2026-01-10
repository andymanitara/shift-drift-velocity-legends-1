import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Home, Star, Zap, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function HouseView() {
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const user = useUserStore(s => s.user);
  if (!user) return null;
  // Defensive accessors
  const trophies = user.trophies || [];
  const unlockedCars = user.unlockedCars || ['default'];
  const houseTier = user.houseTier || 1;
  const totalRaces = user.totalRaces || 0;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-black">
      {/* Background Grid */}
      <div className="absolute inset-0 neon-grid opacity-30 pointer-events-none" />
      {/* Header */}
      <header className="p-4 z-10 flex items-center gap-4 border-b border-white/5 bg-black/40 backdrop-blur-sm">
        <Button variant="ghost" size="icon" onClick={resetToMenu} className="text-muted-foreground hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold italic text-white flex items-center gap-2">
            <Home className="w-5 h-5 text-neon-blue" />
            MY CRIB
          </h1>
          <span className="text-xs text-muted-foreground font-mono">TIER {houseTier} APARTMENT</span>
        </div>
      </header>
      <main className="flex-1 relative z-10 overflow-hidden p-4 w-full max-w-3xl mx-auto flex flex-col gap-6">
        {/* Neon Blueprint Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full aspect-video bg-black/60 border border-neon-blue/30 rounded-xl overflow-hidden relative group hologram shadow-[0_0_20px_rgba(0,240,255,0.1)]"
        >
          {/* Blueprint Lines */}
          <div className="absolute inset-0 p-6 flex flex-col justify-between">
            <div className="flex justify-between items-start">
                <div className="border-l-2 border-t-2 border-neon-blue/50 w-16 h-16" />
                <div className="border-r-2 border-t-2 border-neon-blue/50 w-16 h-16" />
            </div>
            <div className="flex justify-between items-end">
                <div className="border-l-2 border-b-2 border-neon-blue/50 w-16 h-16" />
                <div className="border-r-2 border-b-2 border-neon-blue/50 w-16 h-16" />
            </div>
          </div>
          {/* Central Visual */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Home className="w-24 h-24 text-neon-blue opacity-80 drop-shadow-[0_0_15px_rgba(0,240,255,0.8)]" />
            <div className="mt-4 text-center">
                <h3 className="text-2xl font-display font-bold italic text-white tracking-widest">NEON LOFT</h3>
                <p className="text-xs font-mono text-neon-blue">SECTOR 7 • UNIT 402</p>
            </div>
          </div>
          {/* Scanline Overlay (via .hologram class) */}
        </motion.div>
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 border border-white/10 rounded-lg p-3 flex flex-col items-center justify-center">
                <Trophy className="w-5 h-5 text-yellow-500 mb-1" />
                <span className="text-lg font-bold text-white">{trophies.length}</span>
                <span className="text-[10px] text-muted-foreground uppercase">Trophies</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-3 flex flex-col items-center justify-center">
                <Car className="w-5 h-5 text-neon-pink mb-1" />
                <span className="text-lg font-bold text-white">{unlockedCars.length}</span>
                <span className="text-[10px] text-muted-foreground uppercase">Cars</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-lg p-3 flex flex-col items-center justify-center">
                <Zap className="w-5 h-5 text-green-500 mb-1" />
                <span className="text-lg font-bold text-white">{totalRaces}</span>
                <span className="text-[10px] text-muted-foreground uppercase">Races</span>
            </div>
        </div>
        {/* Trophy Case */}
        <div className="flex-1 flex flex-col min-h-0">
          <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2 uppercase tracking-wider">
            <Star className="w-4 h-4 text-yellow-500" /> Achievements
          </h2>
          <ScrollArea className="flex-1 bg-black/20 rounded-xl border border-white/5 p-3">
            <div className="grid grid-cols-3 gap-3">
              {trophies.length === 0 ? (
                <div className="col-span-full text-center py-8 text-muted-foreground text-sm">
                  No trophies yet.
                  <br />Race to earn glory!
                </div>
              ) : (
                trophies.map((trophy) => (
                  <motion.div
                    key={trophy.id}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="aspect-square bg-white/5 rounded-lg flex flex-col items-center justify-center p-2 border border-white/5 hover:border-yellow-500/50 transition-colors"
                  >
                    <div className="text-2xl mb-1">{trophy.icon}</div>
                    <div className="text-[10px] font-bold text-white text-center leading-tight">{trophy.name}</div>
                  </motion.div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </main>
    </div>
  );
}