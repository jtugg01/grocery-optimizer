/**
 * History Screen
 * Shows past shopping lists
 */

import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
    padding: 16
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyText: {
    color: '#666',
    fontSize: 16
  },
  listCard: {
    backgroundColor: '#1a2a3a',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333'
  },
  listName: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4
  },
  listInfo: {
    color: '#888',
    fontSize: 12,
    marginBottom: 8
  },
  listButtons: {
    flexDirection: 'row',
    gap: 8
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0a0e27',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#00d4ff'
  },
  buttonText: {
    color: '#00d4ff',
    marginLeft: 4,
    fontSize: 12,
    fontWeight: 'bold'
  }
});

export default function HistoryScreen() {
  const { lists, deleteList } = useGroceryStore();

  const handleDeleteList = (listId) => {
    Alert.alert(
      'Delete List',
      'Are you sure? This cannot be undone.',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Delete',
          onPress: () => deleteList(listId),
          style: 'destructive'
        }
      ]
    );
  };

  if (lists.length === 0) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyText}>No shopping history yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={[...lists].reverse()}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.listCard}>
            <Text style={styles.listName}>{item.name}</Text>
            <Text style={styles.listInfo}>
              {item.items.length} items • {new Date(item.createdAt).toLocaleDateString()}
            </Text>
            <View style={styles.listButtons}>
              <TouchableOpacity
                style={styles.button}
                onPress={() => handleDeleteList(item.id)}
              >
                <Ionicons name="trash" size={16} color="#ff3333" />
                <Text style={[styles.buttonText, { color: '#ff3333' }]}>
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}
