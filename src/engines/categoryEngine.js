/**
 * Item Categorization Engine
 * Matches user input items to a specific store's sections.
 */

const storesData = require('../data/stores.json');

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function tokenize(value) {
  const normalized = normalize(value);
  return normalized ? normalized.split(' ') : [];
}

function stemToken(token) {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) {
    return `${token.slice(0, -3)}y`;
  }
  if (/(?:s|x|z|ch|sh)es$/.test(token) && token.length > 4) {
    return token.slice(0, -2);
  }
  if (token.endsWith('oes') && token.length > 4) {
    return token.slice(0, -2);
  }
  if (token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

function tokensEqual(left, right) {
  return left === right || stemToken(left) === stemToken(right);
}

function containsTokenSequence(haystack, needle) {
  if (!needle.length || needle.length > haystack.length) return false;

  for (let i = 0; i <= haystack.length - needle.length; i += 1) {
    let matched = true;
    for (let j = 0; j < needle.length; j += 1) {
      if (!tokensEqual(haystack[i + j], needle[j])) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }

  return false;
}

function termsMatch(inputNormalized, catalogTerm) {
  const inputTokens = tokenize(inputNormalized);
  const termTokens = tokenize(catalogTerm);
  return (
    containsTokenSequence(inputTokens, termTokens) ||
    containsTokenSequence(termTokens, inputTokens)
  );
}

class CategoryEngine {
  constructor(stores = storesData.stores) {
    this.stores = stores;
    this.indexes = this.buildIndexes();
  }

  buildIndexes() {
    const indexes = {};

    this.stores.forEach((store) => {
      const exact = new Map();
      const terms = [];

      Object.entries(store.categories || {}).forEach(([sectionId, items]) => {
        items.forEach((item) => {
          const normalized = normalize(item);
          if (!normalized) return;
          if (!exact.has(normalized)) {
            exact.set(normalized, sectionId);
          }
          terms.push({ term: normalized, sectionId });
        });
      });

      terms.sort((a, b) => b.term.length - a.term.length);
      indexes[store.id] = { exact, terms };
    });

    return indexes;
  }

  getStore(storeId) {
    return this.stores.find((store) => store.id === storeId) || null;
  }

  getAllStores() {
    return this.stores.map((store) => ({
      id: store.id,
      name: store.name,
      chain: store.chain,
      regions: store.regions
    }));
  }

  sectionName(store, sectionId) {
    if (sectionId === 'uncategorized') return 'Other';
    return store?.layout?.[sectionId]?.name || sectionId;
  }

  categorizeItem(itemName, storeId) {
    const store = this.getStore(storeId);
    const normalized = normalize(itemName);

    if (!store || !normalized) {
      return {
        section: 'uncategorized',
        sectionName: 'Other',
        confidence: 'unknown'
      };
    }

    const index = this.indexes[store.id];
    const exactSection = index.exact.get(normalized);
    if (exactSection) {
      return {
        section: exactSection,
        sectionName: this.sectionName(store, exactSection),
        confidence: 'high'
      };
    }

    const inputTokens = tokenize(normalized);
    const match = index.terms.find(({ term }) => termsMatch(normalized, term));

    if (match) {
      const termTokens = tokenize(match.term);
      return {
        section: match.sectionId,
        sectionName: this.sectionName(store, match.sectionId),
        confidence: containsTokenSequence(inputTokens, termTokens) ? 'medium' : 'low'
      };
    }

    return {
      section: 'uncategorized',
      sectionName: 'Other',
      confidence: 'unknown'
    };
  }

  categorizeList(items, storeId) {
    return items.map((item) => ({
      ...item,
      categorized: this.categorizeItem(item.name, storeId)
    }));
  }
}

module.exports = CategoryEngine;
