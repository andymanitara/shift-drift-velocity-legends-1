import { Hono } from "hono";
import type { Env } from './core-utils';
import { UserEntity, LeaderboardEntity, GhostEntity } from "./entities";
import { ok, bad, notFound, isStr } from './core-utils';
import type { RaceSubmission, LeaderboardEntry, GhostData, DailyChallengeConfig } from "@shared/types";
export function userRoutes(app: Hono<{ Bindings: Env }>) {
  // AUTH: Guest Login
  app.post('/api/auth/guest', async (c) => {
    const id = crypto.randomUUID();
    const name = `Racer-${id.slice(0, 4).toUpperCase()}`;
    const user = await UserEntity.create(c.env, {
      id,
      name,
      bestTime: Infinity,
      totalRaces: 0,
      currency: 0,
      unlockedCars: ['default'],
      equippedCarId: 'default',
      trophies: [],
      houseTier: 1,
      tutorialCompleted: false
    });
    return ok(c, user);
  });
  // GET USER PROFILE
  app.get('/api/users/:id', async (c) => {
    const id = c.req.param('id');
    const userEntity = new UserEntity(c.env, id);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    return ok(c, await userEntity.getState());
  });
  // UPDATE USER PROFILE
  app.patch('/api/users/:id', async (c) => {
    const id = c.req.param('id');
    const { name } = await c.req.json<{ name: string }>();
    if (!name || name.length < 3 || name.length > 12) {
      return bad(c, 'Name must be between 3 and 12 characters');
    }
    const userEntity = new UserEntity(c.env, id);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    const updated = await userEntity.updateProfile(name);
    return ok(c, updated);
  });
  // EQUIP CAR
  app.post('/api/users/:id/equip', async (c) => {
    const id = c.req.param('id');
    const { carId } = await c.req.json<{ carId: string }>();
    if (!carId) return bad(c, 'Car ID required');
    const userEntity = new UserEntity(c.env, id);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    try {
      const updated = await userEntity.equipCar(carId);
      return ok(c, updated);
    } catch (e) {
      return bad(c, e instanceof Error ? e.message : 'Failed to equip car');
    }
  });
  // GET DAILY CHALLENGE CONFIG
  app.get('/api/daily-challenge', async (c) => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
    // Deterministic seed from date string
    let seed = 0;
    for (let i = 0; i < dateStr.length; i++) {
      seed = ((seed << 5) - seed) + dateStr.charCodeAt(i);
      seed |= 0;
    }
    const config: DailyChallengeConfig = {
      date: dateStr,
      seed: Math.abs(seed),
      weather: seed % 3 === 0 ? 'RAIN' : (seed % 5 === 0 ? 'NEON_STORM' : 'CLEAR'),
      gearWindowMod: seed % 2 === 0 ? 0.9 : 1.0,
      leaderboardId: `daily-${dateStr}`
    };
    return ok(c, config);
  });
  // SUBMIT RACE
  app.post('/api/race/submit', async (c) => {
    const body = await c.req.json() as RaceSubmission;
    // Basic Validation
    if (!body.userId || !body.timeMs || !body.telemetry) {
      return bad(c, 'Invalid submission data');
    }
    const userEntity = new UserEntity(c.env, body.userId);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    // --- TUTORIAL MODE HANDLING ---
    if (body.mode === 'TUTORIAL') {
      // Skip anti-cheat and leaderboards for tutorial
      const updatedUser = await userEntity.updateStats(body);
      return ok(c, { user: updatedUser, ghostId: null });
    }
    // --- ANTI-CHEAT VALIDATION (Competitive Modes) ---
    if (body.timeMs < 4000) {
        return bad(c, 'Validation failed: Time impossible');
    }
    if (!Array.isArray(body.telemetry) || body.telemetry.length === 0) {
        return bad(c, 'Validation failed: No telemetry');
    }
    const lastPoint = body.telemetry[body.telemetry.length - 1];
    if (lastPoint.d < 400) {
        return bad(c, 'Validation failed: Did not finish track');
    }
    if (Math.abs(body.timeMs - lastPoint.t) > 1000) {
        return bad(c, 'Validation failed: Timestamp mismatch');
    }
    // 1. Update User Stats
    const updatedUser = await userEntity.updateStats(body);
    // 2. Save Ghost
    const ghostId = crypto.randomUUID();
    const ghostEntity = new GhostEntity(c.env, ghostId);
    await ghostEntity.saveGhost({
      id: ghostId,
      telemetry: body.telemetry,
      vehicleId: updatedUser.equippedCarId || 'default',
      userId: body.userId,
      timeMs: body.timeMs,
      mode: body.mode || 'QUICK'
    });
    // 3. Update Leaderboard
    // Determine which leaderboard to update
    let leaderboardId = 'global-alltime';
    if (body.mode === 'DAILY') {
      const dateStr = new Date().toISOString().split('T')[0];
      leaderboardId = `daily-${dateStr}`;
    } else if (body.mode === 'RANKED') {
      // Could be weekly
      leaderboardId = 'global-weekly';
    }
    const lbEntity = new LeaderboardEntity(c.env, leaderboardId);
    const entry: LeaderboardEntry = {
      userId: body.userId,
      username: updatedUser.name,
      timeMs: body.timeMs,
      date: Date.now(),
      ghostId: ghostId,
      trophyCount: updatedUser.trophies.length
    };
    await lbEntity.addScore(entry);
    return ok(c, { user: updatedUser, ghostId });
  });
  // GET LEADERBOARD
  app.get('/api/leaderboard/:id', async (c) => {
    const id = c.req.param('id');
    const lbEntity = new LeaderboardEntity(c.env, id);
    const state = await lbEntity.getState();
    // Add rank index
    const ranked = state.entries.map((e, i) => ({ ...e, rank: i + 1 }));
    return ok(c, ranked);
  });
  // GET GHOST
  app.get('/api/ghost/:id', async (c) => {
    const id = c.req.param('id');
    const ghostEntity = new GhostEntity(c.env, id);
    if (!await ghostEntity.exists()) return notFound(c, 'Ghost not found');
    return ok(c, await ghostEntity.getState());
  });
}