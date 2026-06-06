import { DriveSession } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface HistoryState {
    sessions: DriveSession[],
    addSession: (session: DriveSession) => void
    clearHistory: () => void
}


export const useHistortStore = create<HistoryState>()(
    persist(
        (set) => ({
            sessions: [],
            addSession: (session) => set(state => ({ sessions: [session, ...state.sessions] })),
            clearHistory: () => set((s) => ({ sessions: [] }))
        }), {
        name: "drivesafe-history",
        storage: createJSONStorage(() => AsyncStorage),
    }
    )
)