import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import { colors, radius } from '../theme';
import PressableScale from '../components/PressableScale';
import StoreMap from '../components/StoreMap';
import { buildDirections, summarizeDirections } from '../utils/directions';

const MAPS = {
  blue: '#1A73E8',
  blueSoft: '#E8F0FE',
  green: '#188038',
  red: '#D93025',
  sheet: '#FFFFFF',
  line: '#DADCE0',
  text: '#202124',
  muted: '#5F6368'
};

export default function RouteScreen({ route, navigation }) {
  const summary = route.params?.summary;
  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const toggleItem = useGroceryStore((state) => state.toggleItem);
  const currentList = lists.find((list) => list.id === currentListId);
  const checkedIds = new Set(
    (currentList?.items || []).filter((item) => item.checked).map((item) => item.id)
  );

  const directions = useMemo(() => buildDirections(summary?.route || []), [summary]);
  const overview = useMemo(() => summarizeDirections(directions), [directions]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [navigating, setNavigating] = useState(false);
  const scrollRef = useRef(null);
  const stepOffsets = useRef({});

  useEffect(() => {
    navigation.setOptions({ title: 'Directions' });
  }, [navigation]);

  if (!summary) {
    return (
      <View style={styles.shell}>
        <Text style={styles.emptyText}>Build a route from your list first.</Text>
      </View>
    );
  }

  const activeStep = directions[Math.min(activeIndex, Math.max(directions.length - 1, 0))];
  const packed = (currentList?.items || []).filter((item) => item.checked).length;
  const total = currentList?.items.length || summary.totalItems;

  const scrollToStep = (index) => {
    const y = stepOffsets.current[index];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }
  };

  const goNext = () => {
    if (activeIndex < directions.length - 1) {
      const nextIndex = activeIndex + 1;
      setActiveIndex(nextIndex);
      scrollToStep(nextIndex);
      return;
    }
    navigation.goBack();
  };

  return (
    <View style={styles.shell}>
      <View style={styles.topBar}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={MAPS.text} />
        </PressableScale>
        <View style={styles.topCopy}>
          <Text style={styles.eta}>{overview.minutes} min</Text>
          <Text style={styles.etaMeta}>
            Walking · {summary.storeName} · {overview.stopCount} stops
          </Text>
        </View>
        <View style={styles.modeChip}>
          <Ionicons name="walk" size={16} color={MAPS.blue} />
        </View>
      </View>

      {navigating && activeStep ? (
        <View style={styles.navBanner}>
          <Text style={styles.navKicker}>
            {activeStep.isEnd ? 'Arriving' : `Step ${activeIndex + 1} of ${directions.length}`}
          </Text>
          <Text style={styles.navInstruction}>{activeStep.instruction}</Text>
          <Text style={styles.navDetail}>{activeStep.detail}</Text>
        </View>
      ) : null}

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <StoreMap
          route={summary.route}
          activeSection={navigating ? activeStep?.section : summary.route[0]?.section}
        />

        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Directions</Text>
            <Text style={styles.sheetMeta}>{packed} of {total} packed · {overview.label}</Text>
          </View>

          {directions.map((step, index) => {
            const active = navigating && index === activeIndex;
            const done = step.itemCount > 0 && step.items.every((item) => checkedIds.has(item.id));
            return (
              <PressableScale
                key={`${step.section}-${index}`}
                style={[styles.step, active && styles.stepActive]}
                onPress={() => {
                  setActiveIndex(index);
                  setNavigating(true);
                  scrollToStep(index);
                }}
                onLayout={(event) => {
                  stepOffsets.current[index] = event.nativeEvent.layout.y;
                }}
              >
                <View style={styles.stepRail}>
                  <View
                    style={[
                      styles.stepIcon,
                      step.isStart && styles.stepIconStart,
                      step.isEnd && styles.stepIconEnd,
                      done && styles.stepIconDone
                    ]}
                  >
                    <Ionicons
                      name={iconFor(step, done)}
                      size={14}
                      color="#FFFFFF"
                    />
                  </View>
                  {index < directions.length - 1 ? <View style={styles.stepLine} /> : null}
                </View>
                <View style={styles.stepCopy}>
                  <Text style={styles.stepInstruction}>{step.instruction}</Text>
                  <Text style={styles.stepDetail}>{step.detail}</Text>
                  {step.legMinutes > 0 ? (
                    <Text style={styles.stepLeg}>{step.legMinutes} min</Text>
                  ) : null}
                  {step.itemCount > 0 ? (
                    <View style={styles.itemList}>
                      {step.items.map((routeItem) => {
                        const checked = checkedIds.has(routeItem.id);
                        return (
                          <PressableScale
                            key={routeItem.id}
                            style={styles.itemRow}
                            onPress={() => toggleItem(routeItem.id)}
                          >
                            <Ionicons
                              name={checked ? 'checkbox' : 'square-outline'}
                              size={18}
                              color={checked ? MAPS.green : MAPS.muted}
                            />
                            <Text style={[styles.itemName, checked && styles.itemNameChecked]}>
                              {routeItem.name}
                            </Text>
                          </PressableScale>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {navigating ? (
          <View style={styles.navRow}>
            <PressableScale
              style={[styles.secondaryButton, activeIndex === 0 && styles.disabled]}
              onPress={() => {
                if (activeIndex === 0) return;
                const nextIndex = activeIndex - 1;
                setActiveIndex(nextIndex);
                scrollToStep(nextIndex);
              }}
            >
              <Text style={styles.secondaryButtonText}>Previous</Text>
            </PressableScale>
            <PressableScale style={styles.primaryButton} onPress={goNext}>
              <Text style={styles.primaryButtonText}>
                {activeIndex === directions.length - 1 ? 'Done' : 'Next'}
              </Text>
            </PressableScale>
          </View>
        ) : (
          <PressableScale
            style={styles.primaryButton}
            onPress={() => {
              setActiveIndex(0);
              setNavigating(true);
              scrollToStep(0);
            }}
          >
            <Ionicons name="navigate" size={18} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Start</Text>
          </PressableScale>
        )}
      </View>
    </View>
  );
}

function iconFor(step, done) {
  if (done) return 'checkmark';
  if (step.maneuver === 'start') return 'ellipse';
  if (step.maneuver === 'arrive') return 'flag';
  return 'walk';
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center'
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 12
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: MAPS.sheet,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: MAPS.line
  },
  topCopy: {
    flex: 1
  },
  eta: {
    color: MAPS.text,
    fontSize: 28,
    fontWeight: '700'
  },
  etaMeta: {
    color: MAPS.muted,
    marginTop: 2
  },
  modeChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: MAPS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navBanner: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: MAPS.blue,
    borderRadius: radius.md,
    padding: 14
  },
  navKicker: {
    color: '#D2E3FC',
    fontWeight: '700',
    marginBottom: 4
  },
  navInstruction: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700'
  },
  navDetail: {
    color: '#E8F0FE',
    marginTop: 4
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 16
  },
  sheet: {
    backgroundColor: MAPS.sheet,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: MAPS.line
  },
  sheetHeader: {
    marginBottom: 8
  },
  sheetTitle: {
    color: MAPS.text,
    fontSize: 18,
    fontWeight: '700'
  },
  sheetMeta: {
    color: MAPS.muted,
    marginTop: 2
  },
  step: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderRadius: 12
  },
  stepActive: {
    backgroundColor: MAPS.blueSoft
  },
  stepRail: {
    width: 28,
    alignItems: 'center'
  },
  stepIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: MAPS.blue,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepIconStart: {
    backgroundColor: MAPS.green
  },
  stepIconEnd: {
    backgroundColor: MAPS.red
  },
  stepIconDone: {
    backgroundColor: MAPS.green
  },
  stepLine: {
    width: 3,
    flex: 1,
    minHeight: 28,
    backgroundColor: MAPS.blue,
    marginTop: 4,
    borderRadius: 2
  },
  stepCopy: {
    flex: 1,
    paddingLeft: 8,
    paddingBottom: 8
  },
  stepInstruction: {
    color: MAPS.text,
    fontSize: 16,
    fontWeight: '700'
  },
  stepDetail: {
    color: MAPS.muted,
    marginTop: 2,
  },
  stepLeg: {
    color: MAPS.blue,
    marginTop: 4,
    fontWeight: '600',
    fontSize: 12
  },
  itemList: {
    marginTop: 8
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6
  },
  itemName: {
    color: MAPS.text,
    textTransform: 'capitalize'
  },
  itemNameChecked: {
    color: MAPS.muted,
    textDecorationLine: 'line-through'
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8
  },
  navRow: {
    flexDirection: 'row',
    gap: 10
  },
  primaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: MAPS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16
  },
  secondaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MAPS.line,
    backgroundColor: MAPS.sheet,
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryButtonText: {
    color: MAPS.text,
    fontWeight: '700'
  },
  disabled: {
    opacity: 0.4
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40
  }
});
