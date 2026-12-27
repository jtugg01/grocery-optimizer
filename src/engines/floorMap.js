const floorPlans = require('../data/floorPlans');

const graphs = {};

function key(x, y) {
  return `${Number(x.toFixed(3))},${Number(y.toFixed(3))}`;
}

// True when an orthogonal segment passes through the interior of a department.
function crossesDepartment(plan, a, b) {
  return Object.values(plan.sections).some(({ rect, kind }) => {
    if (kind === 'vertical' || kind === 'horizontal') return false;
    const [x, y, w, h] = rect;
    if (a[0] === b[0]) {
      const lo = Math.min(a[1], b[1]);
      const hi = Math.max(a[1], b[1]);
      return a[0] > x && a[0] < x + w && hi > y && lo < y + h;
    }
    const lo = Math.min(a[0], b[0]);
    const hi = Math.max(a[0], b[0]);
    return a[1] > y && a[1] < y + h && hi > x && lo < x + w;
  });
}

function buildGraph(storeId) {
  if (graphs[storeId]) return graphs[storeId];
  const plan = floorPlans[storeId];
  if (!plan) return null;

  const nodes = new Map();
  const add = (x, y) => {
    const k = key(x, y);
    if (!nodes.has(k)) nodes.set(k, { point: [x, y], edges: [] });
    return nodes.get(k);
  };

  plan.vx.forEach((x) => plan.hy.forEach((y) => add(x, y)));
  Object.values(plan.sections).forEach((section) => {
    (section.accesses || [section.access]).forEach((point) => add(point[0], point[1]));
  });

  const connect = (list, axis) => {
    list.sort((a, b) => a.point[axis] - b.point[axis]);
    for (let i = 1; i < list.length; i += 1) {
      const a = list[i - 1];
      const b = list[i];
      if (crossesDepartment(plan, a.point, b.point)) continue;
      const mid = [(a.point[0] + b.point[0]) / 2, (a.point[1] + b.point[1]) / 2];
      const insideAisle = Object.values(plan.sections).some(({ rect, kind }) => {
        if (kind !== 'vertical' && kind !== 'horizontal') return false;
        const [x, y, w, h] = rect;
        return mid[0] > x && mid[0] < x + w && mid[1] > y && mid[1] < y + h;
      });
      // Main corridors are preferred over cutting through unrelated aisles.
      const distance = Math.abs(a.point[axis] - b.point[axis]) * (insideAisle ? 2.5 : 1);
      const direction = axis === 0 ? 'h' : 'v';
      a.edges.push({ to: key(...b.point), distance, direction });
      b.edges.push({ to: key(...a.point), distance, direction });
    }
  };

  const all = [...nodes.values()];
  plan.vx.forEach((x) => connect(all.filter((n) => n.point[0] === x), 1));
  plan.hy.forEach((y) => connect(all.filter((n) => n.point[1] === y), 0));

  graphs[storeId] = nodes;
  return nodes;
}

function simplify(points) {
  const result = [];
  points.forEach((point) => {
    const last = result[result.length - 1];
    if (last && last[0] === point[0] && last[1] === point[1]) return;
    result.push(point);
    while (result.length >= 3) {
      const a = result[result.length - 3];
      const b = result[result.length - 2];
      const c = result[result.length - 1];
      if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) {
        result.splice(result.length - 2, 1);
      } else {
        break;
      }
    }
  });
  return result;
}

function findPath(storeId, fromSection, toSection, fromPoint = null) {
  const plan = floorPlans[storeId];
  const graph = buildGraph(storeId);
  if (!plan || !graph) return [];
  const from = plan.sections[fromSection];
  const to = plan.sections[toSection];
  if (!from || !to) return [];

  const origin = fromPoint || from.access;
  const start = key(...origin);
  const ends = new Set((to.accesses || [to.access]).map((point) => key(...point)));
  if (ends.has(start)) return [origin];

  // Prefer shorter walks with fewer turns.
  const startState = `${start}|`;
  const best = new Map([[startState, 0]]);
  const previous = new Map();
  const queue = [{ state: startState, node: start, direction: '', cost: 0 }];
  const done = new Set();

  while (queue.length) {
    let minIndex = 0;
    for (let i = 1; i < queue.length; i += 1) {
      if (queue[i].cost < queue[minIndex].cost) minIndex = i;
    }
    const current = queue.splice(minIndex, 1)[0];
    if (done.has(current.state)) continue;
    done.add(current.state);

    if (ends.has(current.node)) {
      const points = [];
      let state = current.state;
      while (state) {
        const node = state.split('|')[0];
        points.push(graph.get(node).point);
        state = previous.get(state);
      }
      return simplify(points.reverse());
    }

    graph.get(current.node).edges.forEach((edge) => {
      const turn = current.direction && current.direction !== edge.direction ? 8 : 0;
      const cost = current.cost + edge.distance + turn;
      const state = `${edge.to}|${edge.direction}`;
      if (cost < (best.has(state) ? best.get(state) : Infinity)) {
        best.set(state, cost);
        previous.set(state, current.state);
        queue.push({ state, node: edge.to, direction: edge.direction, cost });
      }
    });
  }
  return [];
}

const pathCache = new Map();

function cachedPath(storeId, from, to) {
  const cacheKey = `${storeId}:${from}:${to}`;
  if (!pathCache.has(cacheKey)) {
    pathCache.set(cacheKey, findPath(storeId, from, to));
  }
  return pathCache.get(cacheKey);
}

function buildMapLegs(storeId, route = []) {
  const legs = [];
  route.forEach((step, index) => {
    if (index === 0) {
      const section = floorPlans[storeId]?.sections[step.section];
      legs.push(section ? [section.access] : []);
      return;
    }
    const previous = legs[index - 1];
    const origin = previous && previous[previous.length - 1];
    if (!origin) {
      legs.push([]);
      return;
    }
    const from = route[index - 1].section;
    const cacheKey = `${storeId}:${key(...origin)}>${step.section}`;
    if (!pathCache.has(cacheKey)) {
      pathCache.set(cacheKey, findPath(storeId, from, step.section, origin));
    }
    legs.push(pathCache.get(cacheKey));
  });
  return legs;
}

function heading(a, b) {
  if (b[0] > a[0]) return 'east';
  if (b[0] < a[0]) return 'west';
  if (b[1] > a[1]) return 'south';
  return 'north';
}

function turnBetween(first, second) {
  if (!first || !second || first === second) return 'straight';
  const order = ['north', 'east', 'south', 'west'];
  const diff = (order.indexOf(second) - order.indexOf(first) + 4) % 4;
  if (diff === 1) return 'right';
  if (diff === 3) return 'left';
  return 'around';
}

// Describe the first maneuver of a leg relative to the direction of the previous leg.
function legManeuver(legs, index) {
  const leg = legs[index] || [];
  if (leg.length < 2) return { maneuver: 'straight', turns: [] };

  let previousHeading = null;
  for (let i = index - 1; i >= 0; i -= 1) {
    const prev = legs[i] || [];
    if (prev.length >= 2) {
      previousHeading = heading(prev[prev.length - 2], prev[prev.length - 1]);
      break;
    }
  }

  const turns = [];
  let current = previousHeading;
  for (let i = 1; i < leg.length; i += 1) {
    const next = heading(leg[i - 1], leg[i]);
    const turn = current ? turnBetween(current, next) : 'straight';
    if (turn !== 'straight') turns.push(turn);
    current = next;
  }

  const first = heading(leg[0], leg[1]);
  return {
    maneuver: previousHeading ? turnBetween(previousHeading, first) : 'straight',
    heading: first,
    turns
  };
}

module.exports = {
  floorPlans,
  findPath: cachedPath,
  buildMapLegs,
  crossesDepartment,
  legManeuver
};
