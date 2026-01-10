export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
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
    maxSpeed: number;
  };
}
// Leaderboard
export interface LeaderboardEntry {
  userId: string;
  username: string;
  timeMs: number;
  date: number; // epoch
  ghostId?: string;
  rank?: number; // Populated on retrieval
}
// Ghost Data Storage
export interface GhostData {
  id: string;
  telemetry: RunTelemetry;
  vehicleId: string;
  userId: string;
  timeMs: number;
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