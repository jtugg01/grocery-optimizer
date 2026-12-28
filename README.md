# Grocery Route Optimizer

A grocery list app that sorts items by a store’s layout and builds a walking route through that store.

## What it does

- Keep a shopping list, check items off, and start a new list
- Choose H-E-B, Kroger, Walmart, Aldi, or Costco
- Categorize items against that store’s own sections
- Generate a route from entrance to checkout, skipping empty sections
- Follow a Maps-style directions view with an overhead aisle map for each supported store and walking steps
- Use a light market-style layout with motion on lists, stores, and route changes
- Reopen or delete past lists from History
- Save everything locally on the device

## Run it

```bash
npm install
npm test
npm run web
```

`npm start` opens Expo for iOS, Android, or web.

## Project layout

```
grocery-optimizer/
├── App.js                      # Navigation and app shell
├── app.json                    # Expo config
├── assets/                     # App icons and splash
├── src/
│   ├── data/stores.json        # Store layouts and item maps
│   ├── data/floorPlans.js      # Overhead floor plans for each store
│   ├── engines/
│   │   ├── categoryEngine.js   # Store-specific item matching
│   │   └── routeOptimizer.js   # Layout-order route builder
│   ├── screens/                # List, store picker, route, history
│   ├── store.js                # Zustand state + AsyncStorage
│   └── theme.js
└── tests/                      # Engine tests
```

## How routing works

1. Each item is matched only against the selected store’s catalog.
2. Matched items are grouped into that store’s layout sections.
3. Sections are ordered by the store’s walking path.
4. Unknown items go to Other, then the route ends at checkout.
5. The overhead map draws the route along that store’s walkways. These floor plans are illustrative layouts for each chain and may differ from a specific location.
6. Choose the shortest route or the standard store order in **Plan route**. Search for products and view shelf bays in **Details**.
7. Save a specific store location in **Location**, then swap sections or mirror the floor plan. Saved locations stay on the device.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies |
| `npm test` | Run categorization and routing tests |
| `npm run web` | Start the web app |
| `npm start` | Start Expo |

## License

MIT
