/**
 * Item Categorization Engine
 * Matches user input items to store sections
 */

const storesData = require('./stores.json');

class CategoryEngine {
  constructor() {
    this.stores = storesData.stores;
    this.categoryMap = this.buildCategoryMap();
  }

  /**
   * Build reverse category map for fast lookups
   * Maps item name → { storeId, sectionId, category }
   */
  buildCategoryMap() {
    const map = {};
    
    this.stores.forEach(store => {
      Object.entries(store.categories).forEach(([sectionId, items]) => {
        items.forEach(item => {
          const normalized = item.toLowerCase().trim();
          map[normalized] = {
            storeId: store.id,
            storeName: store.name,
            section: sectionId,
            sectionName: store.layout[sectionId]?.name || sectionId
          };
        });
      });
    });

    return map;
  }

  /**
   * Categorize a single item for a given store
   * Returns { section, sectionName, confidence }
   */
  categorizeItem(itemName, storeId) {
    const normalized = itemName.toLowerCase().trim();
    
    // Direct lookup
    if (this.categoryMap[normalized]) {
      return {
        section: this.categoryMap[normalized].section,
        sectionName: this.categoryMap[normalized].sectionName,
        confidence: 'high'
      };
    }

    // Fuzzy match (contains substring)
    for (const [key, value] of Object.entries(this.categoryMap)) {
      if (key.includes(normalized) || normalized.includes(key)) {
        return {
          section: value.section,
          sectionName: value.sectionName,
          confidence: 'medium'
        };
      }
    }

    // Store-specific fallback
    const store = this.stores.find(s => s.id === storeId);
    if (store) {
      // Try to match against all categories in the store
      for (const [sectionId, items] of Object.entries(store.categories)) {
        for (const item of items) {
          if (item.includes(normalized.split(' ')[0])) {
            return {
              section: sectionId,
              sectionName: store.layout[sectionId]?.name || sectionId,
              confidence: 'low'
            };
          }
        }
      }
    }

    // Default: mark as uncategorized
    return {
      section: 'uncategorized',
      sectionName: 'Other',
      confidence: 'unknown'
    };
  }

  /**
   * Categorize multiple items at once
   */
  categorizeList(items, storeId) {
    return items.map(item => ({
      ...item,
      categorized: this.categorizeItem(item.name, storeId)
    }));
  }

  /**
   * Get store by ID
   */
  getStore(storeId) {
    return this.stores.find(s => s.id === storeId);
  }

  /**
   * Get all stores
   */
  getAllStores() {
    return this.stores.map(s => ({
      id: s.id,
      name: s.name,
      chain: s.chain,
      regions: s.regions
    }));
  }
}

module.exports = CategoryEngine;
