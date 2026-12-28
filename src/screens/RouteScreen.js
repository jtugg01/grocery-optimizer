import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import storesData from '../data/stores.json';
import { colors, radius } from '../theme';
import PressableScale from '../components/PressableScale';
import StoreMap from '../components/StoreMap';
import { buildDirections, summarizeDirections } from '../utils/directions';
import { LocationManager, ProductSearch, RouteOptions, SectionDetails } from '../components/MapExplorer';
import { formatDistance, optimizeRoute, registerLocation, renumber, routeFeet } from '../engines/mapDetails';
import CategoryEngine from '../engines/categoryEngine';
import RouteOptimizer from '../engines/routeOptimizer';

const categoryEngine = new CategoryEngine();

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

  const store = storesData.stores.find((entry) =>
    summary?.storeId ? entry.id === summary.storeId : entry.name === summary?.storeName
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [navigating, setNavigating] = useState(false);
  const [view, setView] = useState('map');
  const [panel, setPanel] = useState('details');
  const [selectedSection, setSelectedSection] = useState(null);
  const [highlightShelf, setHighlightShelf] = useState(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [routeMode, setRouteMode] = useState('shortest');
  const [remainingOnly, setRemainingOnly] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const wide = windowWidth >= 1100;
  const addItem = useGroceryStore((state) => state.addItem);
  const storeLocations = useGroceryStore((state) => state.storeLocations);
  const activeLocations = useGroceryStore((state) => state.activeLocations);
  const location = store
    ? storeLocations.find((entry) => entry.id === activeLocations[store.id] && entry.storeId === store.id) || null
    : null;
  const mapId = useMemo(
    () => (store ? registerLocation(store.id, location) : null),
    [store, location]
  );

  const linkedList = route.params?.listId && currentList?.id === route.params.listId ? currentList : null;
  const listItems = linkedList?.items;
  const [remainingSnapshot, setRemainingSnapshot] = useState(null);

  const baseRoute = useMemo(() => {
    if (!summary) return [];
    let source = summary.route;
    if (linkedList && store) {
      source = new RouteOptimizer(store, categoryEngine.categorizeList(listItems || [], store.id)).optimizeRoute();
    }
    if (!remainingOnly || !remainingSnapshot) return source;
    const excluded = new Set(remainingSnapshot);
    return renumber(
      source
        .map((step) => {
          if (!step.itemCount) return step;
          const items = step.items.filter((item) => !excluded.has(item.id));
          return { ...step, items, itemCount: items.length };
        })
        .filter((step) => step.section === 'entrance' || step.section === 'checkout' || step.itemCount > 0)
    );
  }, [summary, linkedList?.id, listItems, store, remainingOnly, remainingSnapshot]);

  const shortestRoute = useMemo(
    () => (mapId ? optimizeRoute(mapId, baseRoute) : baseRoute),
    [mapId, baseRoute]
  );
  const activeRoute = routeMode === 'shortest' ? shortestRoute : baseRoute;
  const standardFeet = useMemo(() => (mapId ? routeFeet(mapId, baseRoute) : 0), [mapId, baseRoute]);
  const shortestFeet = useMemo(() => (mapId ? routeFeet(mapId, shortestRoute) : 0), [mapId, shortestRoute]);

  const directions = useMemo(
    () => buildDirections(activeRoute, mapId),
    [activeRoute, mapId]
  );
  const overview = useMemo(() => summarizeDirections(directions), [directions]);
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
    if (view === 'map') {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const y = stepOffsets.current[index];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }
  };

  const goNext = () => {
    setSelectedSection(null);
    if (activeIndex < directions.length - 1) {
      const nextIndex = activeIndex + 1;
      setActiveIndex(nextIndex);
      scrollToStep(nextIndex);
      return;
    }
    navigation.goBack();
  };

  function renderSelection() {
    if (!store) return null;
    const id = selectedSection || (navigating ? activeStep?.section : null);
    const step = directions.find((entry) => entry.section === id);
    return (
      <View>
        <View style={styles.panelTabs}>
          {[['details', 'Details'], ['plan', 'Plan route'], ['location', 'Location']].map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: panel === key }}
              onPress={() => setPanel(key)}
              style={[styles.panelTab, panel === key && styles.panelTabOn]}
            >
              <Text style={[styles.panelTabText, panel === key && { color: '#FFFFFF' }]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {panel === 'details' ? (
          <>
            {!navigating ? (
              <ProductSearch
                store={store}
                mapId={mapId}
                onSelect={(result) => {
                  setSelectedSection(result.sectionId);
                  setHighlightShelf(result.shelfId || null);
                }}
              />
            ) : null}
            {id ? (
              <SectionDetails
                key={id}
                store={store}
                mapId={mapId}
                sectionId={id}
                step={step}
                checkedIds={checkedIds}
                onToggle={toggleItem}
                highlightShelf={highlightShelf}
                listItems={currentList?.items || []}
                onAddItem={linkedList && !navigating ? (name) => addItem(name) : null}
              />
            ) : (
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Your route</Text>
                <Text style={styles.sheetMeta}>
                  {packed} of {total} packed · Approx. {overview.distance} · Tap any section to see its shelves
                </Text>
              </View>
            )}
          </>
        ) : null}

        {panel === 'plan' ? (
          <RouteOptions
            mode={routeMode}
            onMode={setRouteMode}
            remainingOnly={remainingOnly}
            onRemainingOnly={(value) => {
              setRemainingOnly(value);
              setRemainingSnapshot(
                value ? (currentList?.items || []).filter((item) => item.checked).map((item) => item.id) : null
              );
            }}
            standardFeet={standardFeet}
            shortestFeet={shortestFeet}
            disabled={navigating}
          />
        ) : null}

        {panel === 'location' ? <LocationManager store={store} disabled={navigating} /> : null}
      </View>
    );
  }

  const remainingFeet = navigating
    ? directions.slice(activeIndex + 1).reduce((sum, step) => sum + (step.feet || 0), 0)
    : overview.feet;

  return (
    <View style={[styles.shell, wide && styles.shellWide]}>
      <View style={styles.topBar}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={MAPS.text} />
        </PressableScale>
        <View style={styles.topCopy}>
          <Text style={styles.eta}>{overview.minutes} min</Text>
          <Text style={styles.etaMeta}>
            {location ? location.name : summary.storeName} · {overview.stopCount} stops · Approx.{' '}
            {navigating ? `${formatDistance(remainingFeet)} remaining` : overview.distance}
          </Text>
        </View>
        {navigating ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Exit navigation"
            onPress={() => {
              setNavigating(false);
              setActiveIndex(0);
              setSelectedSection(null);
              setHighlightShelf(null);
            }}
            style={styles.exit}
          >
            <Text style={styles.exitText}>Exit</Text>
          </Pressable>
        ) : (
          <View style={styles.modeChip}>
            <Ionicons name="walk" size={16} color={MAPS.blue} />
          </View>
        )}
      </View>

      {navigating && activeStep ? (
        <View style={styles.navBanner}>
          <Ionicons name={iconFor(activeStep, false)} size={28} color="#FFFFFF" />
          <View style={styles.navCopy}>
            <Text style={styles.navKicker}>
              {activeStep.isEnd ? 'Arriving' : `Step ${activeIndex + 1} of ${directions.length}`}
            </Text>
            <Text style={styles.navInstruction}>{activeStep.instruction}</Text>
            {view === 'map' && activeStep.items.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bannerItems}>
                {activeStep.items.map((item) => {
                  const checked = checkedIds.has(item.id);
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      aria-checked={checked}
                      accessibilityLabel={item.name}
                      onPress={() => toggleItem(item.id)}
                      style={styles.bannerItem}
                    >
                      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={15} color="#FFFFFF" />
                      <Text style={[styles.navDetail, styles.bannerItemText, checked && styles.bannerItemChecked]}>
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={styles.navDetail}>{activeStep.detail}</Text>
            )}
          </View>
        </View>
      ) : null}

      <View style={styles.tabs}>
        {[['map', 'Map', 'map-outline'], ['steps', 'Directions', 'list-outline']].map(([id, label, icon]) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === id }}
            onPress={() => {
              setView(id);
              scrollRef.current?.scrollTo({ y: 0, animated: false });
            }}
            style={[styles.tab, view === id && styles.tabActive]}
          >
            <Ionicons name={icon} size={16} color={view === id ? MAPS.blue : MAPS.muted} />
            <Text style={[styles.tabText, view === id && styles.tabTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
      >
        {view === 'map' ? (
          <View style={wide ? styles.wideRow : null}>
            <View style={wide ? styles.wideMap : null}>
            <StoreMap
              store={store}
              mapId={mapId}
              route={activeRoute}
              activeIndex={activeIndex}
              navigating={navigating}
              selectedSection={selectedSection}
              highlightShelf={highlightShelf}
              checkedIds={checkedIds}
              availableHeight={viewportHeight}
              onSelectSection={(id) => {
                const index = directions.findIndex((step) => step.section === id);
                setHighlightShelf(null);
                setPanel('details');
                if (navigating && index >= 0) {
                  setActiveIndex(index);
                  setSelectedSection(null);
                } else {
                  setSelectedSection(id);
                }
              }}
            />
            </View>
            <View style={wide ? styles.widePanel : null}>
              {renderSelection()}
            </View>
          </View>
        ) : (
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
                    <Text style={styles.stepLeg}>
                      {step.distance ? `Approx. ${step.distance} · ` : ''}{step.legMinutes} min
                    </Text>
                  ) : null}
                  {active && step.segments && step.segments.length > 0 ? (
                    <View style={{ marginTop: 6, gap: 4 }}>
                      {step.segments.map((segment, segmentIndex) => (
                        <Text key={segmentIndex} style={styles.stepDetail}>
                          {segmentIndex + 1}. {segment.text}
                        </Text>
                      ))}
                    </View>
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
        )}
      </ScrollView>

      <View style={styles.footer}>
        {navigating ? (
          <View style={styles.navRow}>
            <PressableScale
              style={[styles.secondaryButton, activeIndex === 0 && styles.disabled]}
              onPress={() => {
                if (activeIndex === 0) return;
                const nextIndex = activeIndex - 1;
                setSelectedSection(null);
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
              setSelectedSection(null);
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
  if (step.isStart) return 'ellipse';
  if (step.isEnd) return 'flag';
  if (step.maneuver === 'left') return 'arrow-undo';
  if (step.maneuver === 'right') return 'arrow-redo';
  if (step.maneuver === 'around') return 'return-up-back';
  return 'arrow-up';
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center'
  },
  shellWide: {
    maxWidth: 1180
  },
  wideRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16
  },
  wideMap: {
    flex: 1.7,
    minWidth: 0
  },
  widePanel: {
    flex: 1,
    minWidth: 0
  },
  panelTabs: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10
  },
  panelTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: MAPS.line
  },
  panelTabOn: {
    backgroundColor: '#1A73E8',
    borderColor: '#1A73E8'
  },
  panelTabText: {
    color: MAPS.text,
    fontSize: 13,
    fontWeight: '600'
  },
  exit: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: MAPS.line
  },
  exitText: {
    color: MAPS.text,
    fontWeight: '700'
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
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  navCopy: {
    flex: 1
  },
  bannerItems: {
    gap: 12,
    paddingTop: 4
  },
  bannerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2
  },
  bannerItemText: {
    marginTop: 0,
    textTransform: 'capitalize'
  },
  bannerItemChecked: {
    textDecorationLine: 'line-through'
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#E8EAED'
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9
  },
  tabActive: {
    backgroundColor: '#FFFFFF'
  },
  tabText: {
    color: MAPS.muted,
    fontWeight: '600',
    fontSize: 14
  },
  tabTextActive: {
    color: MAPS.blue
  },
  navKicker: {
    color: '#D2E3FC',
    fontWeight: '700',
    marginBottom: 4
  },
  navInstruction: {
    color: '#FFFFFF',
    fontSize: 18,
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
