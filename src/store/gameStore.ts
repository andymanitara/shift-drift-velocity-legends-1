import { create } from 'zustand';
import type { RunTelemetry } from '@shared/types';
export type GameState = 'MENU' | 'COUNTDOWN' | 'RACING' | 'FINISHED' | 'LEADERBOARD';
interface RunStats {
  timeMs: number;
  perfectShifts: number;
  maxSpeed: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
  telemetry: RunTelemetry;
}
interface GameStore {
  gameState: GameState;
  lastRun: RunStats | null;
  isAudioEnabled: boolean;
  ghostTelemetry: RunTelemetry | null;
  opponentName: string | null;
  // Actions
  startGame: () => void;
  startCountdown: () => void;
  finishRace: (stats: RunStats) => void;
  resetToMenu: () => void;
  setGameState: (state: GameState) => void;
  toggleAudio: () => void;
  setupGhostRace: (telemetry: RunTelemetry, name: string) => void;
  clearGhost: () => void;
}
export const useGameStore = create<GameStore>((set) => ({
  gameState: 'MENU',
  lastRun: null,
  isAudioEnabled: true,
  ghostTelemetry: null,
  opponentName: null,
  startGame: () => set({ gameState: 'RACING' }),
  startCountdown: () => set({ gameState: 'COUNTDOWN' }),
  finishRace: (stats) => set({
    gameState: 'FINISHED',
    lastRun: stats
  }),
  resetToMenu: () => set({ gameState: 'MENU', ghostTelemetry: null, opponentName: null }),
  setGameState: (state) => set({ gameState: state }),
  toggleAudio: () => set((state) => ({ isAudioEnabled: !state.isAudioEnabled })),
  setupGhostRace: (telemetry, name) => set({ ghostTelemetry: telemetry, opponentName: name }),
  clearGhost: () => set({ ghostTelemetry: null, opponentName: null }),
}));