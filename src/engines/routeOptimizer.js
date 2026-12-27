/**
 * Route Optimization Engine
 * Orders needed sections by the selected store's layout.
 */

class RouteOptimizer {
  constructor(store, categorizedItems) {
    this.store = store;
    this.items = categorizedItems || [];
  }

  optimizeRoute() {
    const itemsBySection = {};
    const uncategorized = [];

    this.items.forEach((item) => {
      const section = item.categorized?.section || 'uncategorized';
      if (section === 'uncategorized' || !this.store.layout[section]) {
        uncategorized.push(item);
        return;
      }
      if (!itemsBySection[section]) {
        itemsBySection[section] = [];
      }
      itemsBySection[section].push(item);
    });

    const sortedSections = Object.keys(itemsBySection).sort((a, b) => {
      const orderA = this.store.layout[a]?.order ?? 999;
      const orderB = this.store.layout[b]?.order ?? 999;
      return orderA - orderB;
    });

    const route = [
      {
        order: 0,
        section: 'entrance',
        sectionName: this.store.layout.entrance?.name || 'Entrance',
        items: [],
        itemCount: 0
      }
    ];

    sortedSections.forEach((section) => {
      const sectionLayout = this.store.layout[section];
      route.push({
        order: route.length,
        section,
        sectionName: sectionLayout?.name || section,
        items: itemsBySection[section],
        itemCount: itemsBySection[section].length
      });
    });

    if (uncategorized.length > 0) {
      route.push({
        order: route.length,
        section: 'uncategorized',
        sectionName: 'Other',
        items: uncategorized,
        itemCount: uncategorized.length
      });
    }

    route.push({
      order: route.length,
      section: 'checkout',
      sectionName: this.store.layout.checkout?.name || 'Checkout',
      items: [],
      itemCount: 0
    });

    return route;
  }

  estimateTimeSavings() {
    const totalItems = this.items.length;
    const uniqueSections = new Set(
      this.items
        .filter((item) => item.categorized?.section && item.categorized.section !== 'uncategorized')
        .map((item) => item.categorized.section)
    ).size;

    const optimizedTime = Math.max(5, uniqueSections * 2 + totalItems * 0.5);
    const unoptimizedTime = Math.max(optimizedTime, uniqueSections * 3 + totalItems * 2);
    const savedMinutes = Math.max(0, Math.round(unoptimizedTime - optimizedTime));
    const percentSaved = unoptimizedTime === 0
      ? 0
      : Math.round((savedMinutes / unoptimizedTime) * 100);

    return {
      estimatedOptimizedTime: `${Math.round(optimizedTime)} min`,
      estimatedUnoptimizedTime: `${Math.round(unoptimizedTime)} min`,
      estimatedTimeSaved: `${savedMinutes} min`,
      percentSaved: `${percentSaved}%`
    };
  }

  getSummary() {
    const route = this.optimizeRoute();
    const sections = route.filter((step) => step.itemCount > 0);

    return {
      storeId: this.store.id,
      storeName: this.store.name,
      totalItems: this.items.length,
      categorizedItems: this.items.filter((item) => item.categorized?.section !== 'uncategorized').length,
      uncategorizedItems: this.items.filter((item) => item.categorized?.section === 'uncategorized').length,
      sectionsToVisit: sections.length,
      estimatedTime: this.estimateTimeSavings(),
      route
    };
  }
}

module.exports = RouteOptimizer;
