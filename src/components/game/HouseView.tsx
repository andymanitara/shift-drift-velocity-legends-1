import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Home, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function HouseView() {
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const user = useUserStore(s => s.user);
  if (!user) return null;
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-background to-background pointer-events-none" />
      {/* Header */}
      <header className="p-6 z-10 flex items-center gap-4 border-b border-white/5 bg-black/20 backdrop-blur-sm">
        <Button variant="ghost" size="icon" onClick={resetToMenu} className="text-muted-foreground hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold italic text-white flex items-center gap-2">
            <Home className="w-6 h-6 text-purple-500" />
            MY CRIB
          </h1>
          <span className="text-xs text-muted-foreground font-mono">TIER {user.houseTier} APARTMENT</span>
        </div>
      </header>
      <main className="flex-1 relative z-10 overflow-hidden p-4 max-w-3xl mx-auto w-full flex flex-col gap-6">
        {/* House Visual */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full aspect-video bg-black/40 border border-white/10 rounded-xl overflow-hidden relative group"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
          {/* Placeholder for 3D House or Image */}
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/20 text-9xl">
            🏠
          </div>
          <div className="absolute bottom-4 left-4 z-20">
            <h3 className="text-xl font-bold text-white">Neon Loft</h3>
            <p className="text-sm text-muted-foreground">Downtown Sector 7</p>
          </div>
        </motion.div>
        {/* Trophy Case */}
        <div className="flex-1 flex flex-col min-h-0">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" /> Trophy Case
          </h2>
          <ScrollArea className="flex-1 bg-black/20 rounded-xl border border-white/5 p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {user.trophies.length === 0 ? (
                <div className="col-span-full text-center py-10 text-muted-foreground">
                  No trophies yet. Go race!
                </div>
              ) : (
                user.trophies.map((trophy) => (
                  <motion.div
                    key={trophy.id}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="aspect-square bg-white/5 rounded-lg flex flex-col items-center justify-center p-4 hover:bg-white/10 transition-colors border border-white/5 hover:border-yellow-500/50"
                  >
                    <div className="text-4xl mb-2">{trophy.icon}</div>
                    <div className="text-sm font-bold text-white text-center">{trophy.name}</div>
                    <div className="text-xs text-muted-foreground text-center mt-1">{trophy.description}</div>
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