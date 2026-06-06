import { EventType } from '../types';

export const SENSOR_INTERVAL_MS = 100; // 10 Hz

// ─── Units reference ────────────────────────────────────────────────────────
// userAccel (d.acceleration)          → m/s²   (gravity removed)
// accelWithGravity                    → m/s²   (gravity included)
// gyro                                → rad/s  (raw gyroscope)
// rotationRate.alpha                  → deg/s  (yaw  — turning left/right)
// rotationRate.beta                   → deg/s  (pitch — tilting front/back)
// rotationRate.gamma                  → deg/s  (roll  — tilting left/right)
// rotation.alpha/beta/gamma           → degrees (absolute orientation angles)
// Accelerometer (raw)                 → g-force (1g = 9.81 m/s²)
// ────────────────────────────────────────────────────────────────────────────

export const THRESHOLDS: Record<EventType, { value: number; deduction: number; unit: string; description: string }> = {

    harsh_brake: {
        value: 7.5,           // m/s² on userAccel.y (negative direction)
        deduction: 5,
        unit: 'm/s²',
        description: 'userAccel.y < -7.5 m/s². Typical panic stop is 8–10 m/s². Normal braking stays under 4 m/s².',
    },

    harsh_acceleration: {
        value: 7.5,           // m/s² on userAccel.y (positive direction)
        deduction: 5,
        unit: 'm/s²',
        description: 'userAccel.y > 7.5 m/s². Hard launch from standstill. Normal acceleration under 3 m/s².',
    },

    sharp_turn: {
        value: 20,            // deg/s on rotationRate.alpha (yaw rate)
        deduction: 3,
        unit: 'deg/s',
        description: 'rotationRate.alpha > 20 deg/s. Noticeable hard turn. Normal lane changes stay under 10 deg/s.',
    },

    aggressive_steering: {
        value: 45,            // deg/s on rotationRate.alpha (yaw rate)
        deduction: 4,
        unit: 'deg/s',
        description: 'rotationRate.alpha > 45 deg/s. Swerve or emergency manoeuvre. Supersedes sharp_turn when firing.',
    },

    excessive_movement: {
        value: 3.0,           // m/s² delta magnitude on accelWithGravity between ticks
        deduction: 2,
        unit: 'm/s² (delta)',
        description: 'accelWithGravity vector shift > 3.0 m/s² between two 100ms ticks. Phone sliding or bouncing in cabin.',
    },

    phone_handling: {
        value: 60,            // deg/s on max(rotationRate.beta, rotationRate.gamma)
        deduction: 10,
        unit: 'deg/s',
        description: 'Pitch or roll rate > 60 deg/s while yaw rate < 20 deg/s (not a road turn). Phone being picked up or repositioned.',
    },
};

// ─── Cooldowns ──────────────────────────────────────────────────────────────
// Prevents the same event firing repeatedly within one manoeuvre.
// e.g. a 2-second hard brake should register as ONE event, not 20.

export const EVENT_COOLDOWN_MS: Record<EventType, number> = {
    harsh_brake: 1500,  // braking event lasts ~1–2s
    harsh_acceleration: 1500,  // same
    sharp_turn: 1000,  // turn lasts ~1s
    aggressive_steering: 800,  // swerve is shorter but more intense
    excessive_movement: 2000,  // phone bouncing is sustained
    phone_handling: 3000,  // once flagged, wait 3s before re-flagging
};

// ─── Score ──────────────────────────────────────────────────────────────────

export const SCORE_CEILING = 100;
export const SCORE_FLOOR = 0;

// ─── README reference table ─────────────────────────────────────────────────
//
// Event                │ Sensor field            │ Threshold │ Unit    │ Deduction │ Cooldown
// ─────────────────────┼─────────────────────────┼───────────┼─────────┼───────────┼─────────
// Harsh brake          │ userAccel.y (neg)        │ -7.5      │ m/s²    │ -5 pts    │ 1500ms
// Harsh acceleration   │ userAccel.y (pos)        │ +7.5      │ m/s²    │ -5 pts    │ 1500ms
// Sharp turn           │ rotationRate.alpha       │ 20        │ deg/s   │ -3 pts    │ 1000ms
// Aggressive steering  │ rotationRate.alpha       │ 45        │ deg/s   │ -4 pts    │  800ms
// Excessive movement   │ accelWithGravity (delta) │ 3.0       │ m/s²    │ -2 pts    │ 2000ms
// Phone handling       │ rotationRate.beta/gamma  │ 60        │ deg/s   │ -10 pts   │ 3000ms
//   (guard: yaw rate must be < 20 deg/s — not a real road turn)