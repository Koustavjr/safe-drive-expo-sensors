import { generateUUID } from "@/services/EventDetector"
import { calculateScore, getRating } from "@/services/ScoreEngine"
import { DriveEvent, DriveSession, SensorSnapshot } from "@/types"
import { create } from "zustand"

interface SessionState {
    active: boolean
    session: DriveSession | null
    startDrive: () => void
    stopDrive: () => DriveSession | null
    addEvent: (event: DriveEvent) => void
    addSnapShot: (snap: SensorSnapshot) => void
}


export const useSessionStore = create<SessionState>((set, get) => ({
    active: false,
    session: null,
    startDrive: () => {
        const now = Date.now()
        set({
            active: true,
            session: {
                id: generateUUID(),
                startTime: now,
                events: [],
                score: 100,
                rating: 'Excellent',
                snapShots: [],
                durationMs: 0
            }
        })
    },

    stopDrive: () => {
        const { session } = get()
        if (!session) {
            return null
        }
        const endTime = Date.now()
        const score = calculateScore(session.events)
        const rating = getRating(score)
        const completed: DriveSession = {
            ...session,
            endTime,
            durationMs: endTime - session.startTime,
            score,
            rating
        }
        set({ active: false, session: null })
        return completed
    },

    // use return inside if we need to access state variable for previous state
    addEvent: (event) => {

        set(state => {
            if (!state.session) return state
            const events = [...state.session.events, event]
            const score = calculateScore(events)
            const rating = getRating(score)
            return {
                session: {
                    ...state.session,
                    events,
                    score,
                    rating
                }
            }

        })
    },


    addSnapShot: (snap: SensorSnapshot) => {
        set(state => {
            if (!state.session) return state;
            const snaps = state.session.snapShots;
            if (snaps.length % 5 !== 0) return state;
            return { session: { ...state.session, snapShots: [...snaps, snap] } };
        });
    },
    // addSnapShot: (snap) => {
    //     set(state => {
    //         if (!state.session) return state
    //         const snaps = state.session.snapShots
    //         if (snaps.length % 5 !== 0) return state
    //         return { session: { ...state.session, snapShots: [...snaps, snap] } }
    //     })
    // }

}))