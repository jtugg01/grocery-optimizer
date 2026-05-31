/**
 * Global State Store (Zustand)
 * Manages shopping lists, store selection, routes
 */

import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useGroceryStore = create((set, get) => ({
  // State
  lists: [], // Array of lists
  currentListId: null,
  selectedStoreId: null,
  currentRoute: null,

  // Actions

  /**
   * Initialize store from AsyncStorage
   */
  initStore: async () => {
    try {
      const savedLists = await AsyncStorage.getItem('groceryLists');
      const savedCurrentListId = await AsyncStorage.getItem('currentListId');
      const savedStoreId = await AsyncStorage.getItem('selectedStoreId');

      if (savedLists) {
        set({ lists: JSON.parse(savedLists) });
      }
      if (savedCurrentListId) {
        set({ currentListId: savedCurrentListId });
      }
      if (savedStoreId) {
        set({ selectedStoreId: savedStoreId });
      }
    } catch (error) {
      console.error('Failed to load store from AsyncStorage:', error);
    }
  },

  /**
   * Create new shopping list
   */
  createList: (name = 'Shopping List') => {
    const newList = {
      id: uuidv4(),
      name,
      items: [],
      storeId: get().selectedStoreId,
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    set(state => {
      const updated = { lists: [...state.lists, newList], currentListId: newList.id };
      AsyncStorage.setItem('groceryLists', JSON.stringify(updated.lists));
      AsyncStorage.setItem('currentListId', newList.id);
      return updated;
    });

    return newList;
  },

  /**
   * Add item to current list
   */
  addItem: (itemName, quantity = 1, unit = '') => {
    const { currentListId, lists } = get();
    if (!currentListId) return null;

    set(state => {
      const updatedLists = state.lists.map(list => {
        if (list.id === currentListId) {
          const newItem = {
            id: uuidv4(),
            name: itemName,
            quantity,
            unit,
            checked: false,
            addedAt: new Date().toISOString()
          };
          return { ...list, items: [...list.items, newItem] };
        }
        return list;
      });

      AsyncStorage.setItem('groceryLists', JSON.stringify(updatedLists));
      return { lists: updatedLists };
    });
  },

  /**
   * Remove item from list
   */
  removeItem: (itemId) => {
    const { currentListId } = get();
    if (!currentListId) return;

    set(state => {
      const updatedLists = state.lists.map(list => {
        if (list.id === currentListId) {
          return {
            ...list,
            items: list.items.filter(item => item.id !== itemId)
          };
        }
        return list;
      });

      AsyncStorage.setItem('groceryLists', JSON.stringify(updatedLists));
      return { lists: updatedLists };
    });
  },

  /**
   * Toggle item checked status
   */
  toggleItem: (itemId) => {
    const { currentListId } = get();
    if (!currentListId) return;

    set(state => {
      const updatedLists = state.lists.map(list => {
        if (list.id === currentListId) {
          return {
            ...list,
            items: list.items.map(item =>
              item.id === itemId ? { ...item, checked: !item.checked } : item
            )
          };
        }
        return list;
      });

      AsyncStorage.setItem('groceryLists', JSON.stringify(updatedLists));
      return { lists: updatedLists };
    });
  },

  /**
   * Select store
   */
  setSelectedStore: (storeId) => {
    set({ selectedStoreId: storeId });
    AsyncStorage.setItem('selectedStoreId', storeId);
  },

  /**
   * Set current route
   */
  setRoute: (route) => {
    set({ currentRoute: route });
  },

  /**
   * Get current list
   */
  getCurrentList: () => {
    const { currentListId, lists } = get();
    return lists.find(l => l.id === currentListId);
  },

  /**
   * Delete list
   */
  deleteList: (listId) => {
    set(state => {
      const updated = {
        lists: state.lists.filter(l => l.id !== listId),
        currentListId:
          state.currentListId === listId ? null : state.currentListId
      };
      AsyncStorage.setItem('groceryLists', JSON.stringify(updated.lists));
      return updated;
    });
  },

  /**
   * Clear current list
   */
  clearCurrentList: () => {
    const { currentListId } = get();
    if (!currentListId) return;

    set(state => {
      const updatedLists = state.lists.map(list => {
        if (list.id === currentListId) {
          return { ...list, items: [] };
        }
        return list;
      });

      AsyncStorage.setItem('groceryLists', JSON.stringify(updatedLists));
      return { lists: updatedLists };
    });
  }
}));
