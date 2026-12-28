const floorPlans = require('../data/floorPlans');
const storesData = require('../data/stores.json');
const { buildMapLegs, findPath } = require('./floorMap');

// Approximate dimensions used only to express distances on illustrative maps.
const DIMENSIONS = {
  heb: { width: 100, depth: 80 },
  kroger: { width: 95, depth: 75 },
  walmart: { width: 140, depth: 100 },
  aldi: { width: 55, depth: 40 },
  costco: { width: 160, depth: 110 }
};

const FACILITIES = {
  heb: ['Carts', 'Restrooms'],
  kroger: ['Restrooms', 'Carts'],
  walmart: ['Carts', 'Restrooms'],
  aldi: ['Carts', 'Recycling'],
  costco: ['Food court', 'Carts']
};

function baseId(mapId) {
  return String(mapId || '').split('::')[0];
}

function getFacilities(mapId) {
  const plan = floorPlans[mapId];
  if (!plan) return [];
  const names = FACILITIES[baseId(mapId)] || ['Carts', 'Restrooms'];
  const front = Object.values(plan.sections)
    .filter((section) => section.rect[1] >= 89)
    .map((section) => section.rect)
    .sort((a, b) => a[0] - b[0]);
  const gaps = [];
  for (let i = 1; i < front.length; i += 1) {
    const left = front[i - 1][0] + front[i - 1][2] + 1;
    const right = front[i][0] - 1;
    if (right - left >= 5) gaps.push([left, right]);
  }

  if (gaps.length === 1 && names.length > 1) {
    const [left, right] = gaps[0];
    const middle = (left + right) / 2;
    gaps.splice(0, 1, [left, middle - 1], [middle + 1, right]);
  }

  return gaps.slice(0, names.length).map(([left, right], index) => ({
    id: `facility-${index + 1}`,
    name: names[index],
    rect: [left, 90, right - left, 8]
  }));
}

function registerLocation(storeId, location) {
  if (!location || !floorPlans[storeId]) return storeId;
  const assignment = location.assignment || {};
  const mapId = `${storeId}::${location.id}::${JSON.stringify([Boolean(location.mirrored), assignment])}`;
  if (floorPlans[mapId]) return mapId;

  const base = floorPlans[storeId];
  const mirrored = Boolean(location.mirrored);
  const mirrorPoint = ([x, y]) => (mirrored ? [100 - x, y] : [x, y]);
  const sections = {};

  Object.keys(base.sections).forEach((id) => {
    const slot = base.sections[assignment[id]] || base.sections[id];
    const [x, y, w, h] = slot.rect;
    const section = {
      ...slot,
      rect: [mirrored ? 100 - x - w : x, y, w, h],
      access: mirrorPoint(slot.access)
    };
    if (slot.accesses) section.accesses = slot.accesses.map(mirrorPoint);
    sections[id] = section;
  });

  floorPlans[mapId] = {
    sections,
    vx: base.vx.map((x) => (mirrored ? 100 - x : x)).sort((a, b) => a - b),
    hy: [...base.hy]
  };
  return mapId;
}

function swapSections(storeId, location, first, second) {
  const base = floorPlans[storeId];
  if (!base || !base.sections[first] || !base.sections[second] || first === second) {
    return location.assignment || {};
  }
  const assignment = {};
  Object.keys(base.sections).forEach((id) => {
    assignment[id] = (location.assignment && location.assignment[id]) || id;
  });
  const temp = assignment[first];
  assignment[first] = assignment[second];
  assignment[second] = temp;
  return assignment;
}

function canonical(value) {
  return String(value || '').toLowerCase().trim().replace(/(ies)$/, 'y').replace(/s$/, '');
}

