import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useGroceryStore } from '../store';
import storesData from '../data/stores.json';
import { colors, fonts, radius } from '../theme';
import { confirmAction } from '../utils/confirm';
import Screen from '../components/Screen';
import FadeIn from '../components/FadeIn';
import PressableScale from '../components/PressableScale';

export default function HistoryScreen({ navigation }) {
  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const deleteList = useGroceryStore((state) => state.deleteList);
  const setCurrentList = useGroceryStore((state) => state.setCurrentList);

  const handleOpenList = (listId) => {
    setCurrentList(listId);
    navigation.getParent()?.navigate('Home', { screen: 'ListHome' });
  };

  const handleDeleteList = async (listId) => {
    const confirmed = await confirmAction('Delete list', 'This cannot be undone.', 'Delete');
    if (confirmed) deleteList(listId);
  };

  return (
    <Screen title="Past lists" subtitle="Open a list to keep shopping, or clear out old trips.">
      <FlatList
        data={[...lists].reverse()}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const store = storesData.stores.find((entry) => entry.id === item.storeId);
          const packed = item.items.filter((entry) => entry.checked).length;
          const isCurrent = item.id === currentListId;
          return (
            <FadeIn delay={index * 45}>
              <View style={[styles.card, isCurrent && styles.cardCurrent]}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {packed}/{item.items.length} packed
                  {' · '}
                  {store ? store.name : 'No store'}
                  {' · '}
                  {new Date(item.createdAt).toLocaleDateString()}
                  {isCurrent ? ' · Current' : ''}
                </Text>
                <View style={styles.actions}>
                  <PressableScale style={styles.openButton} onPress={() => handleOpenList(item.id)}>
                    <Text style={styles.openText}>Open</Text>
                  </PressableScale>
                  <PressableScale style={styles.deleteButton} onPress={() => handleDeleteList(item.id)}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </PressableScale>
                </View>
              </View>
            </FadeIn>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.empty}>No shopping history yet.</Text>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line
  },
  cardCurrent: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft
  },
  name: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontSize: 22,
    marginBottom: 4
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 12
  },
  actions: {
    flexDirection: 'row',
    gap: 8
  },
  openButton: {
    flex: 1,
    minHeight: 42,
    backgroundColor: colors.ink,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16
  },
  openText: {
    color: colors.onAccent,
    fontWeight: '700'
  },
  deleteButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.line
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '700'
  },
  empty: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40
  }
});
