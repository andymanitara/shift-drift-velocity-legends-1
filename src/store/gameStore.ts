import { create } from 'zustand';
import type { RunTelemetry } from '@shared/types';
export type GameState = 'SPLASH' | 'MENU' | 'HOUSE' | 'HOUSE_INTERIOR' | 'GARAGE' | 'COUNTDOWN' | 'RACING' | 'FINISHED' | 'LEADERBOARD' | 'PROFILE';
export type GameMode = 'QUICK' | 'DAILY' | 'RANKED' | 'TUTORIAL';
interface RunStats {
  timeMs: number;
  perfectShifts: number;
  maxSpeed: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
  telemetry: RunTelemetry;
  blownEngine?: boolean;
}
interface GameStore {
  gameState: GameState;
  gameMode: GameMode;
  lastRun: RunStats | null;
  isAudioEnabled: boolean;
  isHapticsEnabled: boolean;
  ghostTelemetry: RunTelemetry | null;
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
  setupGhostRace: (telemetry: RunTelemetry, name: string) => void;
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
  opponentName: null,
  tutorialStep: 0,
  startGame: () => set({ gameState: 'RACING' }),
  startCountdown: () => set({ gameState: 'COUNTDOWN' }),
  finishRace: (stats) => set({
    gameState: 'FINISHED',
    lastRun: stats
  }),
  resetToMenu: () => set({ gameState: 'MENU', ghostTelemetry: null, opponentName: null }),
  setGameState: (state) => set({ gameState: state }),
  setGameMode: (mode) => set({ gameMode: mode }),
  toggleAudio: () => set((state) => ({ isAudioEnabled: !state.isAudioEnabled })),
  toggleHaptics: () => set((state) => ({ isHapticsEnabled: !state.isHapticsEnabled })),
  setupGhostRace: (telemetry, name) => set({ ghostTelemetry: telemetry, opponentName: name }),
  clearGhost: () => set({ ghostTelemetry: null, opponentName: null }),
  setTutorialStep: (step) => set({ tutorialStep: step }),
}));