const { buildMapLegs, legManeuver, floorPlans } = require('../engines/floorMap');
const { detailedSegments, pathFeet, formatDistance } = require('../engines/mapDetails');

function buildDirections(route = [], storeId = null) {
  const legs = storeId && floorPlans[storeId] ? buildMapLegs(storeId, route) : null;
  return route.map((step, index) => {
    const previous = route[index - 1];
    const isStart = step.section === 'entrance' || index === 0;
    const isEnd = step.section === 'checkout' || index === route.length - 1;
    const items = step.items || [];
    const itemNames = items.map((item) => item.name);

    let instruction = `Walk to ${step.sectionName}`;
    let detail = itemNames.length
      ? `Pick up ${itemNames.join(', ')}`
      : 'Continue along the store path';
    let maneuver = 'walk';

    if (isStart) {
      instruction = `Start at ${step.sectionName}`;
      detail = 'Begin the in-store route';
      maneuver = 'start';
    } else if (isEnd) {
      instruction = `Arrive at ${step.sectionName}`;
      detail = 'You have collected the listed items';
      maneuver = 'arrive';
    } else if (previous) {
      instruction = `Continue to ${step.sectionName}`;
    }

    if (legs && !isStart) {
      const movement = legManeuver(legs, index);
      maneuver = movement.maneuver;
      if (!isEnd) {
        if (movement.maneuver === 'left') {
          instruction = `Turn left toward ${step.sectionName}`;
        } else if (movement.maneuver === 'right') {
          instruction = `Turn right toward ${step.sectionName}`;
        } else if (movement.maneuver === 'around') {
          instruction = `Turn around toward ${step.sectionName}`;
        }
      }
    }

    const feet = legs ? pathFeet(storeId, legs[index] || []) : 0;
    return {
      ...step,
      instruction,
      detail,
      maneuver,
      legMinutes: isStart ? 0 : 1,
      feet,
      distance: legs && !isStart ? formatDistance(feet) : '',
      segments: legs ? detailedSegments(storeId, legs, index) : [],
      isStart,
      isEnd
    };
  });
}

function summarizeDirections(directions = []) {
  const stops = directions.filter((step) => !step.isStart && !step.isEnd);
  const minutes = Math.max(
    1,
    directions.reduce((sum, step) => sum + (step.legMinutes || 0), 0) + stops.length
  );
  const feet = directions.reduce((sum, step) => sum + (step.feet || 0), 0);
  return {
    minutes,
    feet,
    distance: formatDistance(feet),
    stopCount: stops.length,
    label: `${minutes} min · ${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}`
  };
}

module.exports = {
  buildDirections,
  summarizeDirections
};
