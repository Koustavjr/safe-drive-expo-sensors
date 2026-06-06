import { EventType } from '../types';

export const EVENT_LABELS: Record<EventType, { short: string; full: string }> = {
    harsh_brake: { short: 'Hard brake', full: 'Harsh braking' },
    harsh_acceleration: { short: 'Hard accel', full: 'Harsh acceleration' },
    sharp_turn: { short: 'Sharp turn', full: 'Sharp turn' },
    aggressive_steering: { short: 'Aggressive', full: 'Aggressive steering' },
    excessive_movement: { short: 'Movement', full: 'Excessive device movement' },
    phone_handling: { short: 'Phone use', full: 'Possible phone handling' },
};