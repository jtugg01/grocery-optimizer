import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { radius } from '../theme';

const MAP = {
  land: '#E8F0EA',
  path: '#1A73E8',
  road: '#FFFFFF',
  ink: '#202124',
  muted: '#5F6368'
};

export default function StoreMap({ route = [], activeSection }) {
  const pulse = useRef(new Animated.Value(0.5)).current;
  const stops = route.filter((step) => step.section);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 900, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.map}>
      <View style={styles.mapHeader}>
        <Text style={styles.mapLabel}>Route preview</Text>
        <Text style={styles.mapHint}>Entrance to checkout</Text>
      </View>
      <View style={styles.path}>
        {stops.map((step, index) => {
          const active = activeSection === step.section;
          const start = step.section === 'entrance';
          const end = step.section === 'checkout';
          return (
            <View key={`${step.section}-${index}`} style={styles.stop}>
              {index > 0 ? <View style={styles.connector} /> : null}
              <View style={styles.markerWrap}>
                {active ? <Animated.View style={[styles.pulse, { opacity: pulse }]} /> : null}
                <View
                  style={[
                    styles.marker,
                    start && styles.markerStart,
                    end && styles.markerEnd,
                    active && styles.markerActive
                  ]}
                />
              </View>
              <Text style={[styles.stopName, active && styles.stopNameActive]} numberOfLines={2}>
                {step.sectionName}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    backgroundColor: MAP.land,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#D5E3D1'
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  mapLabel: {
    color: MAP.ink,
    fontWeight: '700'
  },
  mapHint: {
    color: MAP.muted,
    fontSize: 12
  },
  path: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 8
  },
  stop: {
    width: 88,
    alignItems: 'center'
  },
  connector: {
    position: 'absolute',
    top: 10,
    right: 52,
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: MAP.path
  },
  markerWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },
  pulse: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: MAP.path
  },
  marker: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: MAP.path,
    borderWidth: 2,
    borderColor: MAP.road
  },
  markerStart: {
    backgroundColor: '#188038'
  },
  markerEnd: {
    backgroundColor: '#D93025'
  },
  markerActive: {
    width: 14,
    height: 14,
    borderRadius: 7
  },
  stopName: {
    color: MAP.ink,
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600'
  },
  stopNameActive: {
    color: MAP.path
  }
});
