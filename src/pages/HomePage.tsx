import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { RaceEngine } from '@/game/RaceEngine';
import { HomeView } from '@/components/game/HomeView';
import { GarageView } from '@/components/game/GarageView';
import { ResultsView } from '@/components/game/ResultsView';
import { LeaderboardView } from '@/components/game/LeaderboardView';
import { HouseView } from '@/components/game/HouseView';
import { ProfileView } from '@/components/game/ProfileView';
import { SplashView } from '@/components/game/SplashView';
import { AppLayout } from '@/components/layout/AppLayout';
export function HomePage() {
  const gameState = useGameStore(s => s.gameState);
  return (
    <AppLayout container={false} className="bg-background h-screen overflow-hidden">
      <AnimatePresence mode="wait">
        {gameState === 'SPLASH' && (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full relative z-50"
          >
            <SplashView />
          </motion.div>
        )}
        {gameState === 'MENU' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <HomeView />
          </motion.div>
        )}
        {gameState === 'HOUSE' && (
          <motion.div
            key="house"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <HouseView />
          </motion.div>
        )}
        {gameState === 'GARAGE' && (
          <motion.div
            key="garage"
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
        {gameState === 'LEADERBOARD' && (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <LeaderboardView />
          </motion.div>
        )}
        {gameState === 'PROFILE' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <ProfileView />
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}