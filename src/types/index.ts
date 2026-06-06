export type EventType = 'harsh_brake' | 'harsh_acceleration' | 'sharp_turn' | 'aggressive_steering' | 'excessive_movement' | `phone_handling`;

export type safetyRating = 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Dangerous';

export interface DriveEvent {
    id: string;
    type: EventType;
    timeStamp: number;
    magnitude: number;
    deduction: number;
}


export interface SensorSnapshot {
    ts: number;
    accel: { x: number; y: number; z: number };
    gyro: { x: number; y: number; z: number }
    userAccel: { x: number; y: number; z: number } // devicemotion without including gravity value
    accelWithGravity: { x: number; y: number; z: number } // devicemotion with including gravity value
    rotation: { alpha: number; beta: number; gamma: number } // measures position
    rotationRate: { alpha: number; beta: number; gamma: number } // measures the speed of movement
    mag?: { x: number; y: number; z: number }

}

export interface DriveSession {
    id: string;
    startTime: number;
    endTime?: number;
    events: DriveEvent[];
    score: number;
    rating: safetyRating;
    snapShots: SensorSnapshot[];
    durationMs: number;
}