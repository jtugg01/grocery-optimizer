/**
 * Grocery Route Optimizer
 */

import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { useGroceryStore } from './src/store';
import { colors } from './src/theme';
import ListScreen from './src/screens/ListScreen';
import RouteScreen from './src/screens/RouteScreen';
import StoreSelectScreen from './src/screens/StoreSelectScreen';
import HistoryScreen from './src/screens/HistoryScreen';

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    html, body, #root { background: ${colors.background}; }
    * { scrollbar-width: thin; scrollbar-color: #2a3d52 ${colors.background}; }
    *::-webkit-scrollbar { width: 8px; height: 8px; }
    *::-webkit-scrollbar-track { background: ${colors.background}; }
    *::-webkit-scrollbar-thumb { background: #2a3d52; border-radius: 8px; }
  `;
  document.head.appendChild(style);
}

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    primary: colors.accent
  }
};

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function ListStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { fontWeight: 'bold' },
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen
        name="ListHome"
        component={ListScreen}
        options={{ title: 'Shopping List' }}
      />
      <Stack.Screen
        name="StoreSelect"
        component={StoreSelectScreen}
        options={{ title: 'Select Store' }}
      />
      <Stack.Screen
        name="Route"
        component={RouteScreen}
        options={{ title: 'Optimized Route' }}
      />
    </Stack.Navigator>
  );
}

function HistoryStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { fontWeight: 'bold' },
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen
        name="HistoryHome"
        component={HistoryScreen}
        options={{ title: 'History' }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const initStore = useGroceryStore((state) => state.initStore);
  const hydrated = useGroceryStore((state) => state.hydrated);

  useEffect(() => {
    initStore();
  }, [initStore]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style="light" />
      <Tab.Navigator
        sceneContainerStyle={{ backgroundColor: colors.background }}
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName = 'ellipse';
            if (route.name === 'Home') {
              iconName = focused ? 'list' : 'list-outline';
            } else if (route.name === 'History') {
              iconName = focused ? 'time' : 'time-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          headerShown: false
        })}
      >
        <Tab.Screen
          name="Home"
          component={ListStack}
          options={{ title: 'Shopping' }}
        />
        <Tab.Screen
          name="History"
          component={HistoryStack}
          options={{ title: 'History' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
