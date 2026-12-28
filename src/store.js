/**
 * Global State Store (Zustand)
 * Manages shopping lists, store selection, and local persistence.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'grocery-optimizer-state';

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createEmptyList(name = 'Shopping List', storeId = null) {
  return {
    id: createId(),
    name,
    items: [],
    storeId,
    createdAt: new Date().toISOString(),
    completedAt: null
  };
}

async function persist(state) {
  const payload = {
    lists: state.lists,
    currentListId: state.currentListId,
    selectedStoreId: state.selectedStoreId,
    storeLocations: state.storeLocations || [],
    activeLocations: state.activeLocations || {}
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export const useGroceryStore = create((set, get) => ({
  lists: [],
  currentListId: null,
  selectedStoreId: null,
  storeLocations: [],
  activeLocations: {},
  hydrated: false,

  persistState: async () => {
    try {
      await persist(get());
    } catch (error) {
      console.error('Failed to save grocery data:', error);
    }
  },

  initStore: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        set({
          lists: Array.isArray(saved.lists) ? saved.lists : [],
          currentListId: saved.currentListId || null,
          selectedStoreId: saved.selectedStoreId || null,
          storeLocations: Array.isArray(saved.storeLocations) ? saved.storeLocations : [],
          activeLocations: saved.activeLocations || {}
        });
      }
    } catch (error) {
      console.error('Failed to load grocery data:', error);
    }

    const { lists, currentListId } = get();
    const currentExists = lists.some((list) => list.id === currentListId);
    if (!currentExists) {
      const list = createEmptyList();
      set({
        lists: lists.length ? [...lists, list] : [list],
        currentListId: list.id
      });
      await get().persistState();
    }

    set({ hydrated: true });
  },

  createList: (name = 'Shopping List') => {
    const newList = createEmptyList(name, get().selectedStoreId);
    set((state) => ({
      lists: [...state.lists, newList],
      currentListId: newList.id
    }));
    get().persistState();
    return newList;
  },

  startNewList: () => {
    const current = get().getCurrentList();
    if (current && current.items.length === 0) {
      return current;
    }
    return get().createList();
  },

  setCurrentList: (listId) => {
    const exists = get().lists.some((list) => list.id === listId);
    if (!exists) return;
    set({ currentListId: listId });
    get().persistState();
  },

  addItem: (itemName, quantity = 1, unit = '') => {
    const { currentListId, lists } = get();
    const name = String(itemName || '').trim();
    if (!currentListId || !name) return null;

    const currentList = lists.find((list) => list.id === currentListId);
    const duplicate = currentList?.items.some(
      (item) => item.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return null;

    const newItem = {
      id: createId(),
      name,
      quantity,
      unit,
      checked: false,
      addedAt: new Date().toISOString()
    };

    set((state) => ({
      lists: state.lists.map((list) =>
        list.id === currentListId
          ? { ...list, items: [...list.items, newItem] }
          : list
      )
    }));
    get().persistState();
    return newItem;
  },

  removeItem: (itemId) => {
    const { currentListId } = get();
    if (!currentListId) return;

    set((state) => ({
      lists: state.lists.map((list) =>
        list.id === currentListId
          ? { ...list, items: list.items.filter((item) => item.id !== itemId) }
          : list
      )
    }));
    get().persistState();
  },

  toggleItem: (itemId) => {
    set((state) => ({
      lists: state.lists.map((list) => ({
        ...list,
        items: list.items.map((item) =>
          item.id === itemId ? { ...item, checked: !item.checked } : item
        )
      }))
    }));
    get().persistState();
  },

  setSelectedStore: (storeId) => {
    const { currentListId } = get();
    set((state) => ({
      selectedStoreId: storeId,
      lists: state.lists.map((list) =>
        list.id === currentListId ? { ...list, storeId } : list
      )
    }));
    get().persistState();
  },

  createStoreLocation: (storeId, name) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) return null;
    const location = {
      id: createId(),
      storeId,
      name: trimmed,
      mirrored: false,
      assignment: {}
    };
    set((state) => ({
      storeLocations: [...state.storeLocations, location],
      activeLocations: { ...state.activeLocations, [storeId]: location.id }
    }));
    get().persistState();
    return location;
  },

  selectStoreLocation: (storeId, locationId) => {
    set((state) => ({
      activeLocations: { ...state.activeLocations, [storeId]: locationId || null }
    }));
    get().persistState();
  },

  updateStoreLocation: (locationId, changes) => {
    set((state) => ({
      storeLocations: state.storeLocations.map((location) =>
        location.id === locationId ? { ...location, ...changes } : location
      )
    }));
    get().persistState();
  },

  deleteStoreLocation: (locationId) => {
    set((state) => {
      const location = state.storeLocations.find((entry) => entry.id === locationId);
      const activeLocations = { ...state.activeLocations };
      if (location && activeLocations[location.storeId] === locationId) {
        activeLocations[location.storeId] = null;
      }
      return {
        storeLocations: state.storeLocations.filter((entry) => entry.id !== locationId),
        activeLocations
      };
    });
    get().persistState();
  },

  getCurrentList: () => {
    const { currentListId, lists } = get();
    return lists.find((list) => list.id === currentListId) || null;
  },

  deleteList: (listId) => {
    set((state) => {
      const lists = state.lists.filter((list) => list.id !== listId);
      let currentListId = state.currentListId === listId ? null : state.currentListId;
      if (!currentListId) {
        const replacement = lists[lists.length - 1] || createEmptyList('Shopping List', state.selectedStoreId);
        if (!lists.length) {
          lists.push(replacement);
        }
        currentListId = (lists[lists.length - 1] || replacement).id;
      }
      return { lists, currentListId };
    });
    get().persistState();
  },

  clearCurrentList: () => {
    const { currentListId } = get();
    if (!currentListId) return;

    set((state) => ({
      lists: state.lists.map((list) =>
        list.id === currentListId ? { ...list, items: [] } : list
      )
    }));
    get().persistState();
  }
}));
