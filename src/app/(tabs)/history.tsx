import { RATING_COLORS } from '@/services/ScoreEngine';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Svg, {
    Circle,
    Line,
    Polyline,
    Rect,
    Text as SvgText,
} from 'react-native-svg';
import { EVENT_LABELS } from '../../constants/eventLabels';
import { useHistortStore } from '../../store/historyStore';
import { DriveSession } from '../../types';



function formatDate(ts: number): string {
    return new Date(ts).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
}

function formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatDuration(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}m ${sec}s`;
}



function ScoreTrend({ sessions }: { sessions: DriveSession[] }) {
    if (sessions.length < 2) return null;

    const last8 = sessions.slice(0, 8).reverse(); // oldest → newest
    const scores = last8.map(s => s.score);

    const W = 160;
    const H = 40;
    const PAD = 6;
    const minS = Math.min(...scores);
    const maxS = Math.max(...scores);
    const range = maxS - minS || 1;
    const stepX = (W - PAD * 2) / (scores.length - 1);

    const points = scores.map((score, i) => ({
        x: PAD + i * stepX,
        y: PAD + (1 - (score - minS) / range) * (H - PAD * 2),
        score,
    }));

    const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');

    const first = points[0];
    const last = points[points.length - 1];
    const rising = last.score >= first.score;
    const color = rising ? '#1D9E75' : '#E24B4A';

    return (
        <View style={trendStyles.container}>
            <Text style={trendStyles.label}>Trend</Text>

            <Svg width={W} height={H} style={trendStyles.svg}>
                {/* Baseline */}
                <Line
                    x1={PAD} y1={H - PAD}
                    x2={W - PAD} y2={H - PAD}
                    stroke="#ECECEC"
                    strokeWidth={1}
                />


                <Polyline
                    points={polylinePoints}
                    fill="none"
                    stroke={color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />

                {points.map((p, i) => (
                    <Circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={i === points.length - 1 ? 4 : 2.5}
                        fill={i === points.length - 1 ? color : '#fff'}
                        stroke={color}
                        strokeWidth={1.5}
                    />
                ))}

                <SvgText
                    x={first.x}
                    y={first.y - 8}
                    fontSize={9}
                    fill="#AAA"
                    textAnchor="middle"
                >
                    {first.score}
                </SvgText>
                <SvgText
                    x={last.x}
                    y={last.y - 8}
                    fontSize={9}
                    fill={color}
                    textAnchor="middle"
                    fontWeight="600"
                >
                    {last.score}
                </SvgText>
            </Svg>

            <Text style={[trendStyles.delta, { color }]}>
                {rising ? '↑' : '↓'} {Math.abs(last.score - first.score)}pts
            </Text>
        </View>
    );
}



function SessionDetailModal({
    session,
    onClose,

}: {
    session: DriveSession;
    onClose: () => void;

}) {
    const eventTypes = Object.keys(EVENT_LABELS) as (keyof typeof EVENT_LABELS)[];
    const totalDeduction = Math.max(100 - session.score, 1);

    const BAR_W = 120;
    const BAR_H = 6;

    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <View style={modalStyles.container}>

                <View style={modalStyles.header}>
                    <Text style={modalStyles.headerTitle}>Drive details</Text>
                    <Pressable onPress={onClose} hitSlop={16}>
                        <Text style={modalStyles.closeBtn}>Done</Text>
                    </Pressable>
                </View>

                <ScrollView contentContainerStyle={modalStyles.body}>

                    <View style={modalStyles.scoreRow}>
                        <Text style={[modalStyles.score, { color: RATING_COLORS[session.rating] }]}>
                            {session.score}
                        </Text>
                        <View>
                            <Text style={[modalStyles.rating, { color: RATING_COLORS[session.rating] }]}>
                                {session.rating}
                            </Text>
                            <Text style={modalStyles.scoreSub}>/ 100</Text>
                        </View>
                    </View>

                    <View style={modalStyles.metaGrid}>
                        {(
                            [
                                ['Date', formatDate(session.startTime)],
                                ['Time', formatTime(session.startTime)],
                                ['Duration', formatDuration(session.durationMs)],
                                ['Events', String(session.events.length)],
                                ['Points lost', String(100 - session.score)],

                            ] as [string, string][]
                        ).map(([label, value]) => (
                            <View key={label} style={modalStyles.metaCell}>
                                <Text style={modalStyles.metaLabel}>{label}</Text>
                                <Text style={modalStyles.metaValue}>{value}</Text>
                            </View>
                        ))}
                    </View>

                    <Text style={modalStyles.sectionTitle}>Event breakdown</Text>

                    {eventTypes.map(type => {
                        const count = session.events.filter(e => e.type === type).length;
                        if (count === 0) return null;

                        const deduction = count * (session.events.find(e => e.type === type)?.deduction ?? 0);
                        const fillFraction = Math.min(deduction / totalDeduction, 1);
                        const barColor = type === 'phone_handling' ? '#E24B4A' : '#F5A623';

                        return (
                            <View key={type} style={modalStyles.breakdownRow}>
                                <View style={[modalStyles.breakdownDot, { backgroundColor: barColor }]} />

                                <View style={modalStyles.breakdownLabelCol}>
                                    <Text style={modalStyles.breakdownLabel}>
                                        {EVENT_LABELS[type].full}
                                    </Text>
                                    <Svg width={BAR_W} height={BAR_H}>
                                        <Rect
                                            x={0} y={0}
                                            width={BAR_W}
                                            height={BAR_H}
                                            rx={BAR_H / 2}
                                            fill="#ECECEC"
                                        />

                                        <Rect
                                            x={0} y={0}
                                            width={BAR_W * fillFraction}
                                            height={BAR_H}
                                            rx={BAR_H / 2}
                                            fill={barColor}
                                        />
                                    </Svg>
                                </View>


                                <Text style={modalStyles.breakdownCount}>{count}×</Text>
                                <Text style={modalStyles.breakdownDeduction}>−{deduction}pts</Text>
                            </View>
                        );
                    })}

                    {session.events.length === 0 && (
                        <Text style={modalStyles.cleanDrive}>
                            ✓ Clean drive — no events detected
                        </Text>
                    )}


                    <View style={modalStyles.actions}>
                        <Pressable
                            style={modalStyles.summaryBtn}
                            onPress={() => {
                                onClose();
                                router.push({
                                    pathname: '/summary' as any,
                                    params: { sessionId: session.id },
                                });
                            }}
                        >
                            <Text style={modalStyles.summaryBtnText}>View full summary</Text>
                        </Pressable>


                    </View>

                </ScrollView>
            </View>
        </Modal>
    );
}



export default function HistoryScreen() {
    const { sessions, clearHistory } = useHistortStore();
    const [selected, setSelected] = useState<DriveSession | null>(null);


    const totalDrives = sessions.length;
    const avgScore = totalDrives
        ? Math.round(sessions.reduce((s, d) => s + d.score, 0) / totalDrives)
        : 0;
    const bestScore = totalDrives ? Math.max(...sessions.map(s => s.score)) : 0;
    const totalEvents = sessions.reduce((s, d) => s + d.events.length, 0);

    const avgRating =
        avgScore >= 90 ? 'Excellent'
            : avgScore >= 75 ? 'Good'
                : avgScore >= 55 ? 'Fair'
                    : avgScore >= 35 ? 'Poor'
                        : 'Dangerous';

    const handleClear = () => {
        Alert.alert(
            'Clear history',
            'This will permanently delete all recorded drives. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete all', style: 'destructive', onPress: clearHistory },
            ],
        );
    };


    if (totalDrives === 0) {
        return (
            <View style={styles.empty}>
                <Text style={styles.emptyIcon}>🚗</Text>
                <Text style={styles.emptyTitle}>No drives yet</Text>
                <Text style={styles.emptySubtitle}>
                    Your drive history will appear here after you complete your first session.
                </Text>
            </View>
        );
    }

    return (
        <>
            <FlatList
                data={sessions}
                keyExtractor={s => s.id}
                contentContainerStyle={styles.listContent}

                ListHeaderComponent={
                    <View style={styles.header}>


                        <View style={styles.statsRow}>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{totalDrives}</Text>
                                <Text style={styles.statLabel}>Drives</Text>
                            </View>
                            <View style={[styles.statBox, styles.statBoxHighlight]}>
                                <Text style={[styles.statValue, { color: RATING_COLORS[avgRating] }]}>
                                    {avgScore}
                                </Text>
                                <Text style={styles.statLabel}>Avg score</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{bestScore}</Text>
                                <Text style={styles.statLabel}>Best</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{totalEvents}</Text>
                                <Text style={styles.statLabel}>Events</Text>
                            </View>
                        </View>

                        <ScoreTrend sessions={sessions} />

                        <Text style={styles.listLabel}>All drives</Text>
                    </View>
                }

                renderItem={({ item }) => (
                    <Pressable
                        style={({ pressed }) => [
                            styles.sessionRow,
                            pressed && styles.rowPressed,
                        ]}
                        onPress={() => setSelected(item)}
                    >

                        <View style={[
                            styles.ratingStrip,
                            { backgroundColor: RATING_COLORS[item.rating] },
                        ]} />


                        <View style={styles.rowLeft}>
                            <Text style={styles.rowDate}>{formatDate(item.startTime)}</Text>

                            <View style={styles.rowMeta}>
                                <Text style={styles.rowMetaText}>{formatTime(item.startTime)}</Text>
                                <Text style={styles.rowMetaDot}>·</Text>
                                <Text style={styles.rowMetaText}>{formatDuration(item.durationMs)}</Text>
                                <Text style={styles.rowMetaDot}>·</Text>
                                <Text style={styles.rowMetaText}>
                                    {item.events.length} event{item.events.length !== 1 ? 's' : ''}
                                </Text>
                            </View>


                            <View style={styles.badgeRow}>

                                {item.events.some(e => e.type === 'phone_handling') && (
                                    <View style={[styles.badge, styles.badgeDanger]}>
                                        <Text style={[styles.badgeText, styles.badgeTextDanger]}>
                                            📱 Phone use
                                        </Text>
                                    </View>
                                )}
                                {item.score === 100 && (
                                    <View style={[styles.badge, styles.badgePerfect]}>
                                        <Text style={[styles.badgeText, styles.badgeTextPerfect]}>
                                            ✓ Perfect
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>


                        <View style={styles.rowRight}>
                            <Text style={[styles.rowScore, { color: RATING_COLORS[item.rating] }]}>
                                {item.score}
                            </Text>
                            <Text style={[styles.rowRating, { color: RATING_COLORS[item.rating] }]}>
                                {item.rating}
                            </Text>
                        </View>

                        <Text style={styles.chevron}>›</Text>
                    </Pressable>
                )}

                ItemSeparatorComponent={() => <View style={styles.separator} />}

                ListFooterComponent={
                    <Pressable style={styles.clearBtn} onPress={handleClear}>
                        <Text style={styles.clearBtnText}>Clear all history</Text>
                    </Pressable>
                }
            />

            {selected && (
                <SessionDetailModal
                    session={selected}
                    onClose={() => setSelected(null)}

                />
            )}
        </>
    );
}

// ─── styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    empty: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        gap: 10,
        backgroundColor: '#FFFFFF',
    },
    emptyIcon: { fontSize: 48 },
    emptyTitle: { fontSize: 20, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },
    emptySubtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20, fontFamily: 'Outfit-Regular' },

    listContent: { paddingBottom: 40, backgroundColor: '#FFFFFF' },

    header: {
        padding: 20,
        gap: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E2E8F0',
    },
    statsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
        gap: 2,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    statBoxHighlight: {
        backgroundColor: '#F0FAF6',
        borderColor: '#D1FAE5',
    },
    statValue: { fontSize: 20, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },
    statLabel: { fontSize: 10, color: '#64748B', fontFamily: 'Outfit-Medium' },
    listLabel: { fontSize: 16, color: '#0F172A', fontWeight: '700', marginTop: 4, fontFamily: 'Outfit-Bold' },

    sessionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingRight: 16,
        gap: 12,
        backgroundColor: '#fff',
    },
    rowPressed: { opacity: 0.6 },
    ratingStrip: {
        width: 4,
        alignSelf: 'stretch',
        borderRadius: 2,
        marginLeft: 16,
    },
    rowLeft: { flex: 1, gap: 4 },
    rowDate: { fontSize: 15, fontWeight: '600', color: '#1E293B', fontFamily: 'Outfit-Medium' },
    rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    rowMetaText: { fontSize: 12, color: '#64748B', fontFamily: 'Outfit-Regular' },
    rowMetaDot: { fontSize: 12, color: '#CBD5E1' },

    badgeRow: { flexDirection: 'row', gap: 6, marginTop: 2 },
    badge: {
        backgroundColor: '#F1F5F9',
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    badgeDanger: { backgroundColor: '#FEF2F2' },
    badgePerfect: { backgroundColor: '#F0FAF6' },
    badgeText: { fontSize: 10, color: '#64748B', fontFamily: 'Outfit-Medium' },
    badgeTextDanger: { color: '#E24B4A' },
    badgeTextPerfect: { color: '#1D9E75' },

    rowRight: { alignItems: 'flex-end', gap: 2 },
    rowScore: { fontSize: 22, fontWeight: '700', fontFamily: 'Outfit-Bold' },
    rowRating: { fontSize: 11, fontWeight: '600', fontFamily: 'Outfit-Medium' },
    chevron: { fontSize: 20, color: '#CBD5E1' },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#E2E8F0' },

    clearBtn: {
        margin: 24,
        paddingVertical: 14,
        borderRadius: 16,
        backgroundColor: '#FEF2F2',
        alignItems: 'center',
    },
    clearBtnText: { fontSize: 14, color: '#E24B4A', fontWeight: '700', fontFamily: 'Outfit-Bold' },
});

// ─── trend sparkline styles ───────────────────────────────────────────────────

const trendStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    label: {
        fontSize: 12,
        color: '#64748B',
        width: 36,
        fontFamily: 'Outfit-Medium',
    },
    svg: {
        flex: 1,
    },
    delta: {
        fontSize: 13,
        fontWeight: '700',
        width: 56,
        textAlign: 'right',
        fontFamily: 'Outfit-Bold',
    },
});

// ─── modal styles ─────────────────────────────────────────────────────────────

const modalStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 24,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E2E8F0',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },
    closeBtn: { fontSize: 16, color: '#1D9E75', fontWeight: '700', fontFamily: 'Outfit-Bold' },

    body: { padding: 24, gap: 20, paddingBottom: 48 },

    scoreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    score: { fontSize: 72, fontWeight: '700', lineHeight: 80, fontFamily: 'Outfit-Bold' },
    rating: { fontSize: 20, fontWeight: '700', fontFamily: 'Outfit-Bold' },
    scoreSub: { fontSize: 13, color: '#94A3B8', fontFamily: 'Outfit-Regular' },

    metaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    metaCell: {
        width: '30%',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 12,
        gap: 4,
        flexGrow: 1,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    metaLabel: { fontSize: 11, color: '#64748B', fontFamily: 'Outfit-Medium' },
    metaValue: { fontSize: 15, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },

    sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },

    breakdownRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E2E8F0',
        gap: 8,
    },
    breakdownDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    breakdownLabelCol: {
        flex: 1,
        gap: 4,
    },
    breakdownLabel: { fontSize: 14, color: '#1E293B', fontFamily: 'Outfit-Medium' },
    breakdownCount: { fontSize: 14, color: '#64748B', fontFamily: 'Outfit-Medium' },
    breakdownDeduction: {
        fontSize: 14,
        color: '#E24B4A',
        fontWeight: '700',
        fontFamily: 'Outfit-Bold',
        minWidth: 52,
        textAlign: 'right',
    },

    cleanDrive: {
        fontSize: 14,
        color: '#1D9E75',
        textAlign: 'center',
        paddingVertical: 8,
        fontFamily: 'Outfit-Bold',
    },

    actions: { gap: 10, marginTop: 8 },
    summaryBtn: {
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        paddingVertical: 14,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    summaryBtnText: { fontSize: 15, fontWeight: '700', color: '#334155', fontFamily: 'Outfit-Bold' },
});