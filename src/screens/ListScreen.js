import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import CategoryEngine from '../engines/categoryEngine';
import RouteOptimizer from '../engines/routeOptimizer';
import storesData from '../data/stores.json';
import { colors } from '../theme';
import { confirmAction, notify } from '../utils/confirm';

const categoryEngine = new CategoryEngine();

export default function ListScreen({ navigation }) {
  const [itemInput, setItemInput] = useState('');
  const [loading, setLoading] = useState(false);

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

  const categorizedPreview = useMemo(() => {
    if (!selectedStoreId) return {};
    return Object.fromEntries(
      items.map((item) => [item.id, categoryEngine.categorizeItem(item.name, selectedStoreId)])
    );
  }, [items, selectedStoreId]);

  const handleAddItem = () => {
    if (!itemInput.trim()) {
      notify('Add an item', 'Type a grocery item first.');
      return;
    }
    addItem(itemInput.trim());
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

    try {
      setLoading(true);
      const store = categoryEngine.getStore(selectedStoreId);
      const categorizedItems = categoryEngine.categorizeList(items, selectedStoreId);
      const routeOptimizer = new RouteOptimizer(store, categorizedItems);
      const summary = routeOptimizer.getSummary();
      navigation.navigate('Route', { summary });
    } catch (error) {
      notify('Route failed', error.message);
    } finally {
      setLoading(false);
    }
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
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.storeButton}
        onPress={() => navigation.navigate('StoreSelect')}
      >
        <Text style={styles.storeButtonText}>
          {selectedStore ? selectedStore.name : 'Select store'}
        </Text>
        <Text style={styles.storeHint}>
          {selectedStore ? selectedStore.regions.join(', ') : 'Needed before generating a route'}
        </Text>
      </TouchableOpacity>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Add item..."
          placeholderTextColor={colors.placeholder}
          value={itemInput}
          onChangeText={setItemInput}
          onSubmitEditing={handleAddItem}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addButton} onPress={handleAddItem}>
          <Ionicons name="add" size={24} color={colors.onAccent} />
        </TouchableOpacity>
      </View>

      {items.length > 0 && (
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Items</Text>
            <Text style={styles.statValue}>{items.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Checked</Text>
            <Text style={styles.statValue}>{checkedCount}</Text>
          </View>
        </View>
      )}

      <FlatList
        style={styles.listContainer}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const category = categorizedPreview[item.id];
          return (
            <TouchableOpacity
              style={[styles.itemRow, item.checked && styles.itemRowChecked]}
              onPress={() => toggleItem(item.id)}
            >
              <View style={styles.checkbox}>
                <Ionicons
                  name={item.checked ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={item.checked ? colors.success : colors.muted}
                />
              </View>
              <View style={styles.itemCopy}>
                <Text style={[styles.itemText, item.checked && styles.itemTextChecked]}>
                  {item.name}
                </Text>
                {category && (
                  <Text style={styles.itemMeta}>{category.sectionName}</Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => removeItem(item.id)}
              >
                <Ionicons name="close-circle" size={20} color={colors.danger} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No items yet. Add milk, bread, or apples to get started.</Text>
        }
      />

      <View style={styles.footerButtons}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleGenerateRoute}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Text style={styles.primaryButtonText}>
              Generate Route ({items.length} {items.length === 1 ? 'item' : 'items'})
            </Text>
          )}
        </TouchableOpacity>
        <View style={styles.secondaryRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleNewList}>
            <Text style={styles.secondaryButtonText}>New list</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleClearList}>
            <Text style={styles.secondaryButtonText}>Clear list</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center'
  },
  storeButton: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
    marginBottom: 16
  },
  storeButtonText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: 'bold'
  },
  storeHint: {
    color: colors.muted,
    marginTop: 4,
    fontSize: 12
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    color: colors.text,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border
  },
  addButton: {
    backgroundColor: colors.accent,
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center'
  },
  listContainer: {
    flex: 1,
    marginBottom: 16
  },
  itemRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border
  },
  itemRowChecked: {
    opacity: 0.6
  },
  checkbox: {
    marginRight: 12
  },
  itemCopy: {
    flex: 1
  },
  itemText: {
    color: colors.text,
    fontSize: 16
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
  deleteButton: {
    padding: 8
  },
  footerButtons: {
    gap: 8
  },
  primaryButton: {
    backgroundColor: colors.accent,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center'
  },
  primaryButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontWeight: 'bold'
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.accent
  },
  secondaryButtonText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: 'bold'
  },
  statsContainer: {
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.success
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12
  },
  statValue: {
    color: colors.success,
    fontSize: 12,
    fontWeight: 'bold'
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40
  }
});
