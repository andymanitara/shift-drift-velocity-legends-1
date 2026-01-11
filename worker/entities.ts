import { IndexedEntity, Entity } from "./core-utils";
import type { UserProfile, LeaderboardEntry, GhostData, RaceSubmission, Trophy } from "@shared/types";
// TROPHY DEFINITIONS
const TROPHIES: Record<string, Omit<Trophy, 'dateEarned'>> = {
  'first_win': { id: 'first_win', name: 'Rookie Win', description: 'Complete your first race', icon: '🏁', condition: 'Finish 1 race' },
  'sub_10': { id: 'sub_10', name: 'Speed Demon', description: 'Finish in under 10 seconds', icon: '⚡', condition: 'Time < 10s' },
  'perfect_run': { id: 'perfect_run', name: 'Perfectionist', description: 'Hit 5 perfect shifts in one race', icon: '💎', condition: '5+ Perfect Shifts' },
  'veteran': { id: 'veteran', name: 'Veteran', description: 'Complete 10 races', icon: '🎖️', condition: '10 Races' },
  'daily_warrior': { id: 'daily_warrior', name: 'Daily Warrior', description: 'Complete a Daily Challenge', icon: '📅', condition: 'Finish Daily Mode' }
};
// USER ENTITY
export class UserEntity extends IndexedEntity<UserProfile> {
  static readonly entityName = "user";
  static readonly indexName = "users";
  static readonly initialState: UserProfile = {
    id: "",
    name: "",
    bestTime: Infinity,
    totalRaces: 0,
    currency: 0,
    unlockedCars: ['default'],
    equippedCarId: 'default',
    bestGhostId: undefined,
    trophies: [],
    houseTier: 1,
    tutorialCompleted: false
  };
  async updateStats(result: RaceSubmission, ghostId?: string): Promise<UserProfile> {
    return this.mutate(state => {
      // Handle Tutorial Mode
      if (result.mode === 'TUTORIAL') {
        const passed = result.grade !== null;
        return {
          ...state,
          tutorialCompleted: state.tutorialCompleted || passed,
          currency: state.tutorialCompleted ? state.currency : state.currency + 500
        };
      }
      const isNewBest = result.timeMs < state.bestTime;
      // Simple currency logic
      let earned = 100;
      if (isNewBest && state.bestTime !== Infinity) earned += 500;
      if (result.mode === 'DAILY') earned += 200;
      const newTotalRaces = state.totalRaces + 1;
      // Car Unlocking Logic
      const unlockedCars = [...(state.unlockedCars ?? ['default'])];
      if (newTotalRaces >= 5 && !unlockedCars.includes('neon_runner')) {
        unlockedCars.push('neon_runner');
      }
      if (newTotalRaces >= 10 && !unlockedCars.includes('cyber_beast')) {
        unlockedCars.push('cyber_beast');
      }
      // Check Trophies
      const newTrophies = [...(state.trophies ?? [])];
      const addTrophy = (id: string) => {
        if (!newTrophies.find(t => t.id === id)) {
          newTrophies.push({ ...TROPHIES[id], dateEarned: Date.now() });
        }
      };
      addTrophy('first_win');
      if (result.timeMs < 10000) addTrophy('sub_10');
      if (result.stats.perfectShifts >= 5) addTrophy('perfect_run');
      if (newTotalRaces >= 10) addTrophy('veteran');
      if (result.mode === 'DAILY') addTrophy('daily_warrior');
      return {
        ...state,
        bestTime: Math.min(state.bestTime, result.timeMs),
        bestGhostId: isNewBest && ghostId ? ghostId : state.bestGhostId,
        totalRaces: newTotalRaces,
        currency: state.currency + earned,
        trophies: newTrophies,
        unlockedCars
      };
    });
  }
  async updateProfile(name: string): Promise<UserProfile> {
    return this.mutate(state => ({
      ...state,
      name: name.trim().slice(0, 12) // Basic validation
    }));
  }
  async equipCar(carId: string): Promise<UserProfile> {
    return this.mutate(state => {
      if (!state.unlockedCars.includes(carId)) {
        throw new Error("Car not unlocked");
      }
      return { ...state, equippedCarId: carId };
    });
  }
}
// LEADERBOARD ENTITY
export interface LeaderboardState {
  id: string;
  entries: LeaderboardEntry[];
}
export class LeaderboardEntity extends IndexedEntity<LeaderboardState> {
  static readonly entityName = "leaderboard";
  static readonly indexName = "leaderboards";
  static readonly initialState: LeaderboardState = { id: "", entries: [] };
  async addScore(entry: LeaderboardEntry): Promise<LeaderboardEntry[]> {
    await this.mutate(state => {
      // Check if user already has a better score
      const existingIdx = state.entries.findIndex(e => e.userId === entry.userId);
      let newEntries = [...state.entries];
      if (existingIdx !== -1) {
        if (state.entries[existingIdx].timeMs <= entry.timeMs) {
          return state; // Existing score is better or equal
        }
        // Update existing score
        newEntries[existingIdx] = entry;
      } else {
        // Add new score
        newEntries.push(entry);
      }
      // Sort by time (ascending)
      newEntries.sort((a, b) => a.timeMs - b.timeMs);
      // Keep top 100
      if (newEntries.length > 100) {
        newEntries = newEntries.slice(0, 100);
      }
      return { ...state, entries: newEntries };
    });
    return (await this.getState()).entries;
  }
}
// GHOST ENTITY
export class GhostEntity extends IndexedEntity<GhostData> {
  static readonly entityName = "ghost";
  static readonly indexName = "ghosts";
  static readonly initialState: GhostData = {
    id: "",
    telemetry: [],
    vehicleId: "default",
    userId: "",
    timeMs: 0,
    reactionTime: 0
  };
  async saveGhost(data: GhostData): Promise<void> {
    await this.save(data);
  }
}
// Kept for template compatibility
export class ChatBoardEntity extends IndexedEntity<any> {
  static readonly entityName = "chat";
  static readonly indexName = "chats";
  static readonly initialState = { id: "", title: "", messages: [] };
}