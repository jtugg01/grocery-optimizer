const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const CategoryEngine = require('../src/engines/categoryEngine');
const RouteOptimizer = require('../src/engines/routeOptimizer');

const engine = new CategoryEngine();

function routeFor(storeId, names) {
  const store = engine.getStore(storeId);
  const items = names.map((name, index) => ({
    id: String(index),
    name,
    categorized: engine.categorizeItem(name, storeId)
  }));
  return new RouteOptimizer(store, items).optimizeRoute();
}

describe('RouteOptimizer', () => {
  it('walks an H-E-B list in store layout order', () => {
    const route = routeFor('heb', ['milk', 'chicken', 'bread', 'apples']);
    assert.deepEqual(
      route.map((step) => step.section),
      ['entrance', 'produce', 'bakery', 'dairy', 'meat', 'checkout']
    );
  });

  it('uses Aldi bread instead of a bakery section', () => {
    const route = routeFor('aldi', ['bread', 'milk']);
    assert.deepEqual(
      route.map((step) => step.section),
      ['entrance', 'dairy', 'bread', 'checkout']
    );
  });

  it('puts unknown items in Other before checkout', () => {
    const route = routeFor('heb', ['milk', 'xyzzy123']);
    assert.deepEqual(
      route.map((step) => step.section),
      ['entrance', 'dairy', 'uncategorized', 'checkout']
    );
  });
});
