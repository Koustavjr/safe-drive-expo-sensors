import { EVENT_COOLDOWN_MS, THRESHOLDS } from "../constants/thresholds";
import { DriveEvent, EventType, SensorSnapshot } from "../types";

export function generateUUID(): string {
    const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%^&*"
    const ID = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
    let Id = "";
    for (let i = 0; i < 10; i++) {
        Id += letters[Math.floor(Math.random() * letters.length)]
    }
    const id = ID + Id;
    return id;
}

export type LastEventMap = Partial<Record<EventType, number>>


function magnitude(x: number, y: number, z: number): number {
    return Math.sqrt(x * x + y * y + z * z)
}


function canFire(type: EventType, lastFired: LastEventMap, now: number): boolean {
    const last = lastFired[type]
    if (!last) return true
    return now - last >= EVENT_COOLDOWN_MS[type]
}

function makeEvent(type: EventType, magnitude: number, timeStamp: number): DriveEvent {
    const id = generateUUID()
    return {
        id,
        type,
        timeStamp,
        magnitude: parseFloat(magnitude.toFixed(3)),
        deduction: THRESHOLDS[type].deduction,
    }

}


export function detectEvent(snapshot: SensorSnapshot, prev: SensorSnapshot | null, lastFired: LastEventMap): { events: DriveEvent[]; updatedLastFired: LastEventMap } {
    const detected: DriveEvent[] = []
    const now = snapshot.ts
    const updated: LastEventMap = { ...lastFired }

    const { userAccel, accelWithGravity, rotationRate } = snapshot

    // harsh brake
    if (userAccel.y < -THRESHOLDS.harsh_brake.value && canFire('harsh_brake', updated, now)) {
        detected.push(makeEvent('harsh_brake', Math.abs(userAccel.y), now))
        updated.harsh_brake = now
    }
    // harsh acceleration
    if (userAccel.y > THRESHOLDS.harsh_acceleration.value && canFire('harsh_acceleration', updated, now)) {
        detected.push(makeEvent('harsh_acceleration', userAccel.y, now))
        updated.harsh_acceleration = now
    }
    //sharp turn
    const yawRate = Math.abs(rotationRate.alpha)

    if (yawRate > THRESHOLDS.aggressive_steering.value && canFire('aggressive_steering', updated, now)) {
        detected.push(makeEvent('aggressive_steering', yawRate, now))
        updated.aggressive_steering = now
    } else if (yawRate > THRESHOLDS.sharp_turn.value && canFire('sharp_turn', updated, now)) {
        detected.push(makeEvent('sharp_turn', yawRate, now))
        updated.sharp_turn = now
    }

    // phone handling -> yaw -z-axis for turn roll -> left or right phone  pitch - forware or backward phone

    const isRoadTurn = rotationRate.alpha >= THRESHOLDS.sharp_turn.value
    const pitchRate = Math.abs(rotationRate.beta)
    const rollRate = Math.abs(rotationRate.gamma)
    const maxTiltRate = Math.max(pitchRate, rollRate)

    if (maxTiltRate >= THRESHOLDS.phone_handling.value && !isRoadTurn && canFire('phone_handling', updated, now)) {
        detected.push(makeEvent('phone_handling', maxTiltRate, now))
        updated.phone_handling = now
    }

    // excessive device handling
    if (prev !== null) {
        const shift = magnitude(
            accelWithGravity.x - prev.accelWithGravity.x,
            accelWithGravity.y - prev.accelWithGravity.y,
            accelWithGravity.z - prev.accelWithGravity.z
        )

        if (shift >= THRESHOLDS.excessive_movement.value && canFire('excessive_movement', updated, now)) {
            detected.push(makeEvent(
                'excessive_movement',
                shift,
                now
            ))
            updated.excessive_movement = now
        }

    }
    return { events: detected, updatedLastFired: updated }
}




