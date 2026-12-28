const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const CategoryEngine = require('../src/engines/categoryEngine');
const RouteOptimizer = require('../src/engines/routeOptimizer');
const { floorPlans, buildMapLegs, crossesDepartment } = require('../src/engines/floorMap');
const {
  registerLocation,
  swapSections,
  getShelves,
  locateItem,
  searchProducts,
  optimizeRoute,
  routeFeet,
  getFacilities,
  detailedSegments
} = require('../src/engines/mapDetails');

const engine = new CategoryEngine();

function routeFor(storeId, names) {
  const store = engine.getStore(storeId);
  const items = names.map((name, index) => ({ id: String(index), name }));
  return new RouteOptimizer(store, engine.categorizeList(items, storeId)).optimizeRoute();
}

describe('detailed store maps', () => {
  it('assigns products to shelves and finds them by search', () => {
    const store = engine.getStore('heb');
    const shelves = getShelves(store, 'aisle_2');
    assert.equal(shelves.length, 6);
    const shelf = locateItem(store, 'aisle_2', 'pasta');
    assert.ok(shelf.products.includes('pasta'));
    const results = searchProducts(store, 'pasta');
    assert.ok(results.some((result) => result.sectionId === 'aisle_2' && result.shelfId === shelf.id));
  });

  it('creates custom mirrored layouts without changing the default store', () => {
    const original = JSON.stringify(floorPlans.heb);
    const location = { id: 'test', assignment: {}, mirrored: true };
    location.assignment = swapSections('heb', location, 'produce', 'bakery');
    const mapId = registerLocation('heb', location);
    assert.notEqual(mapId, 'heb');
    assert.equal(JSON.stringify(floorPlans.heb), original);

    const route = routeFor('heb', ['apples', 'milk', 'bread', 'pasta']);
    const legs = buildMapLegs(mapId, route);
    legs.slice(1).forEach((leg) => {
      assert.ok(leg.length > 0);
      for (let i = 1; i < leg.length; i += 1) {
        assert.equal(crossesDepartment(floorPlans[mapId], leg[i - 1], leg[i]), false);
      }
    });
  });

  engine.getAllStores().forEach(({ id }) => {
    it(`optimizes ${id} routes while preserving every stop`, () => {
      const route = routeFor(id, ['milk', 'apples', 'bread', 'chicken', 'pasta', 'chips', 'water', 'xyzzy123']);
      const optimized = optimizeRoute(id, route);
      assert.equal(optimized[0].section, 'entrance');
      assert.equal(optimized[optimized.length - 1].section, 'checkout');
      assert.deepEqual(
        optimized.map((step) => step.section).sort(),
        route.map((step) => step.section).sort()
      );
      assert.ok(routeFeet(id, optimized) <= routeFeet(id, route) + 0.01);
      assert.equal(getFacilities(id).length, 2);
      const legs = buildMapLegs(id, optimized);
      assert.ok(detailedSegments(id, legs, 1).length > 0);
    });
  });
});
