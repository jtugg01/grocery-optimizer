import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

export default function AppTabBar({ state, descriptors, navigation }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = descriptors[route.key].options.title || route.name;
          const icon = route.name === 'Home'
            ? (focused ? 'basket' : 'basket-outline')
            : (focused ? 'time' : 'time-outline');

          return (
            <TabItem
              key={route.key}
              focused={focused}
              label={label}
              icon={icon}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({ focused, label, icon, onPress }) {
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: false,
      speed: 18,
      bounciness: 6
    }).start();
  }, [focused, progress]);

  return (
    <Pressable onPress={onPress} style={styles.item}>
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ['rgba(44,107,74,0)', colors.accentSoft]
            })
          }
        ]}
      >
        <Ionicons name={icon} size={18} color={focused ? colors.accent : colors.muted} />
        <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.line
  },
  item: {
    flex: 1
  },
  pill: {
    minHeight: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600'
  },
  labelActive: {
    color: colors.accent
  }
});
