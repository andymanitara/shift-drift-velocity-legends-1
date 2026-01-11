export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
// Trophies & Achievements
export interface Trophy {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji or icon name
  condition: string; // description of how to get it
  dateEarned?: number;
}
// User Profile
export interface User {
  id: string;
  name: string;
}
export interface UserProfile extends User {
  bestTime: number; // Infinity if no run yet
  totalRaces: number;
  currency: number;
  unlockedCars: string[];
  equippedCarId?: string; // New field for cosmetic progression
  bestGhostId?: string; // ID of the ghost for the personal best run
  trophies: Trophy[];
  houseTier: number; // 1 = Starter, 2 = Upgraded, 3 = Elite
  dailyRank?: number;
  weeklyRank?: number;
  tutorialCompleted: boolean;
}
// Telemetry for Ghost Replays
export interface TelemetryPoint {
  t: number; // timestamp relative to start
  rpm: number;
  speed: number;
  gear: number;
  d: number; // distance
}
export type RunTelemetry = TelemetryPoint[];
// Race Submission Payload
export interface RaceSubmission {
  userId: string;
  timeMs: number;
  grade: 'S' | 'A' | 'B' | 'C' | null;
  telemetry: RunTelemetry;
  stats: {
    perfectShifts: number;
    badShifts: number;
    maxSpeed: number;
  };
  mode?: 'QUICK' | 'DAILY' | 'RANKED' | 'TUTORIAL';
  reactionTime?: number; // Time between Green Light and Launch
}
// Leaderboard
export interface LeaderboardEntry {
  userId: string;
  username: string;
  timeMs: number;
  date: number; // epoch
  ghostId?: string;
  rank?: number; // Populated on retrieval
  trophyCount?: number;
  reactionTime?: number;
}
// Ghost Data Storage
export interface GhostData {
  id: string;
  telemetry: RunTelemetry;
  vehicleId: string;
  userId: string;
  timeMs: number;
  mode?: string;
  reactionTime?: number;
}
// Daily Challenge Configuration
export interface DailyChallengeConfig {
  date: string; // YYYY-MM-DD
  seed: number;
  weather: 'CLEAR' | 'RAIN' | 'NEON_STORM';
  gearWindowMod: number; // 1.0 = normal, 0.8 = tighter
  leaderboardId: string;
}
// Minimal real-world chat example types (kept for backward compatibility if needed)
export interface Chat {
  id: string;
  title: string;
}
export interface ChatMessage {
  id: string;
  chatId: string;
  userId: string;
  text: string;
  ts: number;
}