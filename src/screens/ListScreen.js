/**
 * Shopping List Screen
 * Main screen for adding items and generating routes
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import CategoryEngine from '../../categoryEngine';
import RouteOptimizer from '../../routeOptimizer';
import storesData from '../../stores.json';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
    padding: 16
  },
  header: {
    marginBottom: 20
  },
  storeButton: {
    backgroundColor: '#1a2a3a',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00d4ff',
    marginBottom: 16
  },
  storeButtonText: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8
  },
  input: {
    flex: 1,
    backgroundColor: '#1a2a3a',
    color: '#e8f4f8',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333'
  },
  addButton: {
    backgroundColor: '#00d4ff',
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
    backgroundColor: '#1a2a3a',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333'
  },
  itemRowChecked: {
    opacity: 0.6
  },
  checkbox: {
    marginRight: 12
  },
  itemText: {
    flex: 1,
    color: '#e8f4f8',
    fontSize: 16
  },
  itemTextChecked: {
    textDecorationLine: 'line-through',
    color: '#888'
  },
  deleteButton: {
    padding: 8
  },
  footerButtons: {
    gap: 8
  },
  primaryButton: {
    backgroundColor: '#00d4ff',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center'
  },
  primaryButtonText: {
    color: '#0a0e27',
    fontSize: 16,
    fontWeight: 'bold'
  },
  secondaryButton: {
    backgroundColor: '#1a2a3a',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00d4ff'
  },
  secondaryButtonText: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  statsContainer: {
    backgroundColor: '#1a2a3a',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#00ff88'
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  statLabel: {
    color: '#888',
    fontSize: 12
  },
  statValue: {
    color: '#00ff88',
    fontSize: 12,
    fontWeight: 'bold'
  }
});

export default function ListScreen({ navigation }) {
  const [itemInput, setItemInput] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    createList,
    getCurrentList,
    addItem,
    toggleItem,
    removeItem,
    selectedStoreId,
    addItem: storeAddItem
  } = useGroceryStore();

  const currentList = getCurrentList();
  const selectedStore = storesData.stores.find(s => s.id === selectedStoreId);

  const handleAddItem = () => {
    if (!itemInput.trim()) {
      Alert.alert('Error', 'Please enter an item name');
      return;
    }

    if (!selectedStoreId) {
      Alert.alert('Error', 'Please select a store first');
      return;
    }

    if (!currentList) {
      createList();
    }

    addItem(itemInput.trim(), 1, '');
    setItemInput('');
  };

  const handleGenerateRoute = async () => {
    if (!currentList || currentList.items.length === 0) {
      Alert.alert('Error', 'Please add items to your list first');
      return;
    }

    if (!selectedStoreId) {
      Alert.alert('Error', 'Please select a store');
      return;
    }

    try {
      setLoading(true);

      const categoryEngine = new CategoryEngine();
      const store = categoryEngine.getStore(selectedStoreId);

      // Categorize items
      const categorizedItems = currentList.items.map(item => ({
        ...item,
        categorized: categoryEngine.categorizeItem(item.name, selectedStoreId)
      }));

      // Generate route
      const routeOptimizer = new RouteOptimizer(store, categorizedItems);
      const route = routeOptimizer.optimizeRoute();
      const summary = routeOptimizer.getSummary();

      // Navigate to route screen
      navigation.navigate('Route', { route, summary, items: categorizedItems });
    } catch (error) {
      Alert.alert('Error', 'Failed to generate route: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectStore = () => {
    navigation.navigate('StoreSelect');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.storeButton}
          onPress={handleSelectStore}
        >
          <Text style={styles.storeButtonText}>
            {selectedStore ? `📍 ${selectedStore.name}` : '📍 Select Store'}
          </Text>
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Add item..."
            placeholderTextColor="#666"
            value={itemInput}
            onChangeText={setItemInput}
            onSubmitEditing={handleAddItem}
          />
          <TouchableOpacity style={styles.addButton} onPress={handleAddItem}>
            <Ionicons name="add" size={24} color="#0a0e27" />
          </TouchableOpacity>
        </View>
      </View>

      {currentList && currentList.items.length > 0 && (
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Items</Text>
            <Text style={styles.statValue}>{currentList.items.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Checked</Text>
            <Text style={styles.statValue}>
              {currentList.items.filter(i => i.checked).length}
            </Text>
          </View>
        </View>
      )}

      <FlatList
        style={styles.listContainer}
        data={currentList?.items || []}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.itemRow, item.checked && styles.itemRowChecked]}
            onPress={() => toggleItem(item.id)}
          >
            <View style={styles.checkbox}>
              <Ionicons
                name={item.checked ? 'checkbox' : 'checkbox-outline'}
                size={20}
                color={item.checked ? '#00ff88' : '#666'}
              />
            </View>
            <Text style={[styles.itemText, item.checked && styles.itemTextChecked]}>
              {item.name}
            </Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => removeItem(item.id)}
            >
              <Ionicons name="close-circle" size={20} color="#ff3333" />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={{ color: '#666', textAlign: 'center', marginTop: 40 }}>
            No items yet. Add something!
          </Text>
        }
      />

      <View style={styles.footerButtons}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleGenerateRoute}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#0a0e27" />
          ) : (
            <Text style={styles.primaryButtonText}>
              ⚡ Generate Route ({currentList?.items.length || 0} items)
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
