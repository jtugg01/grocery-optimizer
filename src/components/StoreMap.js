import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import floorPlans from '../data/floorPlans';
import { buildMapLegs } from '../engines/floorMap';
import { getFacilities, getShelves, locateItem, registerLocation } from '../engines/mapDetails';
import { useGroceryStore } from '../store';

const BLUE = '#1A73E8';

const COLORS = {
  produce: ['#DCEFD5', '#8FC184'],
  floral: ['#F8E1ED', '#DCAAC5'],
  bakery: ['#FCEBCB', '#E2C28E'],
  bread: ['#FCEBCB', '#E2C28E'],
  deli: ['#FBE3D5', '#E4B49B'],
  meat: ['#F8DDDA', '#DFA9A3'],
  seafood: ['#D8EEF5', '#9BC9D8'],
  dairy: ['#DDEAF9', '#A8C5E6'],
  frozen: ['#D9EFF2', '#9CCBD3'],
  pharmacy: ['#EAE2F6', '#C0AEE0']
};

const SHORT_NAMES = {
  meat: 'Meat',
  frozen: 'Frozen',
  grocery_entrance: 'Grocery',
  bread: 'Bakery'
};

const COMPACT_AISLES = {
  'Snacks & Cereal': 'Snacks',
  'Canned Goods': 'Canned',
  'Pasta & Grains': 'Pasta',
  'Pasta & Rice': 'Pasta',
  'Baking & Cooking': 'Baking',
  'Health & Beauty': 'Health',
  'Household & Pets': 'Home',
  'Pets & Garden': 'Pets',
  'Condiments & Sauces': 'Sauces'
};

function sectionName(store, id) {
  if (id === 'uncategorized') return 'Other items';
  return store.layout[id]?.name || id;
}

function ShelfDetails({ store, sectionId, section, mapId, step, checkedIds, highlightShelf, color }) {
  const shelves = getShelves(store, sectionId, mapId);
  if (!shelves.length) return null;
  const needed = new Set();
  const collected = new Set();
  (step?.items || []).forEach((item) => {
    const shelf = locateItem(store, sectionId, item.name, mapId);
    if (!shelf) return;
    if (checkedIds && checkedIds.has(item.id)) collected.add(shelf.id);
    else needed.add(shelf.id);
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {shelves.map((shelf) => {
        const highlighted = needed.has(shelf.id) || highlightShelf === shelf.id;
        const fill = highlightShelf === shelf.id
          ? '#F9AB00'
          : needed.has(shelf.id)
            ? BLUE
            : collected.has(shelf.id)
              ? '#188038'
              : color;
        const start = (shelf.bayIndex * 100) / 3;
        let position;
        if (section.kind === 'vertical') {
          position = {
            top: `${start + 1}%`,
            height: '31%',
            width: '18%',
            ...(shelf.sideIndex === 0 ? { left: 0 } : { right: 0 })
          };
        } else if (section.kind === 'horizontal') {
          position = {
            left: `${start + 1}%`,
            width: '31%',
            height: '18%',
            ...(shelf.sideIndex === 0 ? { top: 0 } : { bottom: 0 })
          };
        } else {
          const tall = section.rect[3] > section.rect[2] * 1.5;
          const onLeft = section.rect[0] < 10;
          position = tall
            ? {
                top: `${start + 2}%`,
                height: '29%',
                width: 5,
                ...(onLeft ? { left: 1 } : { right: 1 })
              }
            : { left: `${start + 2}%`, width: '29%', top: 2, height: 4 };
        }
        return (
          <View
            key={shelf.id}
            style={{
              position: 'absolute',
              backgroundColor: fill,
              borderRadius: 2,
              ...position
            }}
          />
        );
      })}
    </View>
  );
}

function Segment({ a, b, width, height, color, thickness }) {
  const ax = (a[0] / 100) * width;
  const ay = (a[1] / 100) * height;
  const bx = (b[0] / 100) * width;
  const by = (b[1] / 100) * height;
  const horizontal = a[1] === b[1];
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: Math.min(ax, bx) - thickness / 2,
        top: Math.min(ay, by) - thickness / 2,
        width: horizontal ? Math.abs(bx - ax) + thickness : thickness,
        height: horizontal ? thickness : Math.abs(by - ay) + thickness,
        backgroundColor: color,
        borderRadius: thickness / 2
      }}
    />
  );
}

function LocationMarker({ legs, activeIndex, width, height }) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const previous = useRef(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(Boolean(value));
    }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      pulse.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);

  useEffect(() => {
    const leg = legs[activeIndex] || [];
    const end = leg[leg.length - 1];
    if (!end || !width || !height) return undefined;

    const px = (point) => (point[0] / 100) * width;
    const py = (point) => (point[1] / 100) * height;
    const prev = previous.current;
    previous.current = activeIndex;

    x.stopAnimation();
    y.stopAnimation();

    const forward = prev !== null && activeIndex === prev + 1 && leg.length > 1;
    if (!forward || reduced) {
      x.setValue(px(end));
      y.setValue(py(end));
      return undefined;
    }

    x.setValue(px(leg[0]));
    y.setValue(py(leg[0]));
    const lengths = leg.slice(1).map((point, i) =>
      Math.abs(px(point) - px(leg[i])) + Math.abs(py(point) - py(leg[i]))
    );
    const total = lengths.reduce((sum, value) => sum + value, 0) || 1;
    const animation = Animated.sequence(
      leg.slice(1).map((point, i) => {
        const duration = Math.max(40, (650 * lengths[i]) / total);
        return Animated.parallel([
          Animated.timing(x, { toValue: px(point), duration, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(y, { toValue: py(point), duration, easing: Easing.linear, useNativeDriver: true })
        ]);
      })
    );
    animation.start();
    return () => animation.stop();
  }, [activeIndex, legs, width, height, reduced, x, y]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.location, { transform: [{ translateX: x }, { translateY: y }] }]}
    >
      <Animated.View
        style={[
          styles.pulse,
          {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.8] }) }]
          }
        ]}
      />
      <View style={styles.dot} />
    </Animated.View>
  );
}

export default function StoreMap({
  store,
  route = [],
  activeIndex = 0,
  navigating = false,
  selectedSection = null,
  onSelectSection,
  checkedIds,
  availableHeight = 0,
  mapId = null,
  highlightShelf = null
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState({ shelves: true, facilities: true, arrows: true });
  const { height: windowHeight } = useWindowDimensions();
  const savedLocation = useGroceryStore((state) =>
    store
      ? state.storeLocations.find(
          (location) => location.id === state.activeLocations[store.id] && location.storeId === store.id
        ) || null
      : null
  );
  const savedMapId = useMemo(
    () => (store ? registerLocation(store.id, savedLocation) : null),
    [store, savedLocation]
  );
  const effectiveMapId = mapId && floorPlans[mapId] ? mapId : savedMapId;
  const plan = floorPlans[effectiveMapId];
  const legs = useMemo(
    () => (store ? buildMapLegs(effectiveMapId, route) : []),
    [store, effectiveMapId, route]
  );

  if (!store || !plan) return null;

  const innerWidth = Math.max(0, containerWidth - 16);
  const ratio = innerWidth < 480 ? 0.78 : 1.3;
  let baseWidth = innerWidth;
  let baseHeight = baseWidth / ratio;
  const reserved = navigating ? 440 : 380;
  const maxHeight = availableHeight > 0
    ? Math.max(260, availableHeight - 104)
    : Math.max(innerWidth < 480 ? 340 : 320, windowHeight - reserved);
  if (baseHeight > maxHeight) {
    baseHeight = maxHeight;
    if (innerWidth < 480) {
      baseWidth = baseHeight * ratio;
    }
  }
  const width = zoomed ? baseWidth * 1.6 : baseWidth;
  const height = zoomed ? baseHeight * 1.6 : baseHeight;

  const routeIndex = new Map(route.map((step, index) => [step.section, index]));
  const small = width < 480;

  const renderLegs = (filter, color, thickness, prefix) =>
    legs.map((leg, index) => {
      if (index === 0 || !filter(index)) return null;
      return leg.slice(1).map((point, i) => (
        <Segment
          key={`${prefix}-${index}-${i}`}
          a={leg[i]}
          b={point}
          width={width}
          height={height}
          color={color}
          thickness={thickness}
        />
      ));
    });

  return (
    <View
      style={styles.card}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title} numberOfLines={1}>
          {(!mapId || mapId === savedMapId) && savedLocation ? savedLocation.name : store.name} store map
        </Text>
          <Text style={styles.subtitle}>Overhead view · illustrative layout</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Map layers"
          accessibilityState={{ expanded: layersOpen }}
          onPress={() => setLayersOpen((value) => !value)}
          style={[styles.zoom, layersOpen && { backgroundColor: '#E8F0FE' }]}
        >
          <Ionicons name="layers-outline" size={18} color="#202124" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zoomed ? 'Fit map to screen' : 'Zoom in on map'}
          onPress={() => setZoomed((value) => !value)}
          style={styles.zoom}
        >
          <Ionicons name={zoomed ? 'contract' : 'expand'} size={18} color="#202124" />
          <Text style={styles.zoomText}>{zoomed ? 'Fit' : 'Zoom'}</Text>
        </Pressable>
      </View>

      {layersOpen ? (
        <View style={styles.layers}>
          {[['shelves', 'Shelves'], ['facilities', 'Facilities'], ['arrows', 'Direction arrows']].map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: layers[id] }}
              aria-checked={layers[id]}
              onPress={() => setLayers((value) => ({ ...value, [id]: !value[id] }))}
              style={[styles.layerChip, layers[id] && styles.layerChipOn]}
            >
              <Ionicons
                name={layers[id] ? 'checkmark-circle' : 'ellipse-outline'}
                size={14}
                color={layers[id] ? BLUE : '#5F6368'}
              />
              <Text style={styles.layerText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {containerWidth > 0 ? (
        <ScrollView
          horizontal
          scrollEnabled={zoomed}
          showsHorizontalScrollIndicator={zoomed}
          contentContainerStyle={styles.mapScroll}
        >
          <View style={[styles.floor, { width, height }]}>
            {Object.entries(plan.sections).map(([id, section]) => {
              const [x, y, w, h] = section.rect;
              const pw = (w / 100) * width;
              const ph = (h / 100) * height;
              const index = routeIndex.get(id);
              const step = index === undefined ? null : route[index];
              const active = (navigating && index === activeIndex) || selectedSection === id;
              const [fill, border] = COLORS[id] || (section.kind === 'door'
                ? (id === 'checkout' ? ['#FCE8E6', '#E8A39D'] : ['#DDEFE0', '#91C69B'])
                : ['#FFFFFF', '#C9CDD1']);
              const name = sectionName(store, id);
              const vertical = section.kind === 'vertical';

              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}${step && step.itemCount ? `, ${step.itemCount} items` : ''}`}
                  onPress={() => onSelectSection?.(id)}
                  style={[
                    styles.section,
                    {
                      left: (x / 100) * width,
                      top: (y / 100) * height,
                      width: pw,
                      height: ph,
                      backgroundColor: step && step.itemCount > 0 && !COLORS[id] ? '#E8F0FE' : fill,
                      borderColor: active ? BLUE : step && step.itemCount > 0 ? '#8AB4F8' : border,
                      borderWidth: active ? 2 : 1
                    },
                    vertical && {
                      borderLeftWidth: small ? 3 : 5,
                      borderRightWidth: small ? 3 : 5,
                      borderLeftColor: active ? BLUE : '#B8B2A6',
                      borderRightColor: active ? BLUE : '#B8B2A6'
                    },
                    section.kind === 'horizontal' && {
                      borderTopWidth: small ? 3 : 5,
                      borderBottomWidth: small ? 3 : 5,
                      borderTopColor: active ? BLUE : '#B8B2A6',
                      borderBottomColor: active ? BLUE : '#B8B2A6'
                    }
                  ]}
                >
                  {layers.shelves && section.kind !== 'door' ? (
                    <ShelfDetails
                      store={store}
                      sectionId={id}
                      section={section}
                      mapId={effectiveMapId}
                      step={step}
                      checkedIds={checkedIds}
                      highlightShelf={highlightShelf}
                      color={COLORS[id] ? COLORS[id][1] : '#C9C2B3'}
                    />
                  ) : null}
                </Pressable>
              );
            })}

            {layers.facilities ? getFacilities(effectiveMapId).map((facility) => {
              const [x, y, w, h] = facility.rect;
              return (
                <View
                  key={facility.id}
                  pointerEvents="none"
                  accessibilityLabel={facility.name}
                  style={[
                    styles.facility,
                    {
                      left: (x / 100) * width,
                      top: (y / 100) * height,
                      width: (w / 100) * width,
                      height: (h / 100) * height
                    }
                  ]}
                >
                  {(w / 100) * width >= 70 ? (
                    <Ionicons
                      name={facility.name === 'Carts' ? 'cart-outline' : facility.name === 'Restrooms' ? 'man-outline' : facility.name === 'Food court' ? 'restaurant-outline' : 'refresh-outline'}
                      size={13}
                      color="#5F6368"
                    />
                  ) : null}
                  <Text numberOfLines={1} style={[styles.facilityText, { fontSize: small ? 7.5 : 10 }]}>
                    {(w / 100) * width < 70
                      ? ({ Restrooms: 'WC', Recycling: 'Bins', 'Food court': 'Food' }[facility.name] || facility.name)
                      : facility.name}
                  </Text>
                </View>
              );
            }) : null}

            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {renderLegs(() => true, '#FFFFFF', 8, 'casing')}
              {renderLegs((i) => !navigating || i > activeIndex, '#4C8DF6', 4.5, 'remaining')}
              {navigating ? renderLegs((i) => i < activeIndex, '#A0A6AD', 4, 'done') : null}
              {navigating ? renderLegs((i) => i === activeIndex, '#1558D6', 5.5, 'active') : null}

              {layers.arrows ? (() => {
                const placed = legs
                  .filter((leg) => leg.length)
                  .map((leg) => {
                    const end = leg[leg.length - 1];
                    return [(end[0] / 100) * width, (end[1] / 100) * height];
                  });
                return legs.map((leg, index) => {
                if (index === 0 || (navigating && index < activeIndex)) return null;
                return leg.slice(1).map((point, i) => {
                  const a = leg[i];
                  const dx = ((point[0] - a[0]) / 100) * width;
                  const dy = ((point[1] - a[1]) / 100) * height;
                  if (Math.abs(dx) + Math.abs(dy) < 45) return null;
                  const mx = ((a[0] + point[0]) / 200) * width;
                  const my = ((a[1] + point[1]) / 200) * height;
                  if (placed.some(([px, py]) => Math.hypot(px - mx, py - my) < 22)) return null;
                  placed.push([mx, my]);
                  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
                  return (
                    <View
                      key={`arrow-${index}-${i}`}
                      style={{
                        position: 'absolute',
                        left: ((a[0] + point[0]) / 200) * width - 6,
                        top: ((a[1] + point[1]) / 200) * height - 6,
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: navigating && index === activeIndex ? '#1558D6' : BLUE,
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: [{ rotate: `${angle}deg` }]
                      }}
                    >
                      <Ionicons name="arrow-forward" size={9} color="#FFFFFF" />
                    </View>
                  );
                });
              });
              })() : null}
            </View>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {Object.entries(plan.sections).map(([id, section]) => {
                const [x, y, w, h] = section.rect;
                const pw = (w / 100) * width;
                const ph = (h / 100) * height;
                const name = sectionName(store, id);
                const [aisle, contents] = name.split(' · ');
                const short = SHORT_NAMES[id] && pw < 80 ? SHORT_NAMES[id] : name;
                const vertical = section.kind === 'vertical';
                const rotate = vertical || (section.kind === 'department' && pw < 52 && ph > pw * 1.6);
                const fontSize = width < 300 ? 8.5 : small ? 10 : 12;
                const labelWidth = Math.max(10, ph - (vertical ? 30 : 6));
                const prefix = contents ? `${aisle.replace('Aisle ', '')} · ` : '';
                let rotatedLabel = contents ? `${prefix}${contents}` : short;
                const capacity = Math.floor(labelWidth / (fontSize * 0.55));
                if (contents && rotatedLabel.length > capacity) {
                  const compact = COMPACT_AISLES[contents] || contents;
                  rotatedLabel = `${prefix}${compact}`;
                }
                const rotatedFontSize = Math.max(
                  7.5,
                  Math.min(fontSize, labelWidth / Math.max(1, rotatedLabel.length * 0.55))
                );

                return (
                  <View
                    key={id}
                    pointerEvents="none"
                    style={{ position: 'absolute', left: (x / 100) * width, top: (y / 100) * height, width: pw, height: ph }}
                  >
                    {rotate ? (
                      <View
                        style={{
                          position: 'absolute',
                          width: labelWidth,
                          height: 18,
                          left: (pw - labelWidth) / 2,
                          top: ph / 2 - 9,
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: [{ rotate: '-90deg' }]
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.label, styles.labelOverlay, { fontSize: rotatedFontSize }]}
                        >
                          {rotatedLabel}
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.centerLabel, section.kind === 'horizontal' && { left: 12, right: 12 }]}>
                        <Text style={[styles.label, styles.labelOverlay, { fontSize }]}>
                          {contents ? `${aisle.replace('Aisle ', '')} · ${contents}` : short}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {['entrance', 'checkout'].map((id) => {
                const section = plan.sections[id];
                if (!section || !routeIndex.has(id)) return null;
                return (
                  <View
                    key={id}
                    style={[
                      styles.endpoint,
                      {
                        left: (section.access[0] / 100) * width - 9,
                        top: (section.access[1] / 100) * height - 9,
                        backgroundColor: id === 'entrance' ? '#188038' : '#D93025'
                      }
                    ]}
                  >
                    <Ionicons name={id === 'entrance' ? 'enter' : 'flag'} size={11} color="#FFFFFF" />
                  </View>
                );
              })}

              {route.map((step, index) => {
                if (!step.itemCount) return null;
                const leg = legs[index] || [];
                const point = leg[leg.length - 1];
                if (!point) return null;
                const done = Boolean(checkedIds && step.items.every((item) => checkedIds.has(item.id)));
                const active = (navigating && index === activeIndex) || selectedSection === step.section;
                return (
                  <View
                    key={`stop-${step.section}-${index}`}
                    style={[
                      styles.badge,
                      {
                        left: (point[0] / 100) * width - 8,
                        top: (point[1] / 100) * height - 8
                      },
                      done && styles.badgeDone,
                      active && !done && styles.badgeActive
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.badgeText}>{index}</Text>
                    )}
                  </View>
                );
              })}

              {navigating ? (
                <LocationMarker legs={legs} activeIndex={activeIndex} width={width} height={height} />
              ) : null}
            </View>
          </View>
        </ScrollView>
      ) : null}

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#188038' }]} />
          <Text style={styles.legendText}>Entrance</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendLine} />
          <Text style={styles.legendText}>Your route</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#D93025' }]} />
          <Text style={styles.legendText}>Checkout</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F8F7F2',
    borderRadius: 18,
    padding: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DADCE0'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 8,
    gap: 8
  },
  headerCopy: { flex: 1 },
  title: { color: '#202124', fontSize: 16, fontWeight: '700' },
  subtitle: { color: '#5F6368', fontSize: 12, marginTop: 2 },
  zoom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DADCE0',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  zoomText: { color: '#202124', fontWeight: '600', fontSize: 13 },
  mapScroll: { flexGrow: 1, justifyContent: 'center' },
  layers: { position: 'absolute', top: 54, left: 12, right: 12, zIndex: 20, elevation: 5, flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#DADCE0' },
  layerChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DADCE0' },
  layerChipOn: { backgroundColor: '#E8F0FE', borderColor: '#AECBFA' },
  layerText: { color: '#202124', fontSize: 12, fontWeight: '600' },
  facility: { position: 'absolute', flexDirection: 'row', gap: 2, backgroundColor: '#F8F7F2', borderWidth: 1, borderColor: '#D0D0C8', borderStyle: 'dashed', borderRadius: 4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  facilityText: { color: '#5F6368', textAlign: 'center', fontWeight: '600' },
  floor: {
    backgroundColor: '#ECEAE2',
    borderWidth: 0,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative'
  },
  section: {
    position: 'absolute',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center'
  },
  label: {
    color: '#303134',
    fontWeight: '600',
    textAlign: 'center'
  },
  badge: {
    position: 'absolute',
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2
  },
  badgeBottom: { bottom: '22%', alignSelf: 'center' },
  centerLabel: { position: 'absolute', left: 1, right: 1, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  labelOverlay: { backgroundColor: '#FFFFFF', borderRadius: 3, paddingHorizontal: 2, overflow: 'hidden' },
  badgeCorner: { top: 2, right: 2 },
  badgeActive: { backgroundColor: '#0D47A1' },
  badgeDone: { backgroundColor: '#188038' },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  endpoint: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  location: {
    position: 'absolute',
    left: -12,
    top: -12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5
  },
  pulse: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BLUE
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: BLUE,
    borderWidth: 3,
    borderColor: '#FFFFFF'
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 8,
    paddingBottom: 2
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLine: { width: 18, height: 4, borderRadius: 2, backgroundColor: BLUE },
  legendText: { color: '#5F6368', fontSize: 12 }
});
