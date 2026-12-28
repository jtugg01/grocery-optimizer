import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import { confirmAction } from '../utils/confirm';
import {
  getShelves,
  locateItem,
  shelfLabel,
  searchProducts,
  swapSections,
  formatDistance
} from '../engines/mapDetails';

export function RouteOptions({ mode, onMode, remainingOnly, onRemainingOnly, standardFeet, shortestFeet, disabled }) {
  const saved = Math.max(0, standardFeet - shortestFeet);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Route options</Text>
      <View style={styles.options}>
        {[
          ['shortest', 'Shortest route', shortestFeet],
          ['standard', 'Store order', standardFeet]
        ].map(([id, label, feet]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: mode === id, disabled }}
            disabled={disabled}
            onPress={() => onMode(id)}
            style={[styles.option, mode === id && styles.optionOn, disabled && styles.disabled]}
          >
            <Text style={[styles.optionTitle, mode === id && { color: '#1A73E8' }]}>{label}</Text>
            <Text style={styles.meta}>Approx. {formatDistance(feet)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.meta}>
        {saved >= 5
          ? `The shortest route saves about ${formatDistance(saved)} compared with store order.`
          : 'Both routes are about the same length for this list.'}
      </Text>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: remainingOnly, disabled }}
        aria-checked={remainingOnly}
        disabled={disabled}
        onPress={() => onRemainingOnly(!remainingOnly)}
        style={[styles.checkRow, disabled && styles.disabled]}
      >
        <Ionicons
          name={remainingOnly ? 'checkbox' : 'square-outline'}
          size={20}
          color={remainingOnly ? '#1A73E8' : '#5F6368'}
        />
        <Text style={styles.body}>Skip items already collected</Text>
      </Pressable>
      {disabled ? <Text style={styles.meta}>Exit navigation to change route options.</Text> : null}
    </View>
  );
}

export function ProductSearch({ store, mapId, onSelect }) {
  const [query, setQuery] = useState('');
  const results = searchProducts(store, query, mapId);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Find a product or section</Text>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color="#5F6368" />
        <TextInput
          accessibilityLabel="Search store map"
          style={styles.searchInput}
          placeholder="Search milk, bread, Aisle 2..."
          placeholderTextColor="#80868B"
          value={query}
          onChangeText={setQuery}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear map search" onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color="#80868B" />
          </Pressable>
        ) : null}
      </View>
      {query.trim() && !results.length ? (
        <Text style={styles.meta}>No matching products or sections at {store.name}.</Text>
      ) : null}
      {results.map((result) => (
        <Pressable
          key={result.key}
          accessibilityRole="button"
          onPress={() => {
            onSelect(result);
            setQuery('');
          }}
          style={styles.result}
        >
          <Ionicons name="location-outline" size={18} color="#1A73E8" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.body, styles.capitalize]}>{result.name}</Text>
            <Text style={styles.meta}>{result.detail}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

export function SectionDetails({
  store,
  mapId,
  sectionId,
  step,
  checkedIds,
  onToggle,
  highlightShelf,
  onAddItem,
  listItems = []
}) {
  const [showAll, setShowAll] = useState(false);
  const shelves = getShelves(store, sectionId, mapId);
  const name = sectionId === 'uncategorized'
    ? 'Other items'
    : store.layout[sectionId]?.name || sectionId;
  const needed = new Map();
  (step?.items || []).forEach((item) => {
    const shelf = locateItem(store, sectionId, item.name, mapId);
    if (shelf) {
      if (!needed.has(shelf.id)) needed.set(shelf.id, []);
      needed.get(shelf.id).push(item);
    }
  });
  const existing = new Set(listItems.map((item) => item.name.toLowerCase()));

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{name}</Text>
      {step && step.items.length ? (
        <View>
          {step.items.map((item) => {
            const checked = checkedIds.has(item.id);
            const shelf = locateItem(store, sectionId, item.name, mapId);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                aria-checked={checked}
                accessibilityLabel={item.name}
                onPress={() => onToggle(item.id)}
                style={styles.item}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={checked ? '#188038' : '#5F6368'}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.body, styles.capitalize, checked && styles.checked]}>{item.name}</Text>
                  <Text style={styles.meta}>{shelfLabel(shelf)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text style={styles.meta}>
          {sectionId === 'entrance'
            ? 'Your route starts here.'
            : sectionId === 'checkout'
              ? 'Your route ends here.'
              : 'No items on this route in this section.'}
        </Text>
      )}

      {step && step.segments && step.segments.length > 0 ? (
        <View style={styles.subsection}>
          <Text style={styles.subtitle}>Walking here · approx. {step.distance}</Text>
          {step.segments.map((segment, index) => (
            <View key={index} style={styles.segment}>
              <Ionicons
                name={segment.turn === 'left' ? 'arrow-undo' : segment.turn === 'right' ? 'arrow-redo' : segment.turn === 'around' ? 'return-up-back' : 'arrow-up'}
                size={15}
                color="#1A73E8"
              />
              <Text style={[styles.meta, { flex: 1 }]}>{segment.text}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {shelves.length > 0 ? (
        <View style={styles.subsection}>
          <View style={styles.rowBetween}>
            <Text style={styles.subtitle}>Shelf layout</Text>
            <Pressable accessibilityRole="button" onPress={() => setShowAll((value) => !value)}>
              <Text style={styles.link}>{showAll ? 'Show less' : 'Show all products'}</Text>
            </Pressable>
          </View>
          <Text style={styles.meta}>Bay A starts at the top or left of this section on the map.</Text>
          {shelves.map((shelf) => {
            const highlighted = needed.has(shelf.id) || highlightShelf === shelf.id;
            const products = showAll ? shelf.products : shelf.products.slice(0, 4);
            return (
              <View
                key={shelf.id}
                style={[
                  styles.shelf,
                  highlighted && styles.shelfNeeded,
                  highlightShelf === shelf.id && styles.shelfSearch
                ]}
              >
                <View style={[styles.bay, highlighted && { backgroundColor: '#1A73E8' }]}>
                  <Text style={[styles.bayText, highlighted && { color: '#FFFFFF' }]}>{shelf.bay}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.shelfSide}>{shelf.side}</Text>
                  {shelf.products.length ? (
                    <View style={styles.products}>
                      {products.map((product) => {
                        const added = existing.has(product.toLowerCase());
                        return (
                          <Pressable
                            key={product}
                            accessibilityRole="button"
                            accessibilityLabel={added ? `${product} is on your list` : `Add ${product} to list`}
                            disabled={added || !onAddItem}
                            onPress={() => onAddItem?.(product)}
                            style={[styles.product, added && styles.productAdded]}
                          >
                            <Text style={[styles.productText, added && { color: '#188038' }]}>
                              {added ? '✓ ' : onAddItem ? '+ ' : ''}{product}
                            </Text>
                          </Pressable>
                        );
                      })}
                      {!showAll && shelf.products.length > products.length ? (
                        <Text style={styles.meta}>+{shelf.products.length - products.length} more</Text>
                      ) : null}
                    </View>
                  ) : (
                    <Text style={styles.meta}>Open shelf space</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export function LocationManager({ store, disabled }) {
  const locations = useGroceryStore((state) => state.storeLocations);
  const activeLocations = useGroceryStore((state) => state.activeLocations);
  const createStoreLocation = useGroceryStore((state) => state.createStoreLocation);
  const selectStoreLocation = useGroceryStore((state) => state.selectStoreLocation);
  const updateStoreLocation = useGroceryStore((state) => state.updateStoreLocation);
  const deleteStoreLocation = useGroceryStore((state) => state.deleteStoreLocation);
  const [name, setName] = useState('');
  const [first, setFirst] = useState(null);
  const [second, setSecond] = useState(null);
  const own = locations.filter((location) => location.storeId === store.id);
  const active = own.find((location) => location.id === activeLocations[store.id]) || null;

  const sections = Object.keys(store.layout)
    .filter((id) => id !== 'entrance' && id !== 'checkout')
    .map((id) => ({ id, name: store.layout[id].name }));

  const handleDelete = async () => {
    if (!active) return;
    const confirmed = await confirmAction(
      'Delete location',
      `Delete the saved layout for ${active.name}?`,
      'Delete'
    );
    if (confirmed) deleteStoreLocation(active.id);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Store location</Text>
      <Text style={styles.meta}>
        Save a layout for a specific {store.name} and rearrange its sections to match that location.
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {[{ id: null, name: `${store.name} default` }, ...own].map((location) => {
          const selected = (active?.id || null) === location.id;
          return (
            <Pressable
              key={location.id || 'default'}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => {
                selectStoreLocation(store.id, location.id);
                setFirst(null);
                setSecond(null);
              }}
              style={[styles.chip, selected && styles.chipOn]}
            >
              <Text style={[styles.chipText, selected && { color: '#1A73E8' }]}>{location.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {disabled ? (
        <Text style={styles.meta}>Exit navigation to change or edit store locations.</Text>
      ) : (
        <>
          <View style={styles.createRow}>
            <TextInput
              accessibilityLabel="New store location name"
              style={styles.locationInput}
              placeholder="New location name, e.g. Main Street"
              placeholderTextColor="#80868B"
              value={name}
              maxLength={60}
              onChangeText={setName}
              onSubmitEditing={() => {
                if (createStoreLocation(store.id, name)) setName('');
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save store location"
              disabled={!name.trim()}
              onPress={() => {
                if (createStoreLocation(store.id, name)) setName('');
              }}
              style={[styles.save, !name.trim() && styles.disabled]}
            >
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>

          {active ? (
            <View style={styles.subsection}>
              <Text style={styles.subtitle}>Swap two sections</Text>
              <Text style={styles.meta}>
                {first
                  ? `Selected ${store.layout[first]?.name}. Choose another section to swap with it.`
                  : 'Choose the first section.'}
              </Text>
              <View style={styles.wrap}>
                {sections.map((section) => {
                  const selected = first === section.id || second === section.id;
                  return (
                    <Pressable
                      key={section.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Swap ${section.name}`}
                      onPress={() => {
                        if (!first) {
                          setFirst(section.id);
                        } else if (first === section.id) {
                          setFirst(null);
                        } else {
                          setSecond(section.id);
                        }
                      }}
                      style={[styles.chip, selected && styles.chipOn]}
                    >
                      <Text style={[styles.chipText, selected && { color: '#1A73E8' }]}>{section.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {first && second ? (
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.save}
                    onPress={() => {
                      updateStoreLocation(active.id, {
                        assignment: swapSections(store.id, active, first, second)
                      });
                      setFirst(null);
                      setSecond(null);
                    }}
                  >
                    <Text style={styles.saveText}>Confirm swap</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.secondary}
                    onPress={() => {
                      setFirst(null);
                      setSecond(null);
                    }}
                  >
                    <Text style={styles.secondaryText}>Cancel</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondary}
                  onPress={() => updateStoreLocation(active.id, { mirrored: !active.mirrored })}
                >
                  <Text style={styles.secondaryText}>{active.mirrored ? 'Restore orientation' : 'Mirror floor plan'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondary}
                  onPress={() => updateStoreLocation(active.id, { mirrored: false, assignment: {} })}
                >
                  <Text style={styles.secondaryText}>Reset layout</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={styles.secondary} onPress={handleDelete}>
                  <Text style={[styles.secondaryText, { color: '#D93025' }]}>Delete location</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DADCE0',
    gap: 8
  },
  title: { color: '#202124', fontSize: 17, fontWeight: '700' },
  subtitle: { color: '#202124', fontSize: 14, fontWeight: '700' },
  body: { color: '#202124', fontSize: 14 },
  meta: { color: '#5F6368', fontSize: 12, lineHeight: 17 },
  capitalize: { textTransform: 'capitalize' },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#DADCE0', gap: 3 },
  optionOn: { borderColor: '#1A73E8', backgroundColor: '#E8F0FE' },
  optionTitle: { color: '#202124', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.45 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#DADCE0', borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 10, color: '#202124', fontSize: 14 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  checked: { textDecorationLine: 'line-through', color: '#5F6368' },
  subsection: { marginTop: 8, gap: 8 },
  segment: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { color: '#1A73E8', fontSize: 13, fontWeight: '600' },
  shelf: { flexDirection: 'row', gap: 10, padding: 8, borderRadius: 10, backgroundColor: '#F8F9FA' },
  shelfNeeded: { backgroundColor: '#E8F0FE' },
  shelfSearch: { borderWidth: 1, borderColor: '#F9AB00', backgroundColor: '#FEF7E0' },
  bay: { width: 26, height: 26, borderRadius: 6, backgroundColor: '#E8EAED', alignItems: 'center', justifyContent: 'center' },
  bayText: { color: '#3C4043', fontWeight: '700', fontSize: 12 },
  shelfSide: { color: '#3C4043', fontSize: 12, fontWeight: '600', marginBottom: 5 },
  products: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' },
  product: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DADCE0', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  productAdded: { backgroundColor: '#E6F4EA', borderColor: '#CEEAD6' },
  productText: { color: '#3C4043', fontSize: 12, textTransform: 'capitalize' },
  chips: { flexDirection: 'row', gap: 6, paddingVertical: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: '#DADCE0', backgroundColor: '#FFFFFF' },
  chipOn: { backgroundColor: '#E8F0FE', borderColor: '#1A73E8' },
  chipText: { color: '#3C4043', fontSize: 12, fontWeight: '600' },
  createRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  locationInput: { flex: 1, minWidth: 0, borderWidth: 1, borderColor: '#DADCE0', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: '#202124' },
  save: { backgroundColor: '#1A73E8', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  secondary: { borderWidth: 1, borderColor: '#DADCE0', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  secondaryText: { color: '#3C4043', fontWeight: '600', fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
});
