import { create } from 'zustand';
import { api } from '@/lib/api-client';
import type { UserProfile, LeaderboardEntry, RaceSubmission } from '@shared/types';
interface UserStore {
  user: UserProfile | null;
  leaderboard: LeaderboardEntry[];
  isLoading: boolean;
  error: string | null;
  // Actions
  initAuth: () => Promise<void>;
  submitRace: (submission: RaceSubmission) => Promise<void>;
  fetchLeaderboard: () => Promise<void>;
}
export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  leaderboard: [],
  isLoading: false,
  error: null,
  initAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const storedId = localStorage.getItem('vl_user_id');
      if (storedId) {
        // Fetch existing
        try {
          const user = await api<UserProfile>(`/api/users/${storedId}`);
          set({ user, isLoading: false });
          return;
        } catch (e) {
          // If fetch fails (e.g. wiped DB), fall through to create new
          console.warn('Failed to fetch stored user, creating new one');
        }
      }
      // Create new guest
      const newUser = await api<UserProfile>('/api/auth/guest', { method: 'POST' });
      localStorage.setItem('vl_user_id', newUser.id);
      set({ user: newUser, isLoading: false });
    } catch (err) {
      console.error('Auth failed:', err);
      set({ error: 'Authentication failed', isLoading: false });
    }
  },
  submitRace: async (submission) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api<{ user: UserProfile, ghostId: string }>('/api/race/submit', {
        method: 'POST',
        body: JSON.stringify(submission)
      });
      set({ user: res.user, isLoading: false });
    } catch (err) {
      console.error('Submission failed:', err);
      set({ error: 'Failed to submit race', isLoading: false });
    }
  },
  fetchLeaderboard: async () => {
    set({ isLoading: true, error: null });
    try {
      const leaderboard = await api<LeaderboardEntry[]>('/api/leaderboard');
      set({ leaderboard, isLoading: false });
    } catch (err) {
      console.error('Leaderboard fetch failed:', err);
      set({ error: 'Failed to load leaderboard', isLoading: false });
    }
  }
}));