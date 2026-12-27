const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { buildDirections, summarizeDirections } = require('../src/utils/directions');

describe('directions', () => {
  it('turns a store route into Maps-style walking steps', () => {
    const directions = buildDirections([
      { section: 'entrance', sectionName: 'Entrance', items: [], itemCount: 0 },
      { section: 'produce', sectionName: 'Produce', items: [{ name: 'apples' }], itemCount: 1 },
      { section: 'checkout', sectionName: 'Checkout', items: [], itemCount: 0 }
    ]);

    assert.equal(directions[0].instruction, 'Start at Entrance');
    assert.equal(directions[1].instruction, 'Continue to Produce');
    assert.equal(directions[1].detail, 'Pick up apples');
    assert.equal(directions[2].instruction, 'Arrive at Checkout');
    assert.equal(summarizeDirections(directions).stopCount, 1);
  });
});
