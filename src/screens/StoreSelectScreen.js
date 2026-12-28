import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Modal, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import storesData from '../data/stores.json';
import { colors, radius } from '../theme';
import Screen from '../components/Screen';
import FadeIn from '../components/FadeIn';
import PressableScale from '../components/PressableScale';
import StoreMap from '../components/StoreMap';

export default function StoreSelectScreen({ navigation }) {
  const [previewStore, setPreviewStore] = useState(null);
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
            <FadeIn delay={index * 50} style={styles.row}>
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View ${item.name} map`}
                style={styles.mapButton}
                onPress={() => setPreviewStore(item)}
              >
                <Ionicons name="map-outline" size={22} color={colors.accent} />
                <Text style={styles.mapButtonText}>Map</Text>
              </Pressable>
            </FadeIn>
          );
        }}
      />
      <Modal
        visible={Boolean(previewStore)}
        animationType="slide"
        onRequestClose={() => setPreviewStore(null)}
      >
        <View style={styles.modal}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPreviewStore(null)}
                style={styles.close}
              >
                <Ionicons name="close" size={20} color={colors.ink} />
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            {previewStore ? <StoreMap store={previewStore} /> : null}
            {previewStore ? (
              <PressableScale
                style={styles.choose}
                onPress={() => {
                  const id = previewStore.id;
                  setPreviewStore(null);
                  handleSelectStore(id);
                }}
              >
                <Text style={styles.chooseText}>Shop at {previewStore.name}</Text>
              </PressableScale>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10
  },
  mapButton: {
    width: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2
  },
  mapButtonText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600'
  },
  modal: {
    flex: 1,
    backgroundColor: colors.background
  },
  modalContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 16,
    paddingTop: 36,
    paddingBottom: 32
  },
  modalHeader: {
    flexDirection: 'row',
    marginBottom: 12
  },
  close: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.surface
  },
  closeText: {
    color: colors.ink,
    fontWeight: '600'
  },
  choose: {
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center'
  },
  chooseText: {
    color: colors.onAccent,
    fontWeight: '700',
    fontSize: 16
  },
  storeCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 18,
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
