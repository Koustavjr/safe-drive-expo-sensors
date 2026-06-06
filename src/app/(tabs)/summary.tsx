import { AIFeedbackCard } from '@/components/AIFeedbackCard';
import { THRESHOLDS } from '@/constants/thresholds';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EVENT_LABELS } from '../../constants/eventLabels';
import { RATING_COLORS } from '../../services/ScoreEngine';
import { useHistortStore } from '../../store/historyStore';
import { EventType } from '../../types';

function formatDuration(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}m ${sec}s`;
}

export default function SummaryScreen() {
    const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
    const session = useHistortStore(s => s.sessions.find(s => s.id === sessionId));

    if (!session) return null;

    const eventTypes = Object.keys(EVENT_LABELS) as EventType[];

    return (
        <ScrollView
            contentContainerStyle={styles.container}
            showsVerticalScrollIndicator={false}
        >
            <Text style={styles.heading}>Drive Summary</Text>

            <View style={styles.scoreCard}>
                <Text style={[styles.scoreValue, { color: RATING_COLORS[session.rating] }]}>
                    {session.score}
                </Text>
                <Text style={[styles.ratingText, { color: RATING_COLORS[session.rating] }]}>
                    {session.rating}
                </Text>
            </View>


            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{formatDuration(session.durationMs)}</Text>
                    <Text style={styles.statLabel}>Duration</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{session.events.length}</Text>
                    <Text style={styles.statLabel}>Total events</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{100 - session.score}</Text>
                    <Text style={styles.statLabel}>Points lost</Text>
                </View>
            </View>


            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Event breakdown</Text>
                {eventTypes.map(type => {
                    const count = session.events.filter(e => e.type === type).length;
                    if (count === 0) return null;
                    const deduction = count * THRESHOLDS[type].deduction;
                    return (
                        <View key={type} style={styles.breakdownRow}>
                            <Text style={styles.breakdownLabel}>{EVENT_LABELS[type].full}</Text>
                            <Text style={styles.breakdownCount}>{count}×</Text>
                            <Text style={styles.breakdownDeduction}>−{deduction}pts</Text>
                        </View>
                    );
                })}
                {session.events.length === 0 && (
                    <Text style={styles.cleanDrive}>✓ Clean drive — no events detected</Text>
                )}
            </View>

            <AIFeedbackCard session={session} />


            <Pressable style={styles.doneBtn} onPress={() => router.replace('/')}>
                <Text style={styles.doneBtnText}>Back to dashboard</Text>
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, gap: 20, backgroundColor: '#FFFFFF' },
    heading: { fontSize: 22, fontWeight: '700', textAlign: 'center', color: '#0F172A' },
    scoreCard: { alignItems: 'center', paddingVertical: 24 },
    scoreValue: { fontSize: 80, fontWeight: '700' },
    ratingText: { fontSize: 20, fontWeight: '700' },
    statsRow: { flexDirection: 'row', gap: 12 },
    statBox: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    statValue: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
    statLabel: { fontSize: 11, color: '#64748B', marginTop: 2 },
    section: { gap: 4 },
    sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8, color: '#0F172A' },
    breakdownRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E2E8F0',
        gap: 8,
    },
    breakdownLabel: { flex: 1, fontSize: 14, color: '#1E293B' },
    breakdownCount: { fontSize: 14, color: '#64748B' },
    breakdownDeduction: {
        fontSize: 14,
        color: '#E24B4A',
        fontWeight: '700',
        minWidth: 50,
        textAlign: 'right',
    },
    cleanDrive: {
        fontSize: 14,
        color: '#1D9E75',
        textAlign: 'center',
        paddingVertical: 8,
    },
    doneBtn: {
        backgroundColor: '#1D9E75',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    doneBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});