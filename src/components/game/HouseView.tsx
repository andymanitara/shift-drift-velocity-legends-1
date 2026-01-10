import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Car, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function HouseView() {
  const setGameState = useGameStore(s => s.setGameState);
  const user = useUserStore(s => s.user);
  if (!user) return null;
  const trophies = user.trophies || [];
  const houseTier = user.houseTier || 1;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-black">
      {/* Rendered Loft Background */}
      <div className="absolute inset-0 z-0">
        {/* Wall Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900 to-black" />
        {/* Window with City View */}
        <div className="absolute top-10 right-10 w-32 h-48 bg-blue-900/20 border-4 border-black rounded-lg overflow-hidden shadow-[0_0_50px_rgba(0,100,255,0.1)]">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?q=80&w=300&auto=format&fit=crop')] bg-cover opacity-50 mix-blend-screen" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            {/* Window Frame */}
            <div className="absolute top-1/2 left-0 right-0 h-2 bg-black" />
            <div className="absolute top-0 bottom-0 left-1/2 w-2 bg-black" />
        </div>
        {/* Ambient Light */}
        <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-bl from-blue-500/10 to-transparent pointer-events-none" />
      </div>
      {/* Header */}
      <header className="p-4 z-10 flex items-center gap-4 pt-safe">
        <Button variant="ghost" size="icon" onClick={() => setGameState('MENU')} className="text-white/70 hover:text-white hover:bg-white/10">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold italic text-white tracking-wider">MY CRIB</h1>
          <span className="text-xs text-neon-blue font-mono">TIER {houseTier} LOFT</span>
        </div>
      </header>
      <main className="flex-1 relative z-10 p-6 flex flex-col gap-8 overflow-y-auto">
        {/* Trophy Shelf Area */}
        <div className="flex-1 flex flex-col justify-center">
            <div className="bg-black/40 border border-white/10 rounded-xl p-6 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <h2 className="text-sm font-bold text-white mb-6 flex items-center gap-2 uppercase tracking-wider opacity-80">
                    <Trophy className="w-4 h-4 text-yellow-500" /> Trophy Case
                </h2>
                {/* Shelf Grid */}
                <div className="grid grid-cols-3 gap-4">
                    {/* Render slots (5 slots for visual balance) */}
                    {[0, 1, 2, 3, 4, 5].map((i) => {
                        const trophy = trophies[i];
                        return (
                            <motion.div 
                                key={i}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className="aspect-square bg-white/5 rounded-lg border border-white/5 flex flex-col items-center justify-center relative group"
                            >
                                {trophy ? (
                                    <>
                                        <div className="text-3xl drop-shadow-[0_0_10px_rgba(255,215,0,0.5)] transform group-hover:scale-110 transition-transform">
                                            {trophy.icon}
                                        </div>
                                        <div className="absolute bottom-1 text-[8px] text-white/70 font-mono truncate w-full text-center px-1">
                                            {trophy.name}
                                        </div>
                                    </>
                                ) : (
                                    <div className="w-8 h-1 bg-white/10 rounded-full mt-4" /> // Empty stand
                                )}
                                {/* Shelf lighting */}
                                <div className="absolute top-0 inset-x-0 h-full bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                            </motion.div>
                        );
                    })}
                </div>
                {/* Shelf Base */}
                <div className="mt-6 h-2 bg-white/20 rounded-full shadow-[0_5px_15px_rgba(0,0,0,0.5)]" />
            </div>
        </div>
        {/* Garage Entry - Hero Action */}
        <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
        >
            <Button
                onClick={() => setGameState('GARAGE')}
                className="w-full h-24 bg-gradient-to-r from-gray-900 to-gray-800 border border-white/20 hover:border-neon-blue text-white group relative overflow-hidden rounded-xl shadow-2xl"
            >
                {/* Garage Door Visual */}
                <div className="absolute inset-0 flex flex-col opacity-30">
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="flex-1 border-b border-black/50 bg-gradient-to-b from-white/5 to-transparent" />
                    ))}
                </div>
                <div className="relative z-10 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-3 text-2xl font-display italic uppercase tracking-widest text-neon-blue group-hover:text-white transition-colors">
                        <Car className="w-8 h-8" /> ENTER GARAGE
                    </div>
                    <span className="text-xs font-mono text-muted-foreground group-hover:text-neon-blue transition-colors">
                        MANAGE COLLECTION • EQUIP CARS
                    </span>
                </div>
            </Button>
        </motion.div>
      </main>
    </div>
  );
}