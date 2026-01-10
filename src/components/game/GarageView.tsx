import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Check, Lock, Zap, Shield, Wind } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { toast } from 'sonner';
import { CAR_STYLES } from '@/game/assets';
export function GarageView() {
  const setGameState = useGameStore(s => s.setGameState);
  const user = useUserStore(s => s.user);
  const equipCar = useUserStore(s => s.equipCar);
  const isLoading = useUserStore(s => s.isLoading);
  const [selectedCarId, setSelectedCarId] = useState<string>('default');
  useEffect(() => {
    if (user?.equippedCarId) {
      setSelectedCarId(user.equippedCarId);
    }
  }, [user?.equippedCarId]);
  const handleEquip = async (carId: string) => {
    const unlocked = user?.unlockedCars || ['default'];
    if (!unlocked.includes(carId)) return;
    await equipCar(carId);
  };
  const currentStyle = CAR_STYLES[selectedCarId] || CAR_STYLES['default'];
  const isUnlocked = user?.unlockedCars?.includes(selectedCarId) ?? false;
  const isEquipped = user?.equippedCarId === selectedCarId;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-neutral-900">
      {/* Rendered Garage Interior Background */}
      <div className="absolute inset-0 z-0">
        {/* Concrete Floor */}
        <div className="absolute bottom-0 w-full h-1/2 bg-[#1a1a1a] bg-[url('https://www.transparenttextures.com/patterns/concrete-wall.png')] opacity-80" />
        {/* Wall */}
        <div className="absolute top-0 w-full h-1/2 bg-[#111] shadow-[inset_0_-50px_100px_rgba(0,0,0,0.8)]" />
        {/* Neon Strips on Wall */}
        <div className="absolute top-1/4 left-0 right-0 h-1 bg-neon-blue/50 blur-sm" />
        <div className="absolute top-1/4 left-0 right-0 h-0.5 bg-white/80" />
        {/* Spotlight */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-full bg-gradient-to-b from-white/10 via-transparent to-transparent pointer-events-none blur-xl" />
      </div>
      {/* Header */}
      <header className="p-4 z-10 flex items-center gap-4 pt-safe">
        <Button variant="ghost" size="icon" onClick={() => setGameState('HOUSE')} className="text-white/70 hover:text-white hover:bg-white/10">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold italic text-white tracking-wider">GARAGE</h1>
          <span className="text-xs text-muted-foreground font-mono">MANAGE FLEET</span>
        </div>
      </header>
      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center relative z-10 w-full max-w-md mx-auto pb-safe">
        {/* Car Showcase Area */}
        <div className="flex-1 w-full flex items-center justify-center relative">
            <AnimatePresence mode="wait">
                <motion.div
                    key={selectedCarId}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="relative w-full flex flex-col items-center"
                >
                    {/* Car Render */}
                    <div className="relative w-64 h-64 flex items-center justify-center">
                        {/* Underglow */}
                        <div 
                            className="absolute bottom-10 w-48 h-12 rounded-[100%] blur-xl opacity-60 transition-colors duration-500"
                            style={{ backgroundColor: currentStyle.accent }}
                        />
                        {/* SVG Asset */}
                        <img 
                            src={currentStyle.svg} 
                            alt={currentStyle.name}
                            className={`w-full h-full object-contain drop-shadow-2xl transition-all duration-500 ${!isUnlocked ? 'brightness-0 opacity-50' : ''}`}
                        />
                        {!isUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Lock className="w-12 h-12 text-white/50" />
                            </div>
                        )}
                    </div>
                    {/* Car Info */}
                    <div className="text-center mt-4 space-y-1">
                        <h2 className="text-3xl font-display font-bold italic text-white uppercase tracking-wider drop-shadow-lg">
                            {currentStyle.name}
                        </h2>
                        <p className="text-xs font-mono text-muted-foreground max-w-[200px] mx-auto">
                            {isUnlocked ? currentStyle.description : 'LOCKED - Keep Racing to Unlock'}
                        </p>
                    </div>
                    {/* Stats (Visual Only for MVP) */}
                    {isUnlocked && (
                        <div className="flex gap-4 mt-6">
                            <div className="flex flex-col items-center gap-1">
                                <Zap className="w-4 h-4 text-yellow-500" />
                                <div className="h-1 w-12 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-yellow-500 w-[80%]" />
                                </div>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                                <Wind className="w-4 h-4 text-blue-500" />
                                <div className="h-1 w-12 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-500 w-[70%]" />
                                </div>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                                <Shield className="w-4 h-4 text-red-500" />
                                <div className="h-1 w-12 bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-red-500 w-[60%]" />
                                </div>
                            </div>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
        {/* Car Selector Strip */}
        <div className="w-full bg-black/60 backdrop-blur-md border-t border-white/10 p-4 pb-8">
            <ScrollArea className="w-full whitespace-nowrap">
                <div className="flex w-max space-x-4 px-2">
                    {Object.entries(CAR_STYLES).map(([id, style]) => {
                        const unlocked = user?.unlockedCars?.includes(id) ?? false;
                        const equipped = user?.equippedCarId === id;
                        const selected = selectedCarId === id;
                        return (
                            <button
                                key={id}
                                onClick={() => setSelectedCarId(id)}
                                className={`
                                    relative w-20 h-20 rounded-xl border-2 transition-all duration-200 flex items-center justify-center overflow-hidden group
                                    ${selected ? 'border-neon-blue scale-105 shadow-[0_0_15px_rgba(0,240,255,0.3)]' : 'border-white/10 opacity-70 hover:opacity-100'}
                                    ${!unlocked ? 'bg-white/5' : 'bg-black/40'}
                                `}
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
                                <img 
                                    src={style.svg} 
                                    className={`w-16 h-16 object-contain ${!unlocked ? 'brightness-0 opacity-30' : ''}`} 
                                    alt={style.name}
                                />
                                {equipped && (
                                    <div className="absolute top-1 right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center shadow-lg z-10">
                                        <Check className="w-2.5 h-2.5 text-black font-bold" />
                                    </div>
                                )}
                                {!unlocked && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                        <Lock className="w-6 h-6 text-white/50" />
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
                <ScrollBar orientation="horizontal" className="hidden" />
            </ScrollArea>
            {/* Equip Action */}
            <div className="mt-6 px-4">
                {isUnlocked ? (
                    isEquipped ? (
                        <Button disabled className="w-full h-12 bg-green-500/20 text-green-500 border border-green-500/50 font-bold tracking-wider">
                            <Check className="mr-2 w-4 h-4" /> EQUIPPED
                        </Button>
                    ) : (
                        <Button 
                            onClick={() => handleEquip(selectedCarId)}
                            disabled={isLoading}
                            className="w-full h-12 btn-neon bg-neon-blue/10 text-neon-blue border-neon-blue hover:bg-neon-blue/20"
                        >
                            EQUIP CAR
                        </Button>
                    )
                ) : (
                    <Button disabled className="w-full h-12 bg-white/5 text-muted-foreground border border-white/10">
                        <Lock className="mr-2 w-4 h-4" /> LOCKED
                    </Button>
                )}
            </div>
        </div>
      </main>
    </div>
  );
}