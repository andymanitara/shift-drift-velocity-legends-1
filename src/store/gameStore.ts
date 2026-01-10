import { create } from 'zustand';
export type GameState = 'MENU' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
interface RunStats {
  timeMs: number;
  perfectShifts: number;
  maxSpeed: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
}
interface GameStore {
  gameState: GameState;
  lastRun: RunStats | null;
  isAudioEnabled: boolean;
  // Actions
  startGame: () => void;
  startCountdown: () => void;
  finishRace: (stats: RunStats) => void;
  resetToMenu: () => void;
  setGameState: (state: GameState) => void;
  toggleAudio: () => void;
}
export const useGameStore = create<GameStore>((set) => ({
  gameState: 'MENU',
  lastRun: null,
  isAudioEnabled: true,
  startGame: () => set({ gameState: 'RACING' }),
  startCountdown: () => set({ gameState: 'COUNTDOWN' }),
  finishRace: (stats) => set({
    gameState: 'FINISHED',
    lastRun: stats
  }),
  resetToMenu: () => set({ gameState: 'MENU' }),
  setGameState: (state) => set({ gameState: state }),
  toggleAudio: () => set((state) => ({ isAudioEnabled: !state.isAudioEnabled })),
}));