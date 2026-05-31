/**
 * Route Optimization Engine
 * Generates optimal walking path through store
 */

class RouteOptimizer {
  constructor(store, categorizedItems) {
    this.store = store;
    this.items = categorizedItems;
  }

  /**
   * Generate optimized route
   * Returns ordered array of sections to visit with items
   */
  optimizeRoute() {
    // Get unique sections from items (excluding uncategorized)
    const sections = new Set();
    const itemsBySection = {};

    this.items.forEach(item => {
      const section = item.categorized.section;
      if (section !== 'uncategorized') {
        sections.add(section);
        if (!itemsBySection[section]) {
          itemsBySection[section] = [];
        }
        itemsBySection[section].push(item);
      }
    });

    // Get uncategorized items
    const uncategorized = this.items.filter(
      i => i.categorized.section === 'uncategorized'
    );

    // Sort sections by layout order
    const sortedSections = Array.from(sections).sort((a, b) => {
      const orderA = this.store.layout[a]?.order || 999;
      const orderB = this.store.layout[b]?.order || 999;
      return orderA - orderB;
    });

    // Build route
    const route = [];

    // Add entrance
    route.push({
      order: 0,
      section: 'entrance',
      sectionName: 'Entrance',
      items: [],
      itemCount: 0
    });

    // Add sections in order
    sortedSections.forEach((section, index) => {
      const sectionLayout = this.store.layout[section];
      route.push({
        order: index + 1,
        section: section,
        sectionName: sectionLayout?.name || section,
        items: itemsBySection[section],
        itemCount: itemsBySection[section].length
      });
    });

    // Add uncategorized if any
    if (uncategorized.length > 0) {
      route.push({
        order: route.length,
        section: 'uncategorized',
        sectionName: 'Other',
        items: uncategorized,
        itemCount: uncategorized.length
      });
    }

    // Add checkout
    route.push({
      order: route.length,
      section: 'checkout',
      sectionName: 'Checkout',
      items: [],
      itemCount: 0
    });

    return route;
  }

  /**
   * Calculate rough distance saved using optimized route
   * vs. random shopping (heuristic)
   */
  estimateTimeSavings() {
    const totalItems = this.items.length;
    const uniqueSections = new Set(
      this.items
        .filter(i => i.categorized.section !== 'uncategorized')
        .map(i => i.categorized.section)
    ).size;

    // Rough estimate: ~2 min per section + 1 min per item lookup
    const optimizedTime = Math.max(5, uniqueSections * 2 + totalItems * 0.5);
    const unoptimizedTime = uniqueSections * 3 + totalItems * 2; // More backtracking

    const savedMinutes = Math.round(unoptimizedTime - optimizedTime);
    const percentSaved = Math.round(
      ((unoptimizedTime - optimizedTime) / unoptimizedTime) * 100
    );

    return {
      estimatedOptimizedTime: `${Math.round(optimizedTime)} min`,
      estimatedUnoptimizedTime: `${Math.round(unoptimizedTime)} min`,
      estimatedTimeSaved: `${savedMinutes} min`,
      percentSaved: `${percentSaved}%`
    };
  }

  /**
   * Reorder items within a section
   */
  reorderItemsInSection(sectionIndex, newOrder) {
    // newOrder is array of item IDs
    // This would be used if user wants to customize order
    return newOrder;
  }

  /**
   * Get summary statistics
   */
  getSummary() {
    const route = this.optimizeRoute();
    const sections = route.filter(r => r.itemCount > 0);

    return {
      storeName: this.store.name,
      totalItems: this.items.length,
      categorizedItems: this.items.filter(
        i => i.categorized.section !== 'uncategorized'
      ).length,
      uncategorizedItems: this.items.filter(
        i => i.categorized.section === 'uncategorized'
      ).length,
      sectionsToVisit: sections.length,
      estimatedTime: this.estimateTimeSavings(),
      route: route
    };
  }
}

module.exports = RouteOptimizer;
