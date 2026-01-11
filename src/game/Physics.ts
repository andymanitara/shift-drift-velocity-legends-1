/**
 * Deterministic Physics Engine for Drag Racing
 *
 * Logic:
 * - RPM driven by throttle (gas)
 * - Speed driven by RPM * Gear Ratio
 * - Shifting changes Gear, drops RPM, maintains Speed (temporarily)
 */
export const PHYSICS_CONSTANTS = {
  MAX_RPM: 9000,
  IDLE_RPM: 1000,
  REDLINE_RPM: 8000,
  PERFECT_WINDOW_MIN: 7500,
  PERFECT_WINDOW_MAX: 8200,
  LAUNCH_WINDOW_MIN: 5000,
  LAUNCH_WINDOW_MAX: 7000,
  GEAR_RATIOS: [3.5, 2.5, 1.8, 1.4, 1.1, 0.9], // 1st to 6th
  FINAL_DRIVE: 3.0,
  WHEEL_CIRCUMFERENCE: 2.0, // meters
  RPM_RISE_RATE: 4000, // RPM per second at full throttle (neutral/clutch)
  RPM_FALL_RATE: 3000, // RPM per second when off throttle
  DRAG_COEFFICIENT: 0.3,
  MASS: 1500, // kg
  SHIFT_DELAY_MS: 200, // Time it takes to shift
  TRACK_LENGTH: 402, // 1/4 mile in meters
};
export interface FeedbackEvent {
  id: number;
  text: string;
  type: 'positive' | 'negative' | 'neutral';
}
export interface PhysicsState {
  rpm: number;
  speed: number; // m/s
  gear: number; // 1-6
  distance: number; // meters
  isShifting: boolean;
  shiftStartTime: number;
  throttle: boolean;
  finished: boolean;
  startTime: number; // Player's launch time (when they start moving)
  raceStartTime: number; // Global race start time (Green Light)
  finishTime: number;
  perfectShifts: number;
  badShifts: number;
  redlineDuration: number;
  blownEngine: boolean;
  // New fields for Launch & Feedback
  launchQuality: 'PERFECT' | 'GOOD' | 'WHEELSPIN' | 'BOG' | null;
  feedback: FeedbackEvent | null;
  gripModifier: number;
  // New field for Streak
  currentStreak: number;
  // New field for Visuals
  isSkidding: boolean;
}
export interface PhysicsModifiers {
  gearWindowScale: number; // 1.0 = normal, <1.0 = harder
}
export class PhysicsEngine {
  state: PhysicsState;
  modifiers: PhysicsModifiers;
  private feedbackCounter = 0;
  constructor() {
    this.state = this.getInitialState();
    this.modifiers = { gearWindowScale: 1.0 };
  }
  getInitialState(): PhysicsState {
    return {
      rpm: PHYSICS_CONSTANTS.IDLE_RPM,
      speed: 0,
      gear: 0, // 0 = Neutral/Launch Mode
      distance: 0,
      isShifting: false,
      shiftStartTime: 0,
      throttle: false,
      finished: false,
      startTime: 0,
      raceStartTime: 0,
      finishTime: 0,
      perfectShifts: 0,
      badShifts: 0,
      redlineDuration: 0,
      blownEngine: false,
      launchQuality: null,
      feedback: null,
      gripModifier: 1.0,
      currentStreak: 0,
      isSkidding: false,
    };
  }
  reset() {
    this.state = this.getInitialState();
    this.feedbackCounter = 0;
  }
  setModifiers(mods: Partial<PhysicsModifiers>) {
    this.modifiers = { ...this.modifiers, ...mods };
  }
  setThrottle(isPressed: boolean) {
    if (this.state.blownEngine) return; // No input allowed if blown
    this.state.throttle = isPressed;
  }
  private addFeedback(text: string, type: 'positive' | 'negative' | 'neutral') {
    this.feedbackCounter++;
    this.state.feedback = {
      id: this.feedbackCounter,
      text,
      type
    };
  }
  shift() {
    if (this.state.finished || this.state.isShifting || this.state.blownEngine) return;
    const now = performance.now();
    // Calculate dynamic window based on modifiers
    const baseCenter = (PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN + PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX) / 2;
    const baseWidth = PHYSICS_CONSTANTS.PERFECT_WINDOW_MAX - PHYSICS_CONSTANTS.PERFECT_WINDOW_MIN;
    const scaledWidth = baseWidth * this.modifiers.gearWindowScale;
    const minRPM = baseCenter - (scaledWidth / 2);
    const maxRPM = baseCenter + (scaledWidth / 2);
    // Check shift quality
    if (this.state.rpm >= minRPM && this.state.rpm <= maxRPM) {
      this.state.perfectShifts++;
      this.state.currentStreak++;
      // Apply Speed Boost for Perfect Shift
      // Base boost + bonus for streak
      const boost = 2.0 + (this.state.currentStreak * 1.0);
      this.state.speed += boost;
      const text = this.state.currentStreak > 1
        ? `PERFECT CHAIN x${this.state.currentStreak}`
        : "PERFECT SHIFT";
      this.addFeedback(text, "positive");
    } else if (this.state.gear > 0) {
      this.state.badShifts++;
      this.state.currentStreak = 0; // Reset streak
      if (this.state.rpm < minRPM) {
        this.addFeedback("EARLY SHIFT", "neutral");
      } else {
        this.addFeedback("LATE SHIFT", "negative");
      }
    }
    // Start shift sequence
    this.state.isShifting = true;
    this.state.shiftStartTime = now;
    // Actually change gear immediately for MVP, but lock RPM logic
    if (this.state.gear < PHYSICS_CONSTANTS.GEAR_RATIOS.length) {
      this.state.gear++;
    }
  }
  update(dt: number, launchEnabled: boolean = true) {
    if (this.state.finished) return;
    const now = performance.now();
    // Handle Start & Launch Quality
    if (launchEnabled && this.state.startTime === 0 && this.state.throttle && this.state.gear === 0) {
      this.state.startTime = now;
      this.state.gear = 1; // Auto engage 1st on launch
      // Calculate Launch Quality
      const rpm = this.state.rpm;
      if (rpm >= PHYSICS_CONSTANTS.LAUNCH_WINDOW_MIN && rpm <= PHYSICS_CONSTANTS.LAUNCH_WINDOW_MAX) {
        this.state.launchQuality = 'PERFECT';
        this.state.gripModifier = 1.2; // Boost
        this.addFeedback("PERFECT LAUNCH", "positive");
      } else if (rpm > PHYSICS_CONSTANTS.LAUNCH_WINDOW_MAX) {
        this.state.launchQuality = 'WHEELSPIN';
        this.state.gripModifier = 0.5; // Penalty
        this.addFeedback("WHEELSPIN", "negative");
      } else if (rpm < 4000) {
        this.state.launchQuality = 'BOG';
        this.state.gripModifier = 0.8; // Penalty
        this.addFeedback("BOGGED", "neutral");
      } else {
        this.state.launchQuality = 'GOOD';
        this.state.gripModifier = 1.0;
        this.addFeedback("GOOD LAUNCH", "positive");
      }
    }
    // Decay Grip Modifier back to 1.0
    if (this.state.gripModifier !== 1.0) {
      const decayRate = 0.5 * dt; // Adjust speed of recovery
      if (this.state.gripModifier > 1.0) {
        this.state.gripModifier = Math.max(1.0, this.state.gripModifier - decayRate);
      } else {
        this.state.gripModifier = Math.min(1.0, this.state.gripModifier + decayRate);
      }
    }
    // Update Skidding State
    // Skidding happens if grip is compromised significantly
    if (this.state.gripModifier < 0.95) {
        this.state.isSkidding = true;
    } else {
        this.state.isSkidding = false;
    }
    // --- REDLINE ABUSE CHECK ---
    if (this.state.rpm >= PHYSICS_CONSTANTS.REDLINE_RPM) {
      this.state.redlineDuration += dt;
    }
    // If cumulative redline time exceeds 3 seconds, blow the engine
    if (this.state.redlineDuration > 3.0) {
      this.state.blownEngine = true;
      this.state.finished = true;
      this.state.speed = 0; // Instant stop
      this.state.throttle = false;
      this.state.finishTime = Infinity; // DNF
      this.addFeedback("ENGINE BLOWN", "negative");
      return;
    }
    // Handle Shifting Delay
    if (this.state.isShifting) {
      if (now - this.state.shiftStartTime > PHYSICS_CONSTANTS.SHIFT_DELAY_MS) {
        this.state.isShifting = false;
        // Drop RPM to match speed in new gear
        const ratio = PHYSICS_CONSTANTS.GEAR_RATIOS[this.state.gear - 1];
        // Safety check for ratio
        const safeRatio = ratio || 1;
        const targetRPM = (this.state.speed * 60 * safeRatio * PHYSICS_CONSTANTS.FINAL_DRIVE) / PHYSICS_CONSTANTS.WHEEL_CIRCUMFERENCE;
        this.state.rpm = Math.max(PHYSICS_CONSTANTS.IDLE_RPM, targetRPM);
      } else {
        // During shift, RPM drops
        this.state.rpm -= (PHYSICS_CONSTANTS.RPM_FALL_RATE * dt);
        if (this.state.rpm < PHYSICS_CONSTANTS.IDLE_RPM) this.state.rpm = PHYSICS_CONSTANTS.IDLE_RPM;
        // Speed coasts (drag applies) - Time-based decay
        this.state.speed *= Math.pow(0.94, dt);
        this.state.distance += this.state.speed * dt;
        return; // Skip normal drive logic
      }
    }
    // Drive Logic
    const currentRatio = PHYSICS_CONSTANTS.GEAR_RATIOS[this.state.gear - 1] || 0;
    if (this.state.throttle) {
      // RPM Rise
      const loadFactor = (this.state.gear * 0.5); // Higher gear = slower RPM rise
      const rise = (PHYSICS_CONSTANTS.RPM_RISE_RATE / Math.max(1, loadFactor)) * dt;
      this.state.rpm += rise;
    } else {
      // RPM Fall
      this.state.rpm -= (PHYSICS_CONSTANTS.RPM_FALL_RATE * dt);
    }
    // Clamp RPM
    if (this.state.rpm > PHYSICS_CONSTANTS.MAX_RPM) this.state.rpm = PHYSICS_CONSTANTS.MAX_RPM;
    if (this.state.rpm < PHYSICS_CONSTANTS.IDLE_RPM) this.state.rpm = PHYSICS_CONSTANTS.IDLE_RPM;
    // Calculate Speed from RPM (Clutch locked assumption)
    if (this.state.gear > 0 && currentRatio > 0) {
      const theoreticalSpeed = (this.state.rpm * PHYSICS_CONSTANTS.WHEEL_CIRCUMFERENCE) /
                               (60 * currentRatio * PHYSICS_CONSTANTS.FINAL_DRIVE);
      // Lag speed behind theoretical to simulate inertia
      // Apply gripModifier to the inertia factor (traction affects how fast we can apply power)
      const inertiaFactor = (1 - Math.exp(-2.0 * dt)) * this.state.gripModifier;
      this.state.speed = this.state.speed + (theoreticalSpeed - this.state.speed) * inertiaFactor;
    }
    // Update Distance
    this.state.distance += this.state.speed * dt;
    // Check Finish
    if (this.state.distance >= PHYSICS_CONSTANTS.TRACK_LENGTH) {
      this.state.finished = true;
      this.state.finishTime = now - this.state.startTime;
    }
  }
  getSnapshot(): PhysicsState {
    return { ...this.state };
  }
}