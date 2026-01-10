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
  const viewedProfile = useUserStore(s => s.viewedProfile);
  const equipCar = useUserStore(s => s.equipCar);
  const isLoading = useUserStore(s => s.isLoading);
  const targetUser = viewedProfile || user;
  const isVisitor = !!viewedProfile;
  const [selectedCarId, setSelectedCarId] = useState<string>('default');
  useEffect(() => {
    if (targetUser?.equippedCarId) {
      setSelectedCarId(targetUser.equippedCarId);
    }
  }, [targetUser?.equippedCarId]);
  const handleEquip = async (carId: string) => {
    if (isVisitor) return;
    const unlocked = user?.unlockedCars || ['default'];
    if (!unlocked.includes(carId)) return;
    await equipCar(carId);
  };
  const currentStyle = CAR_STYLES[selectedCarId] || CAR_STYLES['default'];
  const isUnlocked = targetUser?.unlockedCars?.includes(selectedCarId) ?? false;
  const isEquipped = targetUser?.equippedCarId === selectedCarId;
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-neutral-900">
      {/* Realistic Garage Interior */}
      <div className="absolute inset-0 z-0">
        {/* Concrete Floor */}
        <div className="absolute bottom-0 w-full h-1/2 bg-concrete-texture" />
        {/* Wall */}
        <div className="absolute top-0 w-full h-1/2 bg-neutral-800 shadow-[inset_0_-20px_50px_rgba(0,0,0,0.5)]" />
        {/* Overhead Light Strip */}
        <div className="absolute top-10 left-1/4 right-1/4 h-2 bg-white blur-md opacity-80" />
      </div>
      {/* Header */}
      <header className="p-4 z-10 flex items-center gap-4 pt-safe">
        <Button variant="ghost" size="icon" onClick={() => setGameState('HOUSE')} className="text-white hover:bg-white/10">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold text-white tracking-wider">GARAGE</h1>
          <span className="text-xs text-gray-400 font-mono">FLEET MANAGEMENT</span>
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
                    {/* Car Render with Float Animation */}
                    <div className="relative w-64 h-64 flex items-center justify-center">
                        {/* Shadow - Scales inversely to float */}
                        <motion.div 
                            animate={{ scale: [1, 0.9, 1], opacity: [0.6, 0.4, 0.6] }}
                            transition={{ duration: 4, ease: "easeInOut", repeat: Infinity }}
                            className="absolute bottom-10 w-48 h-4 bg-black/60 blur-md rounded-[100%]" 
                        />
                        {/* SVG Asset - Floats up and down */}
                        <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 4, ease: "easeInOut", repeat: Infinity }}
                            className="w-full h-full flex items-center justify-center"
                        >
                            <img 
                                src={currentStyle.svg} 
                                alt={currentStyle.name}
                                className={`w-full h-full object-contain drop-shadow-xl transition-all duration-500 ${!isUnlocked ? 'brightness-0 opacity-50' : ''}`}
                            />
                        </motion.div>
                        {!isUnlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Lock className="w-12 h-12 text-white/50" />
                            </div>
                        )}
                    </div>
                    {/* Car Info */}
                    <div className="text-center mt-4 space-y-1">
                        <h2 className="text-3xl font-display font-bold text-white uppercase tracking-wider drop-shadow-md">
                            {currentStyle.name}
                        </h2>
                        <p className="text-xs font-mono text-gray-400 max-w-[200px] mx-auto">
                            {isUnlocked ? currentStyle.description : 'LOCKED'}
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
        <div className="w-full bg-black/80 backdrop-blur-md border-t border-white/10 p-4 pb-8">
            <ScrollArea className="w-full whitespace-nowrap">
                <div className="flex w-max space-x-4 px-2">
                    {Object.entries(CAR_STYLES).map(([id, style]) => {
                        const unlocked = targetUser?.unlockedCars?.includes(id) ?? false;
                        const equipped = targetUser?.equippedCarId === id;
                        const selected = selectedCarId === id;
                        return (
                            <button
                                key={id}
                                onClick={() => setSelectedCarId(id)}
                                className={`
                                    relative w-20 h-20 rounded-xl border-2 transition-all duration-200 flex items-center justify-center overflow-hidden group
                                    ${selected ? 'border-white scale-105' : 'border-white/10 opacity-70 hover:opacity-100'}
                                    ${!unlocked ? 'bg-white/5' : 'bg-white/10'}
                                `}
                            >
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
                {isVisitor ? (
                    <Button disabled className="w-full h-12 bg-white/5 text-gray-400 border border-white/10">
                        READ ONLY MODE
                    </Button>
                ) : (
                    isUnlocked ? (
                        isEquipped ? (
                            <Button disabled className="w-full h-12 bg-green-500/20 text-green-500 border border-green-500/50 font-bold tracking-wider">
                                <Check className="mr-2 w-4 h-4" /> EQUIPPED
                            </Button>
                        ) : (
                            <Button 
                                onClick={() => handleEquip(selectedCarId)}
                                disabled={isLoading}
                                className="w-full h-12 bg-white text-black hover:bg-gray-200 font-bold tracking-wider"
                            >
                                EQUIP CAR
                            </Button>
                        )
                    ) : (
                        <Button disabled className="w-full h-12 bg-white/5 text-muted-foreground border border-white/10">
                            <Lock className="mr-2 w-4 h-4" /> LOCKED
                        </Button>
                    )
                )}
            </div>
        </div>
      </main>
    </div>
  );
}