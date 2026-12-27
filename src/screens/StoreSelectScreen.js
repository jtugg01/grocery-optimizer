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

export default function StoreSelectScreen({ navigation }) {
  const selectedStoreId = useGroceryStore((state) => state.selectedStoreId);
  const setSelectedStore = useGroceryStore((state) => state.setSelectedStore);

  const handleSelectStore = (storeId) => {
    setSelectedStore(storeId);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={storesData.stores}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.storeCard,
              selectedStoreId === item.id && styles.storeCardSelected
            ]}
            onPress={() => handleSelectStore(item.id)}
          >
            <View style={styles.storeRow}>
              <View style={styles.storeCopy}>
                <Text style={styles.storeName}>{item.name}</Text>
                <Text style={styles.storeChain}>{item.chain}</Text>
                <Text style={styles.regionTag}>{item.regions.join(', ')}</Text>
              </View>
              {selectedStoreId === item.id && (
                <Ionicons name="checkmark-circle" size={28} color={colors.success} />
              )}
            </View>
          </TouchableOpacity>
        )}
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
  storeCard: {
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border
  },
  storeCardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceSelected
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  storeCopy: {
    flex: 1
  },
  storeName: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4
  },
  storeChain: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 8
  },
  regionTag: {
    backgroundColor: colors.accent,
    color: colors.onAccent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 'bold',
    alignSelf: 'flex-start',
    overflow: 'hidden'
  }
});
