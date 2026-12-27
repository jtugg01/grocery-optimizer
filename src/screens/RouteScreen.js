import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGroceryStore } from '../store';
import { colors } from '../theme';
import { notify } from '../utils/confirm';

export default function RouteScreen({ route }) {
  const summary = route.params?.summary;
  const lists = useGroceryStore((state) => state.lists);
  const currentListId = useGroceryStore((state) => state.currentListId);
  const toggleItem = useGroceryStore((state) => state.toggleItem);
  const currentList = lists.find((list) => list.id === currentListId);
  const checkedIds = new Set(
    (currentList?.items || []).filter((item) => item.checked).map((item) => item.id)
  );

  if (!summary) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Generate a route from your shopping list first.</Text>
      </View>
    );
  }

  const handlePrint = () => {
    if (Platform.OS === 'web') {
      window.print();
      return;
    }
    notify('Print', 'Open this route on the web app to print it.');
  };

  return (
    <View style={styles.container}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Store</Text>
          <Text style={styles.summaryValue}>{summary.storeName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Items</Text>
          <Text style={styles.summaryValue}>{summary.totalItems}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Sections</Text>
          <Text style={styles.summaryValue}>{summary.sectionsToVisit}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Est. Time Saved</Text>
          <Text style={styles.summaryValue}>{summary.estimatedTime.estimatedTimeSaved}</Text>
        </View>
      </View>

      <FlatList
        style={styles.routeList}
        data={summary.route}
        keyExtractor={(item, index) => `${item.section}-${index}`}
        renderItem={({ item }) => {
          const sectionDone = item.itemCount > 0 && item.items.every((routeItem) => checkedIds.has(routeItem.id));
          return (
            <View style={[styles.routeSection, sectionDone && styles.routeSectionDone]}>
              <View style={styles.routeSectionHeader}>
                {sectionDone ? (
                  <Ionicons name="checkbox" size={28} color={colors.success} />
                ) : (
                  <View style={styles.routeOrder}>
                    <Text style={styles.routeOrderText}>{item.order}</Text>
                  </View>
                )}
                <Text style={styles.routeSectionName}>{item.sectionName}</Text>
                {item.itemCount > 0 && (
                  <Text style={styles.itemCount}>{item.itemCount}</Text>
                )}
              </View>

              {item.itemCount > 0 && (
                <View style={styles.itemList}>
                  {item.items.map((routeItem) => {
                    const checked = checkedIds.has(routeItem.id);
                    return (
                      <TouchableOpacity
                        key={routeItem.id}
                        style={styles.routeItem}
                        onPress={() => toggleItem(routeItem.id)}
                      >
                        <Ionicons
                          name={checked ? 'checkbox' : 'square-outline'}
                          size={18}
                          color={checked ? colors.success : colors.muted}
                        />
                        <Text style={[styles.itemName, checked && styles.itemNameChecked]}>
                          {routeItem.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          );
        }}
      />

      <TouchableOpacity style={styles.button} onPress={handlePrint}>
        <Ionicons name="print" size={20} color={colors.accent} />
        <Text style={styles.buttonText}>Print Route</Text>
      </TouchableOpacity>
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
  summaryCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.success
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 13
  },
  summaryValue: {
    color: colors.success,
    fontSize: 13,
    fontWeight: 'bold'
  },
  routeList: {
    flex: 1,
    marginBottom: 16
  },
  routeSection: {
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border
  },
  routeSectionDone: {
    opacity: 0.6
  },
  routeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12
  },
  routeOrder: {
    backgroundColor: colors.accent,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center'
  },
  routeOrderText: {
    color: colors.onAccent,
    fontWeight: 'bold',
    fontSize: 14
  },
  routeSectionName: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1
  },
  itemCount: {
    color: colors.muted,
    fontSize: 12
  },
  itemList: {
    marginLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: colors.accent,
    paddingLeft: 12
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6
  },
  itemName: {
    color: colors.text,
    fontSize: 14
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: colors.muted
  },
  button: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
    gap: 8
  },
  buttonText: {
    color: colors.accent,
    fontWeight: 'bold'
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40
  }
});
