import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAIFeedback } from '../hooks/useAIFeedback';
import { DriveSession } from '../types';

const API_KEY = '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';


interface Props {
    session: DriveSession;
}

export function AIFeedbackCard({ session }: Props) {
    const { status, result, error, fetch } = useAIFeedback(API_KEY);

    return (
        <View style={styles.card}>
            <Text style={styles.cardTitle}>AI coaching</Text>

            {status === 'idle' && (
                <Pressable style={styles.btn} onPress={() => fetch(session)}>
                    <Text style={styles.btnText}>Get personalised feedback</Text>
                </Pressable>
            )}

            {status === 'loading' && (
                <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color="#1D9E75" />
                    <Text style={styles.loadingText}>Analysing your drive…</Text>
                </View>
            )}

            {status === 'error' && (
                <View>
                    <Text style={styles.errorText}>{error}</Text>
                    <Pressable style={styles.btn} onPress={() => fetch(session)}>
                        <Text style={styles.btnText}>Try again</Text>
                    </Pressable>
                </View>
            )}

            {status === 'success' && result && (
                <View style={styles.result}>

                    <Text style={styles.headline}>{result.headline}</Text>


                    {result.positives.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionLabel}>✓ What went well</Text>
                            {result.positives.map((p, i) => (
                                <Text key={i} style={styles.positive}>• {p}</Text>
                            ))}
                        </View>
                    )}


                    {result.improvements.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionLabel}>↑ To improve</Text>
                            {result.improvements.map((tip, i) => (
                                <Text key={i} style={styles.improvement}>• {tip}</Text>
                            ))}
                        </View>
                    )}


                    <View style={styles.focusBox}>
                        <Text style={styles.focusLabel}>Next drive focus</Text>
                        <Text style={styles.focusText}>{result.focus}</Text>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 20,
        gap: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', fontFamily: 'Outfit-Bold' },
    btn: {
        backgroundColor: '#1D9E75', borderRadius: 12,
        paddingVertical: 12, alignItems: 'center'
    },
    btnText: { color: '#fff', fontSize: 15, fontWeight: '700', fontFamily: 'Outfit-Bold' },
    loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    loadingText: { fontSize: 14, color: '#64748B', fontFamily: 'Outfit-Medium' },
    errorText: { fontSize: 13, color: '#E24B4A', marginBottom: 10, fontFamily: 'Outfit-Bold' },
    result: { gap: 14 },
    headline: { fontSize: 15, fontWeight: '700', lineHeight: 22, color: '#1E293B', fontFamily: 'Outfit-Bold' },
    section: { gap: 5 },
    sectionLabel: {
        fontSize: 12, fontWeight: '700', color: '#64748B',
        textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: 'Outfit-Bold'
    },
    positive: { fontSize: 14, color: '#1D9E75', lineHeight: 20, fontFamily: 'Outfit-Medium' },
    improvement: { fontSize: 14, color: '#555555', lineHeight: 20, fontFamily: 'Outfit-Regular' },
    focusBox: { backgroundColor: '#EAF3DE', borderRadius: 12, padding: 14, gap: 4 },
    focusLabel: {
        fontSize: 11, fontWeight: '700', color: '#3B6D11',
        textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: 'Outfit-Bold'
    },
    focusText: { fontSize: 14, color: '#27500A', lineHeight: 20, fontFamily: 'Outfit-Medium' },
});