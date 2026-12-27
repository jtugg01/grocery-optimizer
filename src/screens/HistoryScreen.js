import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import storesData from '../data/stores.json';
import { colors } from '../theme';
import { confirmAction } from '../utils/confirm';

export default function HistoryScreen({ navigation }) {
  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const deleteList = useGroceryStore((state) => state.deleteList);
  const setCurrentList = useGroceryStore((state) => state.setCurrentList);

  const handleOpenList = (listId) => {
    setCurrentList(listId);
    navigation.getParent()?.navigate('Home');
  };

  const handleDeleteList = async (listId) => {
    const confirmed = await confirmAction(
      'Delete list',
      'This cannot be undone.',
      'Delete'
    );
    if (confirmed) deleteList(listId);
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
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const store = storesData.stores.find((entry) => entry.id === item.storeId);
          const isCurrent = item.id === currentListId;
          return (
            <View style={[styles.listCard, isCurrent && styles.listCardCurrent]}>
              <Text style={styles.listName}>{item.name}</Text>
              <Text style={styles.listInfo}>
                {item.items.length} {item.items.length === 1 ? 'item' : 'items'}
                {' · '}
                {store ? store.name : 'No store'}
                {' · '}
                {new Date(item.createdAt).toLocaleDateString()}
                {isCurrent ? ' · Current' : ''}
              </Text>
              <View style={styles.listButtons}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => handleOpenList(item.id)}
                >
                  <Ionicons name="open-outline" size={16} color={colors.accent} />
                  <Text style={styles.buttonText}>Open</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => handleDeleteList(item.id)}
                >
                  <Ionicons name="trash" size={16} color={colors.danger} />
                  <Text style={[styles.buttonText, { color: colors.danger }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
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
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyText: {
    color: colors.muted,
    fontSize: 16
  },
  listCard: {
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border
  },
  listCardCurrent: {
    borderColor: colors.accent
  },
  listName: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4
  },
  listInfo: {
    color: colors.muted,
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
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
    gap: 4
  },
  buttonText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: 'bold'
  }
});
