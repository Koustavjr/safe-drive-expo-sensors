import { RATING_COLORS } from '@/services/ScoreEngine';
import { useHistortStore } from '@/store/historyStore';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}


export default function DashboardScreen() {

  const sessions = useHistortStore(s => s.sessions)
  const avgScore = sessions.length ? Math.round(sessions.reduce((sum, s) => sum + s.score, 0) / sessions.length) : null



  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>
          Average Score

        </Text>
        {avgScore !== null ? (
          <Text style={styles.heroScore}>{avgScore}</Text>
        ) : (<Text style={styles.emptyHint}>No drives yet</Text>)}
        <Text style={styles.heroSub}>{sessions.length} drive{sessions.length !== 1 ? 's' : ''} recorded</Text>

      </View>
      <Pressable style={styles.startBtn} onPress={() => router.push("/drive" as any)}>
        <Text style={styles.startBtnText}>Start new  Drive</Text>
      </Pressable>

      {
        sessions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent drives</Text>
            {sessions.slice(0, 10).map(s => (
              < Pressable
                key={s.id}
                style={styles.sessionRow}
                onPress={() => router.push("/summary" as any)}
              >
                <View>

                  <Text style={styles.sessionDate}>{formatDate(s.startTime)}</Text>
                  <Text style={styles.sessionEvents}>{s.events.length} events</Text>
                </View>

                <View style={styles.sessionRight}>
                  <Text style={[styles.sessionScore, { color: RATING_COLORS[s.rating] }]}>{s.score}</Text>
                  <Text style={[styles.sessionRating, { color: RATING_COLORS[s.rating] }]}>{s.rating}</Text>
                </View>

              </Pressable>
            ))}
          </View>
        )
      }



    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 20, backgroundColor: '#FFFFFF' },
  heroCard: {
    backgroundColor: '#F8FAFC', 
    borderRadius: 24, 
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroLabel: { fontSize: 14, color: '#64748B', fontFamily: 'Outfit-Medium' },
  heroScore: { fontSize: 72, fontWeight: '700', lineHeight: 84, fontFamily: 'Outfit-Bold', color: '#0F172A' },
  heroSub: { fontSize: 13, color: '#64748B', marginTop: 4, fontFamily: 'Outfit-Regular' },
  emptyHint: { fontSize: 22, color: '#94A3B8', marginVertical: 12, fontFamily: 'Outfit-Medium' },
  startBtn: {
    backgroundColor: '#1D9E75', borderRadius: 16,
    paddingVertical: 16, alignItems: 'center'
  },
  startBtnText: { color: '#fff', fontSize: 17, fontWeight: '600', fontFamily: 'Outfit-Bold' },
  section: { gap: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8, fontFamily: 'Outfit-Bold', color: '#0F172A' },
  sessionRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0'
  },
  sessionDate: { fontSize: 15, fontWeight: '600', fontFamily: 'Outfit-Medium', color: '#1E293B' },
  sessionEvents: { fontSize: 12, color: '#64748B', marginTop: 2, fontFamily: 'Outfit-Regular' },
  sessionRight: { alignItems: 'flex-end' },
  sessionScore: { fontSize: 22, fontWeight: '700', fontFamily: 'Outfit-Bold' },
  sessionRating: { fontSize: 12, fontWeight: '600', fontFamily: 'Outfit-Medium' },
});


// import { Accelerometer } from 'expo-sensors';
// import { useEffect, useState } from 'react';
// import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// export default function App() {
//   const [{ x, y, z }, setData] = useState({
//     x: 0,
//     y: 0,
//     z: 0,
//   });
//   const [subscription, setSubscription] = useState(null);

//   const _slow = () => Accelerometer.setUpdateInterval(1000);
//   const _fast = () => Accelerometer.setUpdateInterval(16);

//   const _subscribe = () => {
//     setSubscription(Accelerometer.addListener(setData) as any);
//   };

//   const _unsubscribe = () => {
//     subscription && (subscription as any).remove();
//     setSubscription(null);
//   };

//   useEffect(() => {
//     _subscribe();
//     return () => _unsubscribe();
//   }, []);

//   return (
//     <View style={styles.container}>
//       <Text style={styles.text}>Accelerometer: (in gs where 1g = 9.81 m/s^2)</Text>
//       <Text style={styles.text}>x: {x}</Text>
//       <Text style={styles.text}>y: {y}</Text>
//       <Text style={styles.text}>z: {z}</Text>
//       <View style={styles.buttonContainer}>
//         <TouchableOpacity onPress={subscription ? _unsubscribe : _subscribe} style={styles.button}>
//           <Text>{subscription ? 'On' : 'Off'}</Text>
//         </TouchableOpacity>
//         <TouchableOpacity onPress={_slow} style={[styles.button, styles.middleButton]}>
//           <Text>Slow</Text>
//         </TouchableOpacity>
//         <TouchableOpacity onPress={_fast} style={styles.button}>
//           <Text>Fast</Text>
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     paddingHorizontal: 20,
//   },
//   text: {
//     textAlign: 'center',
//   },
//   buttonContainer: {
//     flexDirection: 'row',
//     alignItems: 'stretch',
//     marginTop: 15,
//   },
//   button: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#eee',
//     padding: 10,
//   },
//   middleButton: {
//     borderLeftWidth: 1,
//     borderRightWidth: 1,
//     borderColor: '#ccc',
//   },
// });

