import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import storesData from '../data/stores.json';
import { colors, radius } from '../theme';
import Screen from '../components/Screen';
import FadeIn from '../components/FadeIn';
import PressableScale from '../components/PressableScale';

export default function StoreSelectScreen({ navigation }) {
  const selectedStoreId = useGroceryStore((state) => state.selectedStoreId);
  const setSelectedStore = useGroceryStore((state) => state.setSelectedStore);

  const handleSelectStore = (storeId) => {
    setSelectedStore(storeId);
    navigation.goBack();
  };

  return (
    <Screen
      title="Choose a store"
      subtitle="The list and route will follow this layout."
      onBack={() => navigation.goBack()}
    >
      <FlatList
        data={storesData.stores}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const selected = selectedStoreId === item.id;
          return (
            <FadeIn delay={index * 50}>
              <PressableScale
                style={[styles.storeCard, selected && styles.storeCardSelected]}
                onPress={() => handleSelectStore(item.id)}
              >
                <View style={styles.storeCopy}>
                  <Text style={styles.storeName}>{item.name}</Text>
                  <Text style={styles.storeMeta}>{item.regions.join(', ')}</Text>
                </View>
                {selected ? (
                  <Ionicons name="checkmark-circle" size={24} color={colors.accent} />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                )}
              </PressableScale>
            </FadeIn>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  storeCard: {
    backgroundColor: colors.surface,
    padding: 18,
    marginBottom: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center'
  },
  storeCardSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent
  },
  storeCopy: {
    flex: 1
  },
  storeName: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4
  },
  storeMeta: {
    color: colors.muted,
    fontSize: 13
  }
});
