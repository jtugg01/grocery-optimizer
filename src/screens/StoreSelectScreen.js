/**
 * Store Selection Screen
 */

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
import storesData from '../../stores.json';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
    padding: 16
  },
  storeCard: {
    backgroundColor: '#1a2a3a',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#333'
  },
  storeCardSelected: {
    borderColor: '#00d4ff',
    backgroundColor: '#1a3a3a'
  },
  storeName: {
    color: '#00d4ff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4
  },
  storeChain: {
    color: '#888',
    fontSize: 13,
    marginBottom: 8
  },
  regionTag: {
    backgroundColor: '#00d4ff',
    color: '#0a0e27',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 'bold',
    alignSelf: 'flex-start'
  }
});

export default function StoreSelectScreen({ navigation }) {
  const { selectedStoreId, setSelectedStore } = useGroceryStore();

  const handleSelectStore = (storeId) => {
    setSelectedStore(storeId);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={storesData.stores}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.storeCard,
              selectedStoreId === item.id && styles.storeCardSelected
            ]}
            onPress={() => handleSelectStore(item.id)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.storeName}>{item.name}</Text>
                <Text style={styles.storeChain}>{item.chain}</Text>
                <Text style={styles.regionTag}>{item.regions.join(', ')}</Text>
              </View>
              {selectedStoreId === item.id && (
                <Ionicons name="checkmark-circle" size={28} color="#00ff88" />
              )}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
