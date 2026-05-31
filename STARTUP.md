# Grocery Route Optimizer - Startup Guide

## 🚀 Quick Start (5 minutes)

### 1. Install Dependencies
```bash
cd /data/.openclaw/workspace/grocery-optimizer
npm install
```

### 2. Start Expo
```bash
npm start
```

This opens the Expo development server. You'll see a QR code in the terminal.

### 3. Run on Device/Simulator

**iOS (Mac only):**
```bash
npm run ios
```

**Android:**
```bash
npm run android
```

**Web (browser):**
```bash
npm run web
```

## 📦 Project Files

### Core Engines (Backend Logic)
- **`stores.json`** - Store layouts + item categories (5 major chains)
- **`categoryEngine.js`** - Categorizes items to store sections
- **`routeOptimizer.js`** - Generates optimized walking routes

### React Native App
- **`App.js`** - Main app entry point + navigation setup
- **`src/store.js`** - Zustand state management (lists, items, store selection)
- **`src/screens/ListScreen.js`** - Shopping list UI (add/remove items)
- **`src/screens/RouteScreen.js`** - Route display (optimized path)
- **`src/screens/StoreSelectScreen.js`** - Store picker
- **`src/screens/HistoryScreen.js`** - Past shopping lists

### Config
- **`package.json`** - Dependencies + npm scripts
- **`app.json`** - Expo configuration

## 🧪 Testing Manually

### Scenario 1: Simple List
1. **Select Store:** Tap "📍 Select Store" → Choose "H-E-B"
2. **Add Items:**
   - Type "milk" → Add
   - Type "chicken" → Add
   - Type "bread" → Add
   - Type "apples" → Add
3. **Generate Route:** Tap "⚡ Generate Route"
4. **View Route:** Should show:
   - Entrance (0)
   - Produce → apples (1)
   - Bakery → bread (2)
   - Dairy → milk (3)
   - Meat → chicken (4)
   - Checkout (5)

### Scenario 2: Unknown Item
1. Add an item like "xyzzy123" (not in database)
2. Generate route
3. Item should appear under "Other" section
4. (In future, could show AI categorization option)

### Scenario 3: Multi-Store (Future)
- Currently single-store only
- Phase 2 feature

## 🛠️ Architecture

### Data Flow
```
User Input (items)
    ↓
CategoryEngine
  (matches items to store sections)
    ↓
RouteOptimizer
  (creates optimized path)
    ↓
React Native UI
  (displays route to user)
```

### State Management (Zustand)
- `lists` - All shopping lists
- `currentListId` - Active list
- `selectedStoreId` - Chosen store
- `currentRoute` - Generated route

All persisted to AsyncStorage (local device storage).

## 🎨 UI/UX

**Color Scheme:**
- Primary: `#00d4ff` (cyan) - Actions, headers
- Accent: `#00ff88` (green) - Success, stats
- Dark: `#0a0e27` (very dark blue) - Background
- Text: `#e8f4f8` (light cyan) - Main text

**Navigation:**
- Bottom tabs: Shopping | History
- Stack screens: List → Store Select, List → Route

## 📊 Performance Targets

- Add item: <100ms
- Categorize 50 items: <100ms total
- Generate route: <50ms
- Route display: 60 FPS

## 🔧 Customization

### Add a New Store
Edit `stores.json`:
```json
{
  "id": "newstore",
  "name": "New Store Name",
  "chain": "Chain Name",
  "regions": ["Region1", "Region2"],
  "layout": { ... },
  "categories": { ... }
}
```

### Change Colors
Edit CSS variables in screen files (e.g., `ListScreen.js`):
```javascript
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0a0e27'  // ← Change here
  }
});
```

### Improve Categorization
Edit `categoryEngine.js`:
- Current: Rule-based matching
- Future: AI-powered via Claude API

## 🐛 Debugging

### View Logs
```bash
npm start
# Press 'j' to open browser debugger
# Or use React Native Debugger (recommended)
```

### AsyncStorage Issues
Clear device storage:
```bash
# In Expo CLI, press 'c' to clear cache
# Or in simulator: Simulator → Device → Erase All Content and Settings
```

### Testing Edge Cases
- Empty list → should show "No items"
- Unknown item name → goes to "Other"
- Same item twice → currently adds duplicate (could dedupe in Phase 2)
- No store selected → shows error when trying to generate route

## 📱 Build & Deploy

### iOS (TestFlight)
```bash
eas build --platform ios
eas submit --platform ios
```

### Android (Google Play)
```bash
eas build --platform android
eas submit --platform android
```

(Requires Expo account and signing certificates)

## 📈 Next Steps

**Phase 1 (Current):** ✅ Complete
- Basic list management
- 5 store chains
- Route optimization

**Phase 2 (Next):**
- [ ] Voice input
- [ ] Recipe import
- [ ] Multi-store trips
- [ ] Price comparison

**Phase 3 (Future):**
- [ ] GPS/AR navigation
- [ ] Crowdsourced store maps
- [ ] Loyalty integration
- [ ] Cloud sync

## 💡 Tips

1. **Start with H-E-B** - Most complete store data
2. **Test with common items** - milk, bread, chicken, apples
3. **Check AsyncStorage** - Lists persist between app closes
4. **Use browser debugger** - Easier than mobile for debugging
5. **Keep stores.json updated** - Accuracy is key

## ❓ FAQ

**Q: How do I add more stores?**
A: Edit `stores.json` with store layout + category mapping. See example above.

**Q: Can I customize the route?**
A: Not in MVP, but Phase 2 will allow dragging sections to reorder.

**Q: How are items categorized?**
A: Rule-based matching in `categoryEngine.js`. Phase 2 can upgrade to AI.

**Q: What if an item isn't recognized?**
A: Goes to "Other" section. User can then add it to their preferred section (future feature).

**Q: Is there backend/cloud?**
A: No, everything is local on device. Cloud sync optional in Phase 2+.

## 📞 Support

Issues? Check:
1. `npm install` completed successfully
2. Expo CLI is latest version
3. Node version is 16+
4. Simulator/emulator is running
5. Check console logs (`npm start` terminal)

---

**Ready to start?** Run `npm start` and begin shopping! 🛒

Last updated: 2026-05-31
