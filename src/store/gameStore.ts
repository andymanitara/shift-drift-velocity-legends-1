import { create } from 'zustand';
export type GameState = 'MENU' | 'RACING' | 'FINISHED';
interface RunStats {
  timeMs: number;
  perfectShifts: number;
  maxSpeed: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
}
interface GameStore {
  gameState: GameState;
  lastRun: RunStats | null;
  // Actions
  startGame: () => void;
  finishRace: (stats: RunStats) => void;
  resetToMenu: () => void;
}
export const useGameStore = create<GameStore>((set) => ({
  gameState: 'MENU',
  lastRun: null,
  startGame: () => set({ gameState: 'RACING' }),
  finishRace: (stats) => set({ 
    gameState: 'FINISHED', 
    lastRun: stats 
  }),
  resetToMenu: () => set({ gameState: 'MENU' }),
}));