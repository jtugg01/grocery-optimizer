/**
 * Main App Component
 * Grocery Route Optimizer
 */

import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useGroceryStore } from './src/store';

// Screens
import ListScreen from './src/screens/ListScreen';
import RouteScreen from './src/screens/RouteScreen';
import StoreSelectScreen from './src/screens/StoreSelectScreen';
import HistoryScreen from './src/screens/HistoryScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function ListStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1a1a1a' },
        headerTintColor: '#00d4ff',
        headerTitleStyle: { fontWeight: 'bold' }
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

export default function App() {
  const initStore = useGroceryStore(state => state.initStore);

  useEffect(() => {
    initStore();
  }, []);

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === 'Home') {
              iconName = focused ? 'list' : 'list-outline';
            } else if (route.name === 'History') {
              iconName = focused ? 'time' : 'time-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#00d4ff',
          tabBarInactiveTintColor: '#666',
          tabBarStyle: { backgroundColor: '#1a1a1a', borderTopColor: '#333' },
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
          component={HistoryScreen}
          options={{ title: 'History' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
