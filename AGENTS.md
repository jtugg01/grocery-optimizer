# Grocery Route Optimizer

React Native / Expo app for store-specific grocery lists and walking routes.

## Commands

- Install: `npm install`
- Test: `npm test`
- Web: `npm run web`
- Expo: `npm start`

## Layout

- `App.js` — navigation
- `src/data/stores.json` — store layouts; category keys must match layout keys
- `src/data/floorPlans.js` — overhead floor plan for each store; add a plan here when adding a store
- `src/engines/` — categorization and routing
- `src/screens/` — UI
- `src/store.js` — persisted list state
- `tests/` — engine tests with Node’s built-in test runner

## Rules

- Categorize against the selected store only. Do not share one global item map across chains.
- Keep `stores.json` category keys aligned with that store’s `layout` keys.
- Prefer `npm test` after engine or store-data changes.
