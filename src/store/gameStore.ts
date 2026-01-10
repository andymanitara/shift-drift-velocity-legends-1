import { create } from 'zustand';
import type { RunTelemetry } from '@shared/types';
export type GameState = 'SPLASH' | 'MENU' | 'HOUSE' | 'HOUSE_INTERIOR' | 'GARAGE' | 'COUNTDOWN' | 'RACING' | 'FINISHED' | 'LEADERBOARD' | 'PROFILE' | 'REPLAY';
export type GameMode = 'QUICK' | 'DAILY' | 'RANKED' | 'TUTORIAL';
interface RunStats {
  timeMs: number;
  perfectShifts: number;
  badShifts: number;
  maxSpeed: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
  telemetry: RunTelemetry;
  blownEngine?: boolean;
  reactionTime: number;
}
interface GameStore {
  gameState: GameState;
  gameMode: GameMode;
  lastRun: RunStats | null;
  isAudioEnabled: boolean;
  isHapticsEnabled: boolean;
  // Ghost Data
  ghostTelemetry: RunTelemetry | null;
  ghostVehicleId: string | null;
  ghostReactionTime: number | null;
  opponentName: string | null;
  tutorialStep: number;
  // Actions
  startGame: () => void;
  startCountdown: () => void;
  finishRace: (stats: RunStats) => void;
  resetToMenu: () => void;
  setGameState: (state: GameState) => void;
  setGameMode: (mode: GameMode) => void;
  toggleAudio: () => void;
  toggleHaptics: () => void;
  setupGhostRace: (telemetry: RunTelemetry, vehicleId: string, name: string, reactionTime?: number) => void;
  clearGhost: () => void;
  setTutorialStep: (step: number) => void;
}
export const useGameStore = create<GameStore>((set) => ({
  gameState: 'SPLASH',
  gameMode: 'QUICK',
  lastRun: null,
  isAudioEnabled: true,
  isHapticsEnabled: true,
  ghostTelemetry: null,
  ghostVehicleId: null,
  ghostReactionTime: null,
  opponentName: null,
  tutorialStep: 0,
  startGame: () => set({ gameState: 'RACING' }),
  startCountdown: () => set({ gameState: 'COUNTDOWN' }),
  finishRace: (stats) => set({
    gameState: 'FINISHED',
    lastRun: stats
  }),
  resetToMenu: () => set({
    gameState: 'MENU',
    ghostTelemetry: null,
    ghostVehicleId: null,
    ghostReactionTime: null,
    opponentName: null
  }),
  setGameState: (state) => set({ gameState: state }),
  setGameMode: (mode) => set({ gameMode: mode }),
  toggleAudio: () => set((state) => ({ isAudioEnabled: !state.isAudioEnabled })),
  toggleHaptics: () => set((state) => ({ isHapticsEnabled: !state.isHapticsEnabled })),
  setupGhostRace: (telemetry, vehicleId, name, reactionTime = 0) => set({
    ghostTelemetry: telemetry,
    ghostVehicleId: vehicleId,
    opponentName: name,
    ghostReactionTime: reactionTime
  }),
  clearGhost: () => set({
    ghostTelemetry: null,
    ghostVehicleId: null,
    ghostReactionTime: null,
    opponentName: null
  }),
  setTutorialStep: (step) => set({ tutorialStep: step }),
}));