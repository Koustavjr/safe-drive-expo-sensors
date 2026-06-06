import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    AppState,
    AppStateStatus,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { useSensorHub } from '@/hooks/useSensorHub';
import { ScoreGauge } from '../../components/ScoreGauge';
import { EVENT_LABELS } from '../../constants/eventLabels';
import type { LastEventMap } from '../../services/EventDetector';
import { detectEvent } from '../../services/EventDetector';
import { RATING_COLORS } from '../../services/ScoreEngine';
import { useHistortStore } from '../../store/historyStore';
import { useSessionStore } from '../../store/sessionStore';
import { SensorSnapshot } from '../../types';



function formatDuration(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
}

export default function DriveScreen() {
    const { active, session, startDrive, stopDrive, addEvent, addSnapShot } = useSessionStore()
    const { addSession } = useHistortStore()
    const lastFiredRef = useRef<LastEventMap>({})
    const prevSnapRef = useRef<SensorSnapshot | null>(null)
    const appStateRef = useRef(AppState.currentState)

    const [elapsed, setElapsed] = useState(0)
    const timeRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const [permissionGranted, setPermissionGranted] = useState<boolean | null>(true)

    // useEffect(() => {
    //     (
    //         async () => {
    //             const { status } = await DeviceMotion.getPermissionsAsync()
    //             setPermissionGranted(status === 'granted')
    //         }
    //     )()
    // }, [])

    // useEffect(() => {
    //     (async () => {
    //         const { status: existing } = await DeviceMotion.getPermissionsAsync()

    //         if (existing === 'granted') {
    //             setPermissionGranted(true)
    //             return
    //         }
    //         console.log('permission granted', existing);

    //         const { status } = await DeviceMotion.requestPermissionsAsync()
    //         setPermissionGranted(status === 'granted')
    //         console.log('permission granted', status);
    //         setPermissionGranted(true)

    //     })()
    // }, [])

    useEffect(() => {
        if (active) {
            setElapsed(0)
            timeRef.current = setInterval(() => {
                setElapsed(prev => prev + 1)
            }, 1000)
        }
        else {
            if (timeRef.current) {
                clearInterval(timeRef.current)
                timeRef.current = null
            }
        }

        return () => {
            if (timeRef.current) clearInterval(timeRef.current)
        }
    }, [active])


    // ── App background guard ──────────────────────────────────────────────────
    // If user backgrounds the app mid-drive we keep the session alive
    // but warn them sensors may be throttled by the OS

    useEffect(() => {

        const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
            appStateRef.current = next

        })
        return () => sub.remove()
    }, [])

    // snashot function to be passed to useSensorHub hook runs eevery ms

    const handleSnapshot = useCallback((snap: SensorSnapshot) => {
        addSnapShot(snap)
        const { events, updatedLastFired } = detectEvent(snap, prevSnapRef.current, lastFiredRef.current)
        lastFiredRef.current = updatedLastFired
        prevSnapRef.current = snap
        events.forEach(addEvent)
    }, [addEvent, addSnapShot])

    useSensorHub(handleSnapshot, active)

    const handleStart = useCallback(() => {
        //  if (!permissionGranted) return

        lastFiredRef.current = {}
        prevSnapRef.current = null

        startDrive()

    }, [permissionGranted, startDrive])

    const handleStop = useCallback(() => {
        const completed = stopDrive()
        if (completed) {
            addSession(completed)
            router.push({
                pathname: '/summary' as any,
                params: { sessionId: completed.id }
            })
        }
    }, [stopDrive, addSession])


    const score = session?.score ?? 100
    const rating = session?.rating ?? 'Excellent'
    const events = session?.events ?? []

    const eventCountByType = {
        harsh_brake: events.filter(e => e.type === 'harsh_brake').length,
        harsh_acceleration: events.filter(e => e.type === 'harsh_acceleration').length,
        sharp_turn: events.filter(e => e.type === 'sharp_turn').length,
        phone_handling: events.filter(e => e.type === 'phone_handling').length,
    } as const;

    // if (permissionGranted === null) {
    //     return (
    //         <View style={styles.centeredMessage}>
    //             <Text style={styles.messageText}>Requesting sensor permissions…</Text>
    //         </View>
    //     )
    // }
    // if (!permissionGranted) {
    //     return (
    //         <View style={styles.centeredMessage}>
    //             <Text style={styles.messageTitle}>Motion access required</Text>
    //             <Text style={styles.messageText}>
    //                 DriveSafe needs device motion permission to detect driving events.
    //                 Please enable it in your device settings.
    //             </Text>

    //         </View>
    //     );


    //  }

    return (
        <ScrollView contentContainerStyle={styles.container}>

            <ScoreGauge score={score} rating={rating} size={active ? 160 : 220} />

            {active && (
                <View style={styles.timerRow}>
                    <View style={styles.timerDot} />
                    <Text style={styles.timerText}>{formatDuration(elapsed)}</Text>
                </View>
            )}

            <View style={styles.chipsRow}>
                {(
                    [
                        ['harsh_brake', 'Hard brake'],
                        ['harsh_acceleration', 'Hard accel'],
                        ['sharp_turn', 'Sharp turn'],
                        ['phone_handling', 'Phone use'],
                    ] as const
                ).map(([type, label]) => (
                    <View
                        key={type}
                        style={[styles.chip, eventCountByType[type] > 0 && styles.chipActive]}
                    >
                        <Text style={[
                            styles.chipCount,
                            eventCountByType[type] > 0 && styles.chipCountActive,
                        ]}>
                            {eventCountByType[type]}
                        </Text>
                        <Text style={styles.chipLabel}>{label}</Text>
                    </View>
                ))}
            </View>

            {events.length > 0 && (
                <View style={styles.feedCard}>
                    <Text style={styles.feedTitle}>
                        Events Detected ({events.length})
                    </Text>
                    {events.slice(-10).reverse().map(e => (
                        <View key={e.id} style={styles.feedRow}>
                            <View style={styles.feedLeft}>
                                <View style={[
                                    styles.feedDot,
                                    { backgroundColor: RATING_COLORS[rating] },
                                ]} />
                                <Text style={styles.feedType}>
                                    {EVENT_LABELS[e.type].full}
                                </Text>
                            </View>
                            <Text style={styles.feedDeduction}>−{e.deduction} pts</Text>
                        </View>
                    ))}
                </View>
            )}

            {active && events.length === 0 && (
                <View style={styles.emptyFeed}>
                    <Text style={styles.emptyFeedText}>
                        No events yet — drive smoothly!
                    </Text>
                </View>
            )}

            {!active ? (
                <Pressable
                    style={({ pressed }) => [styles.startBtn, pressed && styles.btnPressed]}
                    onPress={handleStart}
                >
                    <Text style={styles.startBtnText}>Start drive</Text>
                </Pressable>
            ) : (
                <Pressable
                    style={({ pressed }) => [styles.endBtn, pressed && styles.btnPressed]}
                    onPress={handleStop}
                >
                    <Text style={styles.endBtnText}>End drive</Text>
                </Pressable>
            )}

            {!active && (
                <Text style={styles.disclaimer}>
                    Mount your phone securely before starting. Do not interact with
                    the app while driving.
                </Text>
            )}

        </ScrollView>
    );








}






const styles = StyleSheet.create({
    container: {
        padding: 24,
        gap: 20,
        alignItems: 'center',
        paddingBottom: 48,
        backgroundColor: '#FFFFFF',
    },

    // ── permission / loading screens
    centeredMessage: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
        gap: 12,
    },
    messageTitle: {
        fontSize: 18,
        fontWeight: '600',
        textAlign: 'center',
        fontFamily: 'Outfit-Bold',
        color: '#0F172A',
    },
    messageText: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 20,
        fontFamily: 'Outfit-Regular',
    },

    // ── timer
    timerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    timerDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E24B4A',
    },
    timerText: {
        fontSize: 22,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
        color: '#E24B4A',
        fontFamily: 'Outfit-Bold',
    },

    // ── stat chips
    chipsRow: {
        flexDirection: 'row',
        gap: 10,
        width: '100%',
    },
    chip: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        paddingVertical: 12,
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    chipActive: {
        backgroundColor: '#FEF2F2',
        borderColor: '#FEE2E2',
    },
    chipCount: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0F172A',
        fontFamily: 'Outfit-Bold',
    },
    chipCountActive: {
        color: '#E24B4A',
    },
    chipLabel: {
        fontSize: 10,
        color: '#64748B',
        textAlign: 'center',
        fontFamily: 'Outfit-Medium',
    },

    // ── event feed
    feedCard: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 16,
        gap: 2,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    feedTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 8,
        fontFamily: 'Outfit-Bold',
    },
    feedRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E2E8F0',
    },
    feedLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    feedDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    feedType: {
        fontSize: 14,
        color: '#1E293B',
        fontFamily: 'Outfit-Medium',
    },
    feedDeduction: {
        fontSize: 14,
        color: '#E24B4A',
        fontWeight: '600',
        fontFamily: 'Outfit-Bold',
    },

    // ── empty state
    emptyFeed: {
        paddingVertical: 24,
        alignItems: 'center',
    },
    emptyFeedText: {
        fontSize: 14,
        color: '#94A3B8',
        fontFamily: 'Outfit-Medium',
    },

    // ── buttons
    startBtn: {
        backgroundColor: '#1D9E75',
        borderRadius: 16,
        paddingVertical: 18,
        paddingHorizontal: 64,
        width: '100%',
        alignItems: 'center',
        marginTop: 8,
    },
    startBtnText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: '600',
        fontFamily: 'Outfit-Bold',
    },
    endBtn: {
        backgroundColor: '#E24B4A',
        borderRadius: 16,
        paddingVertical: 18,
        paddingHorizontal: 64,
        width: '100%',
        alignItems: 'center',
        marginTop: 8,
    },
    endBtnText: {
        color: '#FFF',
        fontSize: 17,
        fontWeight: '600',
        fontFamily: 'Outfit-Bold',
    },
    btnPressed: {
        opacity: 0.85,
    },

    // ── disclaimer
    disclaimer: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 18,
        paddingHorizontal: 16,
        fontFamily: 'Outfit-Regular',
    },
});