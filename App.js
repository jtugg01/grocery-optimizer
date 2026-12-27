import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';

import { useGroceryStore } from './src/store';
import { colors } from './src/theme';
import AppTabBar from './src/components/AppTabBar';
import ListScreen from './src/screens/ListScreen';
import RouteScreen from './src/screens/RouteScreen';
import StoreSelectScreen from './src/screens/StoreSelectScreen';
import HistoryScreen from './src/screens/HistoryScreen';

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    html, body, #root { background: ${colors.background}; }
    * { scrollbar-width: thin; scrollbar-color: ${colors.line} ${colors.background}; }
    *::-webkit-scrollbar { width: 8px; height: 8px; }
    *::-webkit-scrollbar-track { background: ${colors.background}; }
    *::-webkit-scrollbar-thumb { background: ${colors.line}; border-radius: 8px; }
  `;
  document.head.appendChild(style);
}

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    primary: colors.accent
  }
};

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function ListStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right'
      }}
    >
      <Stack.Screen name="ListHome" component={ListScreen} options={{ title: 'Today’s list' }} />
      <Stack.Screen name="StoreSelect" component={StoreSelectScreen} options={{ title: 'Choose a store' }} />
      <Stack.Screen name="Route" component={RouteScreen} options={{ title: 'Shop this stop' }} />
    </Stack.Navigator>
  );
}

function HistoryStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen name="HistoryHome" component={HistoryScreen} options={{ title: 'Past lists' }} />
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
      <StatusBar style="dark" />
      <Tab.Navigator
        tabBar={(props) => <AppTabBar {...props} />}
        sceneContainerStyle={{ backgroundColor: colors.background }}
        screenOptions={{ headerShown: false }}
      >
        <Tab.Screen name="Home" component={ListStack} options={{ title: 'Shop' }} />
        <Tab.Screen name="History" component={HistoryStack} options={{ title: 'History' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
