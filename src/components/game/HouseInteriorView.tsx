import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function HouseInteriorView() {
  const setGameState = useGameStore(s => s.setGameState);
  const user = useUserStore(s => s.user);
  const viewedProfile = useUserStore(s => s.viewedProfile);
  const targetUser = viewedProfile || user;
  const trophies = targetUser?.trophies || [];
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-background">
      {/* Interior Background (Loft Style) */}
      <div className="absolute inset-0 z-0 bg-neutral-900">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-20" />
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-black/50 to-transparent" />
      </div>
      {/* Header */}
      <header className="p-4 z-20 flex items-center gap-4 pt-safe">
        <Button variant="ghost" size="icon" onClick={() => setGameState('HOUSE')} className="text-white hover:bg-white/10">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold text-white tracking-wider">TROPHY ROOM</h1>
          <span className="text-xs text-gray-400 font-mono">COLLECTION</span>
        </div>
      </header>
      {/* Trophy Shelf */}
      <main className="flex-1 relative z-10 p-6 overflow-hidden">
        <ScrollArea className="h-full">
            <div className="grid grid-cols-2 gap-4 pb-20">
                {trophies.length === 0 ? (
                    <div className="col-span-2 text-center py-20 text-gray-500 font-mono">
                        No trophies earned yet.
                    </div>
                ) : (
                    trophies.map((trophy, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.1 }}
                            className="bg-white/5 border border-white/10 rounded-lg p-4 flex flex-col items-center text-center gap-2 hover:bg-white/10 transition-colors"
                        >
                            <div className="text-4xl mb-2">{trophy.icon}</div>
                            <h3 className="text-sm font-bold text-white">{trophy.name}</h3>
                            <p className="text-[10px] text-gray-400">{trophy.description}</p>
                            <span className="text-[9px] text-gray-600 font-mono mt-2">
                                {new Date(trophy.dateEarned || Date.now()).toLocaleDateString()}
                            </span>
                        </motion.div>
                    ))
                )}
            </div>
        </ScrollArea>
      </main>
      {/* Footer Action */}
      <div className="p-4 pb-safe z-20 bg-black/40 backdrop-blur-md border-t border-white/5">
        <Button 
            onClick={() => setGameState('HOUSE')}
            className="w-full h-12 bg-white/10 hover:bg-white/20 text-white border border-white/10"
        >
            <LogOut className="w-4 h-4 mr-2" /> EXIT TO OUTSIDE
        </Button>
      </div>
    </div>
  );
}