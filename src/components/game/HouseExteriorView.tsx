import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Home, Warehouse, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
export function HouseExteriorView() {
  const setGameState = useGameStore(s => s.setGameState);
  const user = useUserStore(s => s.user);
  const viewedProfile = useUserStore(s => s.viewedProfile);
  // Determine whose house we are looking at
  const targetUser = viewedProfile || user;
  const isVisitor = !!viewedProfile;
  const houseTier = targetUser?.houseTier || 1;
  const handleBack = () => {
    if (isVisitor) {
      // If visiting, go back to profile or leaderboard? 
      // For simplicity, let's go back to Profile view of that user
      setGameState('PROFILE');
    } else {
      setGameState('MENU');
    }
  };
  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-background">
      {/* Realistic Sky/Environment Background */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-800 to-slate-900">
        {/* Clouds/Atmosphere */}
        <div className="absolute top-0 left-0 right-0 h-1/2 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5" />
      </div>
      {/* Header */}
      <header className="p-4 z-20 flex items-center gap-4 pt-safe bg-gradient-to-b from-black/80 to-transparent">
        <Button variant="ghost" size="icon" onClick={handleBack} className="text-white hover:bg-white/10">
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold text-white tracking-wider uppercase">
            {targetUser?.name}'s Estate
          </h1>
          <span className="text-xs text-gray-400 font-mono">TIER {houseTier} PROPERTY</span>
        </div>
      </header>
      {/* Main Scene */}
      <main className="flex-1 relative z-10 w-full max-w-md mx-auto flex flex-col justify-end pb-safe px-4 gap-4">
        {/* House Building Visual */}
        <div className="absolute bottom-32 left-4 w-40 h-48 bg-concrete-texture border-2 border-gray-700 rounded-t-lg shadow-2xl flex flex-col items-center justify-end p-2">
            <div className="w-full h-8 bg-gray-800 mb-auto opacity-50" /> {/* Roof trim */}
            <div className="w-16 h-24 bg-black/80 border border-gray-600 mb-0" /> {/* Door */}
            <span className="text-[10px] text-gray-500 mt-1 font-mono">RESIDENCE</span>
        </div>
        {/* Garage Building Visual */}
        <div className="absolute bottom-32 right-4 w-48 h-40 bg-metal-texture border-2 border-gray-600 rounded-t-lg shadow-2xl flex flex-col items-center justify-end p-2">
             <div className="w-full h-4 bg-gray-700 mb-auto" /> {/* Roof trim */}
             <div className="w-36 h-28 bg-gradient-to-b from-gray-800 to-gray-900 border-x border-t border-gray-600 flex items-end justify-center pb-2">
                <div className="w-full h-1 bg-black/50" /> {/* Shutter lines */}
                <div className="w-full h-1 bg-black/50 mb-2" />
                <div className="w-full h-1 bg-black/50 mb-2" />
             </div>
             <span className="text-[10px] text-gray-500 mt-1 font-mono">GARAGE</span>
        </div>
        {/* Ground */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-asphalt-texture border-t-4 border-gray-700" />
        {/* Navigation Buttons */}
        <div className="grid grid-cols-2 gap-4 mb-8 relative z-20">
            <Button 
                onClick={() => setGameState('HOUSE_INTERIOR')}
                className="h-16 flex flex-col gap-1 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md"
            >
                <Home className="w-5 h-5" />
                <span className="text-xs font-bold">ENTER HOUSE</span>
            </Button>
            <Button 
                onClick={() => setGameState('GARAGE')}
                className="h-16 flex flex-col gap-1 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md"
            >
                <Warehouse className="w-5 h-5" />
                <span className="text-xs font-bold">ENTER GARAGE</span>
            </Button>
        </div>
      </main>
    </div>
  );
}