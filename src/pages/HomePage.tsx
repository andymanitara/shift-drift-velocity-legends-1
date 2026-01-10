import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { RaceEngine } from '@/game/RaceEngine';
import { GarageView } from '@/components/game/GarageView';
import { ResultsView } from '@/components/game/ResultsView';
import { AppLayout } from '@/components/layout/AppLayout';
export function HomePage() {
  const gameState = useGameStore(s => s.gameState);
  return (
    <AppLayout container={false} className="bg-background h-screen overflow-hidden">
      <AnimatePresence mode="wait">
        {gameState === 'MENU' && (
          <motion.div 
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <GarageView />
          </motion.div>
        )}
        {(gameState === 'COUNTDOWN' || gameState === 'RACING') && (
          <motion.div 
            key="race"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <RaceEngine />
          </motion.div>
        )}
        {gameState === 'FINISHED' && (
          <motion.div 
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <ResultsView />
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}