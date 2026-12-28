import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import CategoryEngine from '../engines/categoryEngine';
import RouteOptimizer from '../engines/routeOptimizer';
import storesData from '../data/stores.json';
import { colors, fonts, radius } from '../theme';
import { confirmAction, notify } from '../utils/confirm';
import Screen from '../components/Screen';
import FadeIn from '../components/FadeIn';
import PressableScale from '../components/PressableScale';
import ProgressBar from '../components/ProgressBar';

const categoryEngine = new CategoryEngine();

export default function ListScreen({ navigation }) {
  const [itemInput, setItemInput] = useState('');
  const [query, setQuery] = useState('');

  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const selectedStoreId = useGroceryStore((state) => state.selectedStoreId);
  const addItem = useGroceryStore((state) => state.addItem);
  const toggleItem = useGroceryStore((state) => state.toggleItem);
  const removeItem = useGroceryStore((state) => state.removeItem);
  const clearCurrentList = useGroceryStore((state) => state.clearCurrentList);
  const startNewList = useGroceryStore((state) => state.startNewList);

  const currentList = lists.find((list) => list.id === currentListId) || null;
  const selectedStore = storesData.stores.find((store) => store.id === selectedStoreId);
  const items = currentList?.items || [];
  const checkedCount = items.filter((item) => item.checked).length;

  const suggestions = useMemo(() => {
    if (!selectedStore) return [];
    const existing = new Set(items.map((item) => item.name.toLowerCase()));
    const seen = new Set();
    return Object.values(selectedStore.categories)
      .flat()
      .filter((name) => {
        const key = name.toLowerCase().replace(/s$/, '');
        if (seen.has(key) || existing.has(name.toLowerCase())) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  }, [items, selectedStore]);

  const sections = useMemo(() => {
    const filtered = items.filter((item) =>
      item.name.toLowerCase().includes(query.trim().toLowerCase())
    );

    if (!selectedStoreId) {
      return filtered.length ? [{ title: 'Your list', data: filtered }] : [];
    }

    const grouped = new Map();
    filtered.forEach((item) => {
      const category = categoryEngine.categorizeItem(item.name, selectedStoreId);
      const key = category.sectionName;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push({ ...item, category });
    });

    return Array.from(grouped.entries())
      .map(([title, data]) => ({
        title,
        data,
        order: selectedStore?.layout?.[data[0].category.section]?.order ?? 999
      }))
      .sort((a, b) => a.order - b.order);
  }, [items, query, selectedStore, selectedStoreId]);

  const handleAddItem = (value = itemInput) => {
    const name = String(value || '').trim();
    if (!name) {
      notify('Add an item', 'Type a grocery item first.');
      return;
    }
    const added = addItem(name);
    if (!added) {
      notify('Already on the list', `${name} is already here.`);
    }
    setItemInput('');
  };

  const handleGenerateRoute = () => {
    if (!items.length) {
      notify('List is empty', 'Add items before generating a route.');
      return;
    }
    if (!selectedStoreId) {
      notify('Choose a store', 'Select a store so the route can follow its layout.');
      return;
    }

    const store = categoryEngine.getStore(selectedStoreId);
    const categorizedItems = categoryEngine.categorizeList(items, selectedStoreId);
    const summary = new RouteOptimizer(store, categorizedItems).getSummary();
    navigation.navigate('Route', { summary, listId: currentListId });
  };

  const handleClearList = async () => {
    if (!items.length) return;
    const confirmed = await confirmAction('Clear list', 'Remove every item from this list?', 'Clear');
    if (confirmed) clearCurrentList();
  };

  const handleNewList = async () => {
    if (items.length) {
      const confirmed = await confirmAction(
        'Start a new list',
        'The current list will stay in History. Start a fresh list?',
        'Start new'
      );
      if (!confirmed) return;
    }
    startNewList();
    setQuery('');
  };

  return (
    <Screen
      title="Today’s list"
      subtitle={selectedStore ? `${selectedStore.name} · shop in aisle order` : 'Pick a store, then add what you need'}
      action={
        <PressableScale style={styles.iconButton} onPress={handleNewList}>
          <Ionicons name="add" size={20} color={colors.accent} />
        </PressableScale>
      }
    >
      <ScrollView style={styles.pageScroll} contentContainerStyle={styles.pageContent}>
      <PressableScale style={styles.storeChip} onPress={() => navigation.navigate('StoreSelect')}>
        <View style={styles.storeCopy}>
          <Text style={styles.storeLabel}>{selectedStore ? selectedStore.name : 'Choose a store'}</Text>
          <Text style={styles.storeMeta}>
            {selectedStore ? selectedStore.regions.join(', ') : 'Needed for a walking route'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.accent} />
      </PressableScale>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          placeholder="Add milk, bread, apples..."
          placeholderTextColor={colors.placeholder}
          value={itemInput}
          onChangeText={setItemInput}
          onSubmitEditing={() => handleAddItem()}
          returnKeyType="done"
        />
        <PressableScale style={styles.addButton} onPress={() => handleAddItem()}>
          <Ionicons name="arrow-up" size={18} color={colors.onAccent} />
        </PressableScale>
      </View>

      {suggestions.length > 0 && (
        <View style={styles.suggestionRow}>
          {suggestions.map((name) => (
            <PressableScale key={name} style={styles.suggestion} onPress={() => handleAddItem(name)}>
              <Text style={styles.suggestionText}>{name}</Text>
            </PressableScale>
          ))}
        </View>
      )}

      {items.length > 0 && (
        <View style={styles.progressBlock}>
          <View style={styles.progressMeta}>
            <Text style={styles.progressLabel}>{checkedCount} of {items.length} packed</Text>
            <PressableScale onPress={handleClearList}>
              <Text style={styles.clearText}>Clear</Text>
            </PressableScale>
          </View>
          <ProgressBar progress={checkedCount / items.length} />
          <TextInput
            style={styles.search}
            placeholder="Find an item"
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      )}

      <View style={styles.list}>
        {sections.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Start with a few staples</Text>
            <Text style={styles.emptyText}>Add items above, or tap a suggestion once a store is selected.</Text>
          </View>
        ) : (
          sections.map((section) => (
            <View key={section.title}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              {section.data.map((item, index) => (
                <FadeIn key={item.id} delay={Math.min(index * 40, 160)}>
                  <PressableScale
                    style={[styles.itemRow, item.checked && styles.itemRowChecked]}
                    onPress={() => toggleItem(item.id)}
                  >
                    <View style={[styles.check, item.checked && styles.checkOn]}>
                      {item.checked ? <Ionicons name="checkmark" size={14} color={colors.onAccent} /> : null}
                    </View>
                    <View style={styles.itemCopy}>
                      <Text style={[styles.itemText, item.checked && styles.itemTextChecked]}>{item.name}</Text>
                      <Text style={styles.itemMeta}>{item.category?.sectionName || 'Add a store to place this'}</Text>
                    </View>
                    <PressableScale onPress={() => removeItem(item.id)} style={styles.remove}>
                      <Ionicons name="close" size={16} color={colors.muted} />
                    </PressableScale>
                  </PressableScale>
                </FadeIn>
              ))}
            </View>
          ))
        )}
      </View>

      <PressableScale style={styles.primaryButton} onPress={handleGenerateRoute}>
        <Text style={styles.primaryButtonText}>
          {items.length ? `Start shopping · ${items.length}` : 'Start shopping'}
        </Text>
      </PressableScale>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line
  },
  storeChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  storeCopy: {
    flex: 1
  },
  storeLabel: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700'
  },
  storeMeta: {
    color: colors.muted,
    marginTop: 3,
    fontSize: 12
  },
  composer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    color: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    fontSize: 16
  },
  addButton: {
    width: 52,
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center'
  },
  suggestionRow: {
    marginBottom: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  suggestion: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  suggestionText: {
    color: colors.accent,
    fontWeight: '600',
    textTransform: 'capitalize'
  },
  progressBlock: {
    marginBottom: 8
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  progressLabel: {
    color: colors.muted,
    fontSize: 13
  },
  clearText: {
    color: colors.warm,
    fontWeight: '700',
    fontSize: 13
  },
  search: {
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.ink
  },
  pageScroll: {
    flex: 1
  },
  pageContent: {
    paddingBottom: 20
  },
  list: {
    marginBottom: 8
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 12,
    marginBottom: 8
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.line
  },
  itemRowChecked: {
    backgroundColor: colors.accentSoft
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
  itemCopy: {
    flex: 1
  },
  itemText: {
    color: colors.ink,
    fontSize: 16,
    textTransform: 'capitalize'
  },
  itemTextChecked: {
    textDecorationLine: 'line-through',
    color: colors.muted
  },
  itemMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2
  },
  remove: {
    padding: 6
  },
  empty: {
    paddingVertical: 36,
    alignItems: 'center'
  },
  emptyTitle: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontSize: 22,
    marginBottom: 8
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20
  },
  primaryButton: {
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    minHeight: 52,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12
  },
  primaryButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontWeight: '700'
  }
});
