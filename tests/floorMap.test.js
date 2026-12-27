const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const storesData = require('../src/data/stores.json');
const { floorPlans, findPath, buildMapLegs, crossesDepartment } = require('../src/engines/floorMap');

describe('store floor plans', () => {
  storesData.stores.forEach((store) => {
    it(`maps every ${store.name} section without overlapping shelves`, () => {
      const plan = floorPlans[store.id];
      assert.ok(plan, `${store.id} has a floor plan`);
      Object.keys(store.layout).forEach((id) => {
        assert.ok(plan.sections[id], `${store.id} is missing ${id}`);
      });
      assert.ok(plan.sections.uncategorized);

      const entries = Object.entries(plan.sections);
      entries.forEach(([id, { rect }]) => {
        const [x, y, w, h] = rect;
        assert.ok(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 100, `${id} is inside the store`);
      });
      for (let i = 0; i < entries.length; i += 1) {
        for (let j = i + 1; j < entries.length; j += 1) {
          const [aId, a] = entries[i];
          const [bId, b] = entries[j];
          const [ax, ay, aw, ah] = a.rect;
          const [bx, by, bw, bh] = b.rect;
          const overlap = ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
          assert.equal(overlap, false, `${store.id}: ${aId} overlaps ${bId}`);
        }
      }
    });

    it(`routes between every ${store.name} section along walkways`, () => {
      const plan = floorPlans[store.id];
      const ids = Object.keys(plan.sections);
      ids.forEach((id) => {
        if (id === 'entrance') return;
        const path = findPath(store.id, 'entrance', id);
        assert.ok(path.length >= 2, `${store.id}: path to ${id}`);
        const section = plan.sections[id];
        const accesses = section.accesses || [section.access];
        assert.ok(
          accesses.some((point) => point[0] === path[path.length - 1][0] && point[1] === path[path.length - 1][1]),
          `${store.id}: path ends at ${id}`
        );
        for (let i = 1; i < path.length; i += 1) {
          const a = path[i - 1];
          const b = path[i];
          assert.ok(a[0] === b[0] || a[1] === b[1], 'path follows straight walkways');
          assert.equal(crossesDepartment(plan, a, b), false, `${store.id}: path to ${id} crosses a department`);
        }
      });

      const route = ids.map((section) => ({ section }));
      const legs = buildMapLegs(store.id, route);
      assert.equal(legs.length, route.length);
      legs.slice(1).forEach((leg) => assert.ok(leg.length > 0));
    });
  });

  it('uses a different floor plan for each store', () => {
    const serialized = storesData.stores.map((store) => JSON.stringify(floorPlans[store.id]));
    assert.equal(new Set(serialized).size, storesData.stores.length);
  });
});