function getShelves(store, sectionId, mapId = store.id) {
  const section = floorPlans[mapId]?.sections[sectionId];
  if (!section || section.kind === 'door') return [];
  const seen = new Set();
  const products = (store.categories?.[sectionId] || []).filter((product) => {
    const c = canonical(product);
    if (seen.has(c)) return false;
    seen.add(c);
    return true;
  });

  const isAisle = section.kind === 'vertical' || section.kind === 'horizontal';
  const sides = section.kind === 'vertical'
    ? ['Left shelf', 'Right shelf']
    : section.kind === 'horizontal'
      ? ['Upper shelf', 'Lower shelf']
      : ['Display'];
  const bayCount = 3;
  const shelves = [];

  for (let bay = 0; bay < bayCount; bay += 1) {
    sides.forEach((side, sideIndex) => {
      shelves.push({
        id: `${sectionId}-${bay}-${sideIndex}`,
        bay: String.fromCharCode(65 + bay),
        bayIndex: bay,
        side,
        sideIndex,
        products: []
      });
    });
  }

  products.forEach((product, index) => {
    // Fill along the aisle so neighboring products stay together.
    const groupSize = Math.max(1, Math.ceil(products.length / shelves.length));
    const target = Math.min(shelves.length - 1, Math.floor(index / groupSize));
    shelves[target].products.push(product);
  });

  return isAisle || products.length ? shelves : [];
}

function locateItem(store, sectionId, itemName, mapId = store.id) {
  const shelves = getShelves(store, sectionId, mapId);
  const normalized = String(itemName || '').toLowerCase().trim();
  let best = null;
  let bestLength = 0;
  shelves.forEach((shelf) => {
    shelf.products.forEach((product) => {
      const p = product.toLowerCase();
      const exact = p === normalized || canonical(p) === canonical(normalized);
      const partial = normalized.includes(p) || p.includes(normalized);
      const score = exact ? 1000 + p.length : partial ? p.length : 0;
      if (score > bestLength) {
        bestLength = score;
        best = shelf;
      }
    });
  });
  return best;
}

function shelfLabel(shelf) {
  if (!shelf) return 'Ask customer service';
  return `Bay ${shelf.bay} · ${shelf.side}`;
}

function searchProducts(store, query, mapId = store.id) {
  const q = String(query || '').toLowerCase().trim();
  if (!q) return [];
  const results = [];
  Object.keys(floorPlans[mapId]?.sections || {}).forEach((sectionId) => {
    const name = sectionId === 'uncategorized'
      ? 'Other items'
      : store.layout[sectionId]?.name || sectionId;
    if (name.toLowerCase().includes(q)) {
      results.push({ key: `section-${sectionId}`, sectionId, name, detail: 'Store section' });
    }
    getShelves(store, sectionId, mapId).forEach((shelf) => {
      shelf.products.forEach((product) => {
        if (product.toLowerCase().includes(q)) {
          results.push({
            key: `${sectionId}-${product}`,
            sectionId,
            name: product,
            detail: `${name} · ${shelfLabel(shelf)}`,
            shelfId: shelf.id
          });
        }
      });
    });
  });
  return results.slice(0, 8);
}

function segmentFeet(mapId, a, b) {
  const d = DIMENSIONS[baseId(mapId)] || DIMENSIONS.heb;
  const meters = Math.abs(b[0] - a[0]) / 100 * d.width + Math.abs(b[1] - a[1]) / 100 * d.depth;
  return meters * 3.28084;
}

function pathFeet(mapId, path = []) {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) total += segmentFeet(mapId, path[i - 1], path[i]);
  return total;
}

function routeFeet(mapId, route) {
  return buildMapLegs(mapId, route).reduce((sum, leg) => sum + pathFeet(mapId, leg), 0);
}

function formatDistance(feet) {
  const rounded = Math.max(0, Math.round(feet / 5) * 5);
  if (rounded >= 1000) return `${(rounded / 5280).toFixed(1)} mi`;
  return `${rounded} ft`;
}

function renumber(route) {
  return route.map((step, index) => ({ ...step, order: index }));
}

