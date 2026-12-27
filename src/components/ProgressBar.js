import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors, radius } from '../theme';

export default function ProgressBar({ progress = 0 }) {
  const width = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.max(0, Math.min(1, progress)),
      duration: 280,
      useNativeDriver: false
    }).start();
  }, [progress, width]);

  return (
    <View
      style={{
        height: 8,
        borderRadius: radius.pill,
        backgroundColor: '#DDD4C4',
        overflow: 'hidden'
      }}
    >
      <Animated.View
        style={{
          height: '100%',
          width: width.interpolate({
            inputRange: [0, 1],
            outputRange: ['0%', '100%']
          }),
          backgroundColor: colors.accent,
          borderRadius: radius.pill
        }}
      />
    </View>
  );
}
