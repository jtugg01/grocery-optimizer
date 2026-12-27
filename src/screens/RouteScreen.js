import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import { colors, fonts, radius } from '../theme';
import Screen from '../components/Screen';
import FadeIn from '../components/FadeIn';
import PressableScale from '../components/PressableScale';
import ProgressBar from '../components/ProgressBar';

export default function RouteScreen({ route, navigation }) {
  const summary = route.params?.summary;
  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const toggleItem = useGroceryStore((state) => state.toggleItem);
  const currentList = lists.find((list) => list.id === currentListId);
  const checkedIds = new Set(
    (currentList?.items || []).filter((item) => item.checked).map((item) => item.id)
  );

  const stops = useMemo(
    () => (summary?.route || []).filter((step) => step.itemCount > 0),
    [summary]
  );
  const [mode, setMode] = useState('shop');
  const [stopIndex, setStopIndex] = useState(0);

  useEffect(() => {
    navigation.setOptions({ title: mode === 'shop' ? 'Shop this stop' : 'Full path' });
  }, [mode, navigation]);

  if (!summary) {
    return (
      <Screen title="Route" onBack={() => navigation.goBack()}>
        <Text style={styles.emptyText}>Build a route from your list first.</Text>
      </Screen>
    );
  }

  const currentStop = stops[Math.min(stopIndex, Math.max(stops.length - 1, 0))];
  const packed = (currentList?.items || []).filter((item) => item.checked).length;
  const total = currentList?.items.length || summary.totalItems;

  const goNext = () => {
    if (stopIndex < stops.length - 1) {
      setStopIndex(stopIndex + 1);
      return;
    }
    navigation.goBack();
  };

  return (
    <Screen
      title={mode === 'shop' ? 'Shop this stop' : 'Full path'}
      subtitle={`${summary.storeName} · about ${summary.estimatedTime.estimatedTimeSaved} saved`}
      onBack={() => navigation.goBack()}
      action={
        <PressableScale
          style={styles.modeButton}
          onPress={() => setMode(mode === 'shop' ? 'path' : 'shop')}
        >
          <Text style={styles.modeButtonText}>{mode === 'shop' ? 'Path' : 'Shop'}</Text>
        </PressableScale>
      }
    >
      <View style={styles.progressBlock}>
        <Text style={styles.progressLabel}>{packed} of {total} packed</Text>
        <ProgressBar progress={total ? packed / total : 0} />
      </View>

      {mode === 'shop' && currentStop ? (
        <ScrollView style={styles.pathList} contentContainerStyle={styles.shopScroll}>
        <FadeIn key={currentStop.section} style={styles.shopCard}>
          <Text style={styles.stopCount}>Stop {stopIndex + 1} of {stops.length}</Text>
          <Text style={styles.stopName}>{currentStop.sectionName}</Text>
          {currentStop.items.map((routeItem) => {
            const checked = checkedIds.has(routeItem.id);
            return (
              <PressableScale
                key={routeItem.id}
                style={[styles.shopItem, checked && styles.shopItemOn]}
                onPress={() => toggleItem(routeItem.id)}
              >
                <View style={[styles.check, checked && styles.checkOn]}>
                  {checked ? <Ionicons name="checkmark" size={14} color={colors.onAccent} /> : null}
                </View>
                <Text style={[styles.shopItemText, checked && styles.shopItemTextOn]}>
                  {routeItem.name}
                </Text>
              </PressableScale>
            );
          })}
          <View style={styles.shopNav}>
            <PressableScale
              style={[styles.navButton, stopIndex === 0 && styles.navButtonDisabled]}
              onPress={() => stopIndex > 0 && setStopIndex(stopIndex - 1)}
            >
              <Text style={styles.navButtonText}>Back</Text>
            </PressableScale>
            <PressableScale style={styles.nextButton} onPress={goNext}>
              <Text style={styles.nextButtonText}>
                {stopIndex === stops.length - 1 ? 'Finish' : 'Next stop'}
              </Text>
            </PressableScale>
          </View>
        </FadeIn>
        </ScrollView>
      ) : (
        <ScrollView style={styles.pathList}>
          {summary.route.map((step, index) => {
            const sectionDone = step.itemCount > 0 && step.items.every((routeItem) => checkedIds.has(routeItem.id));
            return (
              <FadeIn key={`${step.section}-${index}`} delay={index * 40}>
                <View style={[styles.pathCard, sectionDone && styles.pathCardDone]}>
                  <Text style={styles.pathOrder}>{step.order}</Text>
                  <View style={styles.pathCopy}>
                    <Text style={styles.pathName}>{step.sectionName}</Text>
                    {step.itemCount > 0 && (
                      <Text style={styles.pathItems}>
                        {step.items.map((routeItem) => routeItem.name).join(' · ')}
                      </Text>
                    )}
                  </View>
                </View>
              </FadeIn>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  modeButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.line
  },
  modeButtonText: {
    color: colors.accent,
    fontWeight: '700'
  },
  progressBlock: {
    marginBottom: 16
  },
  progressLabel: {
    color: colors.muted,
    marginBottom: 8
  },
  shopScroll: {
    paddingBottom: 20
  },
  shopCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line
  },
  stopCount: {
    color: colors.warm,
    fontWeight: '700',
    marginBottom: 6
  },
  stopName: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontSize: 30,
    marginBottom: 18
  },
  shopItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line
  },
  shopItemOn: {
    opacity: 0.7
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.accent,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkOn: {
    backgroundColor: colors.accent
  },
  shopItemText: {
    color: colors.ink,
    fontSize: 18,
    textTransform: 'capitalize'
  },
  shopItemTextOn: {
    textDecorationLine: 'line-through',
    color: colors.muted
  },
  shopNav: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    paddingTop: 8
  },
  navButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16
  },
  navButtonDisabled: {
    opacity: 0.4
  },
  navButtonText: {
    color: colors.ink,
    fontWeight: '700'
  },
  nextButton: {
    flex: 1.4,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16
  },
  nextButtonText: {
    color: colors.onAccent,
    fontWeight: '700'
  },
  pathList: {
    flex: 1
  },
  pathCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line
  },
  pathCardDone: {
    backgroundColor: colors.accentSoft
  },
  pathOrder: {
    color: colors.accent,
    fontWeight: '800',
    width: 22
  },
  pathCopy: {
    flex: 1
  },
  pathName: {
    color: colors.ink,
    fontWeight: '700',
    marginBottom: 4
  },
  pathItems: {
    color: colors.muted,
    textTransform: 'capitalize'
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40
  }
});
