import { create } from 'zustand';
import { api } from '@/lib/api-client';
import type { UserProfile, LeaderboardEntry, RaceSubmission, DailyChallengeConfig } from '@shared/types';
import { toast } from 'sonner';
interface UserStore {
  user: UserProfile | null;
  viewedProfile: UserProfile | null;
  leaderboard: LeaderboardEntry[];
  dailyConfig: DailyChallengeConfig | null;
  isLoading: boolean;
  error: string | null;
  // Actions
  initAuth: () => Promise<void>;
  submitRace: (submission: RaceSubmission) => Promise<string | null>;
  fetchLeaderboard: (id: string) => Promise<void>;
  fetchDailyConfig: () => Promise<void>;
  fetchUserProfile: (id: string) => Promise<void>;
  clearViewedProfile: () => void;
  updateProfile: (name: string) => Promise<void>;
  equipCar: (carId: string) => Promise<void>;
}
// Helper to ensure user object has all required fields (handles legacy data)
const sanitizeUser = (user: UserProfile): UserProfile => {
  if (!user) return user;
  return {
    ...user,
    trophies: Array.isArray(user.trophies) ? user.trophies : [],
    unlockedCars: Array.isArray(user.unlockedCars) ? user.unlockedCars : ['default'],
    houseTier: typeof user.houseTier === 'number' ? user.houseTier : 1,
    tutorialCompleted: typeof user.tutorialCompleted === 'boolean' ? user.tutorialCompleted : false,
    currency: typeof user.currency === 'number' ? user.currency : 0,
    totalRaces: typeof user.totalRaces === 'number' ? user.totalRaces : 0,
    bestTime: typeof user.bestTime === 'number' ? user.bestTime : Infinity,
    bestGhostId: user.bestGhostId || undefined,
  };
};
export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  viewedProfile: null,
  leaderboard: [],
  dailyConfig: null,
  isLoading: false,
  error: null,
  initAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const storedId = localStorage.getItem('vl_user_id');
      if (storedId) {
        try {
          const user = await api<UserProfile>(`/api/users/${storedId}`);
          set({ user: sanitizeUser(user), isLoading: false });
          return;
        } catch (e) {
          console.warn('Failed to fetch stored user, creating new one');
        }
      }
      const newUser = await api<UserProfile>('/api/auth/guest', { method: 'POST' });
      localStorage.setItem('vl_user_id', newUser.id);
      set({ user: sanitizeUser(newUser), isLoading: false });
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
      set({ user: sanitizeUser(res.user), isLoading: false });
      return res.ghostId;
    } catch (err) {
      let errorMessage = 'Failed to submit race';
      if (err instanceof Response) {
        try {
          const data = await err.json();
          if (data?.message) errorMessage = data.message;
        } catch { /* ignore */ }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      console.error('Submission failed:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      return null;
    }
  },
  fetchLeaderboard: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const leaderboard = await api<LeaderboardEntry[]>(`/api/leaderboard/${id}`);
      set({ leaderboard, isLoading: false });
    } catch (err) {
      console.error('Leaderboard fetch failed:', err);
      set({ error: 'Failed to load leaderboard', isLoading: false });
    }
  },
  fetchDailyConfig: async () => {
    try {
      const config = await api<DailyChallengeConfig>('/api/daily-challenge');
      set({ dailyConfig: config });
    } catch (err) {
      console.error('Daily config fetch failed:', err);
    }
  },
  fetchUserProfile: async (id) => {
    set({ isLoading: true });
    try {
      const profile = await api<UserProfile>(`/api/users/${id}`);
      set({ viewedProfile: sanitizeUser(profile), isLoading: false });
    } catch (err) {
      console.error('Profile fetch failed:', err);
      set({ error: 'Failed to load profile', isLoading: false });
    }
  },
  clearViewedProfile: () => set({ viewedProfile: null }),
  updateProfile: async (name) => {
    const currentUser = get().user;
    if (!currentUser) return;
    set({ isLoading: true });
    try {
      const updated = await api<UserProfile>(`/api/users/${currentUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name })
      });
      set({ user: sanitizeUser(updated), isLoading: false });
    } catch (err) {
      console.error('Update profile failed:', err);
      set({ error: 'Failed to update profile', isLoading: false });
    }
  },
  equipCar: async (carId) => {
    const currentUser = get().user;
    if (!currentUser) return;
    set({ isLoading: true });
    try {
      const updated = await api<UserProfile>(`/api/users/${currentUser.id}/equip`, {
        method: 'POST',
        body: JSON.stringify({ carId })
      });
      set({ user: sanitizeUser(updated), isLoading: false });
      toast.success("Car equipped!");
    } catch (err) {
      console.error('Equip car failed:', err);
      set({ error: 'Failed to equip car', isLoading: false });
      toast.error("Failed to equip car");
    }
  }
}));