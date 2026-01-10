import { Hono } from "hono";
import type { Env } from './core-utils';
import { UserEntity, LeaderboardEntity, GhostEntity } from "./entities";
import { ok, bad, notFound, isStr } from './core-utils';
import type { RaceSubmission, LeaderboardEntry, GhostData } from "@shared/types";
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
      unlockedCars: ['default']
    });
    return ok(c, user);
  });
  // GET USER
  app.get('/api/users/:id', async (c) => {
    const id = c.req.param('id');
    const userEntity = new UserEntity(c.env, id);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    return ok(c, await userEntity.getState());
  });
  // SUBMIT RACE
  app.post('/api/race/submit', async (c) => {
    const body = await c.req.json() as RaceSubmission;
    // Basic Validation
    if (!body.userId || !body.timeMs || !body.telemetry) {
      return bad(c, 'Invalid submission data');
    }
    // 1. Update User Stats
    const userEntity = new UserEntity(c.env, body.userId);
    if (!await userEntity.exists()) return notFound(c, 'User not found');
    const updatedUser = await userEntity.updateStats(body);
    // 2. Save Ghost
    const ghostId = crypto.randomUUID();
    const ghostEntity = new GhostEntity(c.env, ghostId);
    await ghostEntity.saveGhost({
      id: ghostId,
      telemetry: body.telemetry,
      vehicleId: 'default', // Future: get from submission
      userId: body.userId,
      timeMs: body.timeMs
    });
    // 3. Update Leaderboard (Global Daily)
    // In a real app, we'd generate ID based on date: `daily-${new Date().toISOString().split('T')[0]}`
    const leaderboardId = 'global-daily'; 
    const lbEntity = new LeaderboardEntity(c.env, leaderboardId);
    const entry: LeaderboardEntry = {
      userId: body.userId,
      username: updatedUser.name,
      timeMs: body.timeMs,
      date: Date.now(),
      ghostId: ghostId
    };
    await lbEntity.addScore(entry);
    return ok(c, { user: updatedUser, ghostId });
  });
  // GET LEADERBOARD
  app.get('/api/leaderboard', async (c) => {
    const leaderboardId = 'global-daily';
    const lbEntity = new LeaderboardEntity(c.env, leaderboardId);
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