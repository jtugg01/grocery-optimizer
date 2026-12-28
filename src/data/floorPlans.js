// Illustrative overhead layouts for each supported chain.
// Coordinates are percentages of the store floor: [x, y, width, height].
// Walkways are the horizontal (hy) and vertical (vx) corridors between shelves.

function verticalAisles(ids, startX, pitch, width, y, height) {
  return Object.fromEntries(ids.map((id, index) => {
    const x = startX + index * pitch;
    const cx = x + width / 2;
    return [id, {
      rect: [x, y, width, height],
      kind: 'vertical',
      access: [cx, y + 3],
      accesses: [[cx, y + 3], [cx, y + height - 3]]
    }];
  }));
}

function horizontalAisles(ids, x, width, startY, pitch, height) {
  return Object.fromEntries(ids.map((id, index) => {
    const y = startY + index * pitch;
    const cy = y + height / 2;
    return [id, {
      rect: [x, y, width, height],
      kind: 'horizontal',
      access: [x + 3, cy],
      accesses: [[x + 3, cy], [x + width - 3, cy]]
    }];
  }));
}

function department(rect, side, corridor) {
  const [x, y, w, h] = rect;
  const access = side === 'vertical'
    ? [corridor, y + h / 2]
    : [x + w / 2, corridor];
  return { rect, kind: 'department', access };
}

function door(rect) {
  const [x, y, w] = rect;
  return { rect, kind: 'door', access: [x + w / 2, 86] };
}

function plan(sections, vx, hy) {
  const aisleX = Object.values(sections).filter((s) => s.kind === 'vertical').map((s) => s.access[0]);
  const aisleY = Object.values(sections).filter((s) => s.kind === 'horizontal').map((s) => s.access[1]);
  return {
    sections,
    vx: [...new Set([...vx, ...aisleX])].sort((a, b) => a - b),
    hy: [...new Set([...hy, ...aisleY])].sort((a, b) => a - b)
  };
}

const floorPlans = {
  heb: plan({
    entrance: door([2, 90, 24, 8]),
    produce: department([2, 54, 13, 28], 'vertical', 18),
    bakery: department([2, 22, 13, 28], 'vertical', 18),
    deli: department([2, 2, 22, 12], 'horizontal', 18),
    dairy: department([26, 2, 22, 12], 'horizontal', 18),
    meat: department([50, 2, 22, 12], 'horizontal', 18),
    seafood: department([74, 2, 24, 12], 'horizontal', 18),
    ...verticalAisles(
      ['aisle_1', 'aisle_2', 'aisle_3', 'aisle_4', 'aisle_5', 'aisle_6', 'aisle_7'],
      21.5, 8.5, 6.5, 23, 58
    ),
    frozen: department([85, 22, 13, 60], 'vertical', 82),
    uncategorized: department([38, 90, 24, 8], 'horizontal', 86),
    checkout: door([74, 90, 24, 8])
  }, [18, 82], [18, 86]),

  kroger: plan({
    entrance: door([74, 90, 24, 8]),
    produce: department([85, 54, 13, 28], 'vertical', 82),
    floral: department([85, 22, 13, 28], 'vertical', 82),
    dairy: department([78, 2, 20, 12], 'horizontal', 18),
    meat: department([59, 2, 17, 12], 'horizontal', 18),
    seafood: department([40, 2, 17, 12], 'horizontal', 18),
    deli: department([21, 2, 17, 12], 'horizontal', 18),
    bakery: department([2, 2, 17, 12], 'horizontal', 18),
    pharmacy: department([2, 22, 13, 28], 'vertical', 18),
    ...verticalAisles(
      ['aisle_1', 'aisle_2', 'aisle_3', 'aisle_4', 'aisle_5', 'aisle_6'],
      21.5, 10, 7.5, 23, 58
    ),
    frozen: department([2, 54, 13, 28], 'vertical', 18),
    uncategorized: department([38, 90, 24, 8], 'horizontal', 86),
    checkout: door([2, 90, 24, 8])
  }, [18, 82], [18, 86]),

  walmart: plan({
    entrance: door([2, 90, 24, 8]),
    grocery_entrance: department([2, 64, 13, 18], 'vertical', 18),
    produce: department([2, 43, 13, 18], 'vertical', 18),
    bakery: department([2, 22, 13, 18], 'vertical', 18),
    deli: department([2, 2, 22, 12], 'horizontal', 18),
    meat: department([26, 2, 22, 12], 'horizontal', 18),
    dairy: department([50, 2, 22, 12], 'horizontal', 18),
    frozen: department([74, 2, 24, 12], 'horizontal', 18),
    ...horizontalAisles(['aisle_1', 'aisle_2', 'aisle_3', 'aisle_4'], 22, 26, 22, 16, 12),
    ...horizontalAisles(['aisle_5', 'aisle_6', 'aisle_7', 'aisle_8'], 54, 26, 22, 16, 12),
    uncategorized: department([85, 22, 13, 60], 'vertical', 82),
    checkout: door([74, 90, 24, 8])
  }, [18, 51, 82], [18, 86]),

  aldi: plan({
    entrance: door([2, 90, 26, 8]),
    produce: department([2, 23, 14, 59], 'vertical', 19),
    dairy: department([2, 2, 30, 13], 'horizontal', 19),
    meat: department([35, 2, 30, 13], 'horizontal', 19),
    bread: department([68, 2, 30, 13], 'horizontal', 19),
    frozen: department([84, 23, 14, 59], 'vertical', 81),
    ...horizontalAisles(['aisle_1', 'aisle_2', 'aisle_3'], 23, 54, 23, 21, 16),
    uncategorized: department([37, 90, 26, 8], 'horizontal', 86),
    checkout: door([72, 90, 26, 8])
  }, [19, 81], [19, 86]),

  costco: plan({
    entrance: door([72, 90, 26, 8]),
    produce: department([85, 54, 13, 28], 'vertical', 82),
    bakery: department([85, 22, 13, 28], 'vertical', 82),
    deli: department([68, 2, 30, 12], 'horizontal', 18),
    meat: department([35, 2, 30, 12], 'horizontal', 18),
    dairy: department([2, 2, 30, 12], 'horizontal', 18),
    frozen: department([2, 22, 13, 60], 'vertical', 18),
    ...horizontalAisles(['pantry', 'beverages', 'household', 'health_beauty'], 22, 56, 22, 16, 11),
    uncategorized: department([37, 90, 26, 8], 'horizontal', 86),
    checkout: door([2, 90, 26, 8])
  }, [18, 82], [18, 86])
};

module.exports = floorPlans;
