const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const CategoryEngine = require('../src/engines/categoryEngine');
const storesData = require('../src/data/stores.json');

const engine = new CategoryEngine();

describe('store data', () => {
  it('maps every category key onto a layout section', () => {
    storesData.stores.forEach((store) => {
      Object.keys(store.categories).forEach((sectionId) => {
        assert.ok(
          store.layout[sectionId],
          `${store.id} category ${sectionId} is missing from layout`
        );
      });
    });
  });
});

describe('CategoryEngine', () => {
  it('categorizes common H-E-B items into that store layout', () => {
    assert.equal(engine.categorizeItem('milk', 'heb').section, 'dairy');
    assert.equal(engine.categorizeItem('apples', 'heb').section, 'produce');
    assert.equal(engine.categorizeItem('cereal', 'heb').section, 'aisle_2');
    assert.equal(engine.categorizeItem('chips', 'heb').section, 'aisle_4');
    assert.equal(engine.categorizeItem('canned soup', 'heb').section, 'aisle_1');
  });

  it('uses each store layout instead of a shared map', () => {
    assert.equal(engine.categorizeItem('cereal', 'kroger').section, 'aisle_2');
    assert.equal(engine.categorizeItem('cereal', 'walmart').section, 'aisle_2');
    assert.equal(engine.categorizeItem('cereal', 'aldi').section, 'aisle_1');
    assert.equal(engine.categorizeItem('cereal', 'costco').section, 'pantry');
    assert.equal(engine.categorizeItem('bread', 'aldi').section, 'bread');
    assert.equal(engine.categorizeItem('bread', 'heb').section, 'bakery');
  });

  it('sends unknown items to Other', () => {
    const result = engine.categorizeItem('xyzzy123', 'heb');
    assert.equal(result.section, 'uncategorized');
    assert.equal(result.sectionName, 'Other');
  });
});