function optimizeRoute(mapId, route) {
  if (!floorPlans[mapId] || route.length <= 3) return route;
  const start = route[0];
  const end = route[route.length - 1];
  const middle = route.slice(1, -1);

  const distance = (a, b) => {
    if (a.section === b.section) return 0;
    return pathFeet(mapId, findPath(mapId, a.section, b.section));
  };
  const cost = (steps) => {
    let total = distance(start, steps[0]);
    for (let i = 1; i < steps.length; i += 1) total += distance(steps[i - 1], steps[i]);
    return total + distance(steps[steps.length - 1], end);
  };

  const nearest = [];
  const remaining = [...middle];
  let current = start;
  while (remaining.length) {
    let bestIndex = 0;
    let bestDistance = Infinity;
    remaining.forEach((step, index) => {
      const d = distance(current, step);
      if (d < bestDistance) {
        bestDistance = d;
        bestIndex = index;
      }
    });
    current = remaining.splice(bestIndex, 1)[0];
    nearest.push(current);
  }

  const improve = (initial) => {
    let steps = [...initial];
    let best = cost(steps);
    for (let iteration = 0; iteration < 20; iteration += 1) {
      let changed = false;
      for (let i = 0; i < steps.length - 1; i += 1) {
        for (let j = i + 1; j < steps.length; j += 1) {
          const candidate = [
            ...steps.slice(0, i),
            ...steps.slice(i, j + 1).reverse(),
            ...steps.slice(j + 1)
          ];
          const value = cost(candidate);
          if (value + 0.01 < best) {
            steps = candidate;
            best = value;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
    return [start, ...steps, end];
  };

  const candidates = [route, improve(middle), improve(nearest)];
  let winner = route;
  let winnerDistance = routeFeet(mapId, route);
  candidates.slice(1).forEach((candidate) => {
    const value = routeFeet(mapId, candidate);
    if (value + 0.01 < winnerDistance) {
      winner = candidate;
      winnerDistance = value;
    }
  });
  return renumber(winner);
}

function corridorName(mapId, a, b) {
  const plan = floorPlans[mapId];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const store = storesData.stores.find((entry) => entry.id === baseId(mapId));
  const entries = Object.entries(plan.sections);
  const inside = entries.find(([, section]) => {
    const [x, y, w, h] = section.rect;
    return (section.kind === 'vertical' || section.kind === 'horizontal') &&
      mid[0] >= x && mid[0] <= x + w && mid[1] >= y && mid[1] <= y + h;
  });
  if (inside) {
    const id = inside[0];
    return store?.layout[id]?.name || id;
  }

  const horizontal = a[1] === b[1];
  if (horizontal) {
    const ys = plan.hy;
    if (a[1] === ys[0]) return 'the back walkway';
    if (a[1] === ys[ys.length - 1]) return 'the front walkway';
    return 'the cross walkway';
  }
  const xs = plan.vx;
  if (a[0] === xs[0]) return 'the left walkway';
  if (a[0] === xs[xs.length - 1]) return 'the right walkway';
  return 'the center walkway';
}

function directionOf(a, b) {
  if (b[0] > a[0]) return 'east';
  if (b[0] < a[0]) return 'west';
  if (b[1] > a[1]) return 'south';
  return 'north';
}

function relativeTurn(from, to) {
  if (!from || from === to) return 'straight';
  const order = ['north', 'east', 'south', 'west'];
  const diff = (order.indexOf(to) - order.indexOf(from) + 4) % 4;
  if (diff === 1) return 'right';
  if (diff === 3) return 'left';
  return 'around';
}

function detailedSegments(mapId, legs, index) {
  if (!floorPlans[mapId]) return [];
  const leg = legs[index] || [];
  let previous = null;
  for (let i = index - 1; i >= 0 && !previous; i -= 1) {
    const prev = legs[i] || [];
    if (prev.length >= 2) previous = directionOf(prev[prev.length - 2], prev[prev.length - 1]);
  }

  const segments = [];
  for (let i = 1; i < leg.length; i += 1) {
    const a = leg[i - 1];
    const b = leg[i];
    const heading = directionOf(a, b);
    const turn = relativeTurn(previous, heading);
    const feet = segmentFeet(mapId, a, b);
    const place = corridorName(mapId, a, b);
    const verb = {
      straight: 'Continue',
      left: 'Turn left and walk',
      right: 'Turn right and walk',
      around: 'Turn around and walk'
    }[turn];
    segments.push({
      heading,
      turn,
      feet,
      place,
      text: `${verb} ${formatDistance(feet)} along ${place}`
    });
    previous = heading;
  }
  return segments;
}

module.exports = {
  DIMENSIONS,
  baseId,
  getFacilities,
  registerLocation,
  swapSections,
  getShelves,
  locateItem,
  shelfLabel,
  searchProducts,
  pathFeet,
  routeFeet,
  formatDistance,
  optimizeRoute,
  detailedSegments,
  renumber
};
