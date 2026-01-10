import type { RunTelemetry, TelemetryPoint } from '@shared/types';
/**
 * Calculates the interpolated state of a ghost vehicle at a specific time.
 * Uses binary search for efficient segment lookup and linear interpolation.
 */
export function getGhostStateAtTime(telemetry: RunTelemetry | null | undefined, timeMs: number): TelemetryPoint {
  // Default fallback state
  const defaultState: TelemetryPoint = { t: 0, rpm: 0, speed: 0, gear: 0, d: 0 };
  if (!telemetry || telemetry.length === 0) {
    return defaultState;
  }
  // Case 1: Before start
  if (timeMs <= telemetry[0].t) {
    return telemetry[0];
  }
  // Case 2: After end
  const last = telemetry[telemetry.length - 1];
  if (timeMs >= last.t) {
    return last;
  }
  // Case 3: Within range - Binary Search for the segment
  let low = 0;
  let high = telemetry.length - 1;
  let idx = 0;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (telemetry[mid].t < timeMs) {
      idx = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  // telemetry[idx] is the point <= timeMs
  // telemetry[idx+1] is the point > timeMs (should exist because of Case 2)
  const p0 = telemetry[idx];
  const p1 = telemetry[idx + 1];
  if (!p1) return p0; // Should not happen given checks above
  // Linear Interpolation
  const ratio = (timeMs - p0.t) / (p1.t - p0.t);
  return {
    t: timeMs,
    rpm: p0.rpm + (p1.rpm - p0.rpm) * ratio,
    speed: p0.speed + (p1.speed - p0.speed) * ratio,
    gear: p0.gear, // Discrete value, use previous
    d: p0.d + (p1.d - p0.d) * ratio
  };
}