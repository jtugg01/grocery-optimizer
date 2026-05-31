/**
 * Route Display Screen
 * Shows optimized walking path with sections and items
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
    padding: 16
  },
  summaryCard: {
    backgroundColor: '#1a2a3a',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#00ff88'
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  summaryLabel: {
    color: '#888',
    fontSize: 13
  },
  summaryValue: {
    color: '#00ff88',
    fontSize: 13,
    fontWeight: 'bold'
  },
  routeList: {
    flex: 1,
    marginBottom: 16
  },
  routeSection: {
    backgroundColor: '#1a2a3a',
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333'
  },
  routeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  routeOrder: {
    backgroundColor: '#00d4ff',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  routeOrderText: {
    color: '#0a0e27',
    fontWeight: 'bold',
    fontSize: 14
  },
  routeSectionName: {
    color: '#00d4ff',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1
  },
  itemCount: {
    color: '#888',
    fontSize: 12
  },
  itemList: {
    marginLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#00d4ff',
    paddingLeft: 12
  },
  itemName: {
    color: '#e8f4f8',
    fontSize: 13,
    paddingVertical: 4
  },
  buttons: {
    gap: 8
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#1a2a3a',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#00d4ff'
  },
  buttonText: {
    color: '#00d4ff',
    fontWeight: 'bold',
    marginLeft: 8
  },
  primaryButton: {
    backgroundColor: '#00d4ff',
    borderColor: '#00d4ff'
  },
  primaryButtonText: {
    color: '#0a0e27'
  }
});

export default function RouteScreen({ route, navigation }) {
  const { route: routeData, summary } = route.params;
  const [checkedSections, setCheckedSections] = useState(new Set());

  const toggleSection = (sectionIndex) => {
    const newChecked = new Set(checkedSections);
    if (newChecked.has(sectionIndex)) {
      newChecked.delete(sectionIndex);
    } else {
      newChecked.add(sectionIndex);
    }
    setCheckedSections(newChecked);
  };

  const handleStartShopping = () => {
    Alert.alert(
      'Start Shopping',
      'You are ready to go! Follow the route and check off sections as you complete them.',
      [{ text: 'OK' }]
    );
  };

  const handlePrint = () => {
    Alert.alert('Print', 'Print feature coming soon!');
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
          <Text style={styles.summaryValue}>
            {summary.sectionsToVisit}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Est. Time Saved</Text>
          <Text style={styles.summaryValue}>
            {summary.estimatedTime.estimatedTimeSaved}
          </Text>
        </View>
      </View>

      <FlatList
        style={styles.routeList}
        data={routeData}
        keyExtractor={(item, index) => `${item.section}-${index}`}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[
              styles.routeSection,
              checkedSections.has(index) && { opacity: 0.6 }
            ]}
            onPress={() => item.itemCount > 0 && toggleSection(index)}
          >
            <View style={styles.routeSectionHeader}>
              {checkedSections.has(index) ? (
                <Ionicons
                  name="checkbox"
                  size={32}
                  color="#00ff88"
                  style={styles.routeOrder}
                />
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
                {item.items.map((item, idx) => (
                  <Text key={idx} style={styles.itemName}>
                    • {item.name}
                  </Text>
                ))}
              </View>
            )}
          </TouchableOpacity>
        )}
      />

      <View style={styles.buttons}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={handleStartShopping}
        >
          <Ionicons name="checkmark-circle" size={20} color="#0a0e27" />
          <Text style={[styles.buttonText, styles.primaryButtonText]}>
            Start Shopping
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handlePrint}>
          <Ionicons name="print" size={20} color="#00d4ff" />
          <Text style={styles.buttonText}>Print Route</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
