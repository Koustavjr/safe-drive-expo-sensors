import { SensorSnapshot } from "@/types";
import { Accelerometer, DeviceMotion, Gyroscope, Magnetometer } from "expo-sensors";
import { useCallback, useEffect, useRef } from "react";
import { SENSOR_INTERVAL_MS } from "../constants/thresholds";

type SensorCallback = (snapshot: SensorSnapshot) => void


export function useSensorHub(onSnapshot: SensorCallback, active: boolean) {
    const accel = useRef({ x: 0, y: 0, z: 0 });
    const gyro = useRef({ x: 0, y: 0, z: 0 });
    const userAccel = useRef({ x: 0, y: 0, z: 0 });
    const accelWithGravity = useRef({ x: 0, y: 0, z: 0 });
    const rotation = useRef({ alpha: 0, beta: 0, gamma: 0 });
    const rotationRate = useRef({ alpha: 0, beta: 0, gamma: 0 });
    const mag = useRef<{ x: number; y: number; z: number } | undefined>(undefined);

    // Ref to always hold the LATEST onSnapshot function.
    // Needed because setInterval creates a closure — without this ref,
    // the interval would forever call the stale version from the first render.

    const onSnapshotRef = useRef(onSnapshot)

    // Keep the ref in sync whenever the parent passes a new onSnapshot function.

    useEffect(() => {
        onSnapshotRef.current = onSnapshot
    }, [onSnapshot])

    // Ref to store the interval ID so we can clear it later from anywhere
    // without causing re-renders (useState would re-render on every start/stop).

    const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

    // Starts the sensor polling loop.
    // useCallback with empty deps ensures this function reference never changes,
    // so it won't accidentally re-trigger effects that depend on it.

    const startTick = useCallback(() => {

        tickRef.current = setInterval(() => {
            const snapshot: SensorSnapshot = {
                ts: Date.now(),
                accel: { ...accel.current },
                gyro: { ...gyro.current },
                userAccel: { ...userAccel.current },
                accelWithGravity: { ...accelWithGravity.current },
                rotation: { ...rotation.current },
                rotationRate: { ...rotationRate.current },
                mag: mag.current ? { ...mag.current } : undefined,
            };
            // Call the LATEST version of the callback with the snapshot.
            // .current ensures we never call a stale function from a previous render.
            onSnapshotRef.current(snapshot)
        }, SENSOR_INTERVAL_MS)

    }, [])

    // Stops the polling loop and clears the interval reference.
    // Safe to call even if the interval isn't running.

    const stopTick = useCallback(() => {
        if (tickRef.current) {
            clearInterval(tickRef.current)
            tickRef.current = null
        }
    }, [])

    useEffect(() => {
        if (!active) {
            stopTick()
            return;
        }
        Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS)
        Gyroscope.setUpdateInterval(SENSOR_INTERVAL_MS)
        DeviceMotion.setUpdateInterval(SENSOR_INTERVAL_MS)
        Magnetometer.setUpdateInterval(SENSOR_INTERVAL_MS)

        const subscriptions = [

            Accelerometer.addListener(data => {
                accel.current = { x: data.x, y: data.y, z: data.z }
            }),

            Gyroscope.addListener(data => {
                gyro.current = { x: data.x, y: data.y, z: data.z }
            }),

            DeviceMotion.addListener(data => {
                if (data.acceleration) {
                    userAccel.current = {
                        x: data.acceleration.x,
                        y: data.acceleration.y,
                        z: data.acceleration.z
                    }

                    if (data.accelerationIncludingGravity) {
                        accelWithGravity.current = {
                            x: data.accelerationIncludingGravity.x,
                            y: data.accelerationIncludingGravity.y,
                            z: data.accelerationIncludingGravity.z
                        }
                    }

                    if (data.rotation) {
                        rotation.current = {
                            alpha: data.rotation.alpha,
                            beta: data.rotation.beta,
                            gamma: data.rotation.gamma,
                        };
                    }

                    if (data.rotationRate) {
                        rotationRate.current = {
                            alpha: data.rotationRate.alpha,
                            beta: data.rotationRate.beta,
                            gamma: data.rotationRate.gamma,
                        };
                    }
                }
            }),


            Magnetometer.addListener(data => {
                mag.current = {
                    x: data.x,
                    y: data.y,
                    z: data.z
                }
            })

        ]
        startTick()

        // for unmount or re-run case
        return () => {
            stopTick()
            subscriptions.forEach(sub => sub.remove())
        }

    }, [active, startTick, stopTick])



}
