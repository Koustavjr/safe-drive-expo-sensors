import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: '#1D9E75',
                tabBarInactiveTintColor: '#999',
                tabBarStyle: {
                    backgroundColor: '#fff',
                    borderTopColor: '#ECECEC',
                    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
                    height: Platform.OS === 'ios' ? 84 : 60,
                },
                headerStyle: { backgroundColor: '#fff' },
                headerShadowVisible: false,
                headerTitleStyle: { 
                    fontFamily: 'Outfit-Bold',
                    fontSize: 20, 
                    color: '#0F172A',
                },
                headerTitleAlign: 'center',
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Dashboard',
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color }) => (
                        <Ionicons name="home" size={24} color={color} />
                    ),
                    headerTitle: 'DriveSafe',
                }}
            />

            <Tabs.Screen
                name="drive"
                options={{
                    title: 'Drive',
                    tabBarLabel: 'Drive',
                    tabBarIcon: ({ color }) => (
                        <Ionicons name="car" size={24} color={color} />
                    ),
                    headerTitle: 'Active Drive',
                }}
            />

            <Tabs.Screen
                name="history"
                options={{
                    title: 'History',
                    tabBarLabel: 'History',
                    tabBarIcon: ({ color }) => (
                        <Ionicons name="time" size={24} color={color} />
                    ),
                    headerTitle: 'Past Drives',
                }}
            />

            <Tabs.Screen
                name="summary"
                options={{ href: null }}
            />
        </Tabs>
    );
}