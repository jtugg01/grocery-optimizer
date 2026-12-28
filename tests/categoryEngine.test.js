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

  it('matches catalog terms on token boundaries instead of short substrings', () => {
    assert.equal(engine.categorizeItem('eggplant', 'heb').section, 'produce');
    assert.notEqual(engine.categorizeItem('eggplant', 'heb').section, 'dairy');

    assert.equal(engine.categorizeItem('corn', 'heb').section, 'produce');
    assert.notEqual(engine.categorizeItem('corn', 'heb').section, 'aisle_4');

    assert.equal(engine.categorizeItem('oil', 'heb').section, 'aisle_3');
    assert.notEqual(engine.categorizeItem('oil', 'heb').section, 'aisle_7');

    assert.equal(engine.categorizeItem('tuna', 'heb').section, 'aisle_1');
    assert.equal(engine.categorizeItem('canned tuna', 'heb').section, 'aisle_1');
    assert.equal(engine.categorizeItem('foil', 'heb').section, 'aisle_7');
  });

  it('rejects similar substring mis-maps across stores', () => {
    assert.equal(engine.categorizeItem('eggplant', 'costco').section, 'produce');
    assert.equal(engine.categorizeItem('corn', 'kroger').section, 'produce');
    assert.equal(engine.categorizeItem('oil', 'costco').section, 'pantry');
    assert.notEqual(engine.categorizeItem('oil', 'costco').section, 'household');

    assert.equal(engine.categorizeItem('ham', 'heb').section, 'deli');
    assert.equal(engine.categorizeItem('shampoo', 'heb').section, 'aisle_6');
    assert.equal(engine.categorizeItem('ham', 'aldi').section, 'meat');
    assert.notEqual(engine.categorizeItem('ham', 'aldi').section, 'aisle_3');
    assert.equal(engine.categorizeItem('ham', 'costco').section, 'deli');
    assert.notEqual(engine.categorizeItem('ham', 'costco').section, 'health_beauty');

    assert.equal(engine.categorizeItem('tea', 'heb').section, 'aisle_5');
    assert.equal(engine.categorizeItem('steak', 'heb').section, 'meat');
    assert.equal(engine.categorizeItem('champagne', 'heb').section, 'uncategorized');
    assert.equal(engine.categorizeItem('licorice', 'heb').section, 'uncategorized');
    assert.equal(engine.categorizeItem('goldfish', 'heb').section, 'uncategorized');
    assert.equal(engine.categorizeItem('foil', 'walmart').section, 'aisle_7');
    assert.notEqual(engine.categorizeItem('foil', 'walmart').section, 'aisle_5');
  });

  it('keeps legitimate multi-word and plural matches', () => {
    assert.equal(engine.categorizeItem('organic milk', 'heb').section, 'dairy');
    assert.equal(engine.categorizeItem('green tea', 'heb').section, 'aisle_5');
    assert.equal(engine.categorizeItem('tomatoes', 'costco').section, 'produce');
    assert.equal(engine.categorizeItem('aluminum foil', 'heb').section, 'aisle_7');
    assert.equal(engine.categorizeItem('cream', 'costco').section, 'dairy');
    assert.notEqual(engine.categorizeItem('cream', 'costco').section, 'frozen');
  });

  it('fills obvious catalog gaps such as Costco turkey', () => {
    assert.equal(engine.categorizeItem('turkey', 'costco').section, 'deli');
    assert.equal(engine.categorizeItem('turkey', 'aldi').section, 'meat');
    assert.equal(engine.categorizeItem('canned tuna', 'costco').section, 'pantry');
    assert.equal(engine.categorizeItem('tuna', 'costco').section, 'pantry');
  });
});
