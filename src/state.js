(() => {
  const VERSION = 1;

  function normalizeCollection(rawState, sprites) {
    const savedCollected = rawState?.collected ?? {};
    const collected = {};

    sprites.forEach(sprite => {
      collected[sprite.id] = Boolean(savedCollected[sprite.id]);
    });

    return {
      version: VERSION,
      collected,
      updatedAt: rawState?.updatedAt ?? new Date().toISOString()
    };
  }

  function setCollected(collection, spriteId, isCollected) {
    return {
      ...collection,
      collected: {
        ...collection.collected,
        [spriteId]: Boolean(isCollected)
      },
      updatedAt: new Date().toISOString()
    };
  }

  function toggleCollected(collection, spriteId) {
    return setCollected(collection, spriteId, !collection.collected[spriteId]);
  }

  function getStats(sprites, collection) {
    const total = sprites.length;
    const collected = sprites.filter(sprite => collection.collected[sprite.id]).length;
    const needed = total - collected;

    return {
      total,
      collected,
      needed,
      percent: total === 0 ? 0 : Math.round((collected / total) * 100)
    };
  }

  function getThemes(sprites) {
    const preferredOrder = ['Basic', 'Gold', 'Gummy', 'Galaxy', 'Gem', 'Holofoil', 'Rift'];

    return [...new Set(sprites.map(sprite => sprite.theme))].sort((a, b) => {
      const orderA = preferredOrder.indexOf(a);
      const orderB = preferredOrder.indexOf(b);

      if (orderA !== -1 || orderB !== -1) {
        return (orderA === -1 ? Number.MAX_SAFE_INTEGER : orderA) - (orderB === -1 ? Number.MAX_SAFE_INTEGER : orderB);
      }

      return a.localeCompare(b);
    });
  }

  function matchesSearch(sprite, searchTerm) {
    if (!searchTerm) return true;

    const haystack = `${sprite.name} ${sprite.theme} ${sprite.rarity}`.toLowerCase();
    return haystack.includes(searchTerm.toLowerCase());
  }

  function matchesStatus(sprite, collection, statusFilter) {
    if (statusFilter === 'collected') return collection.collected[sprite.id];
    if (statusFilter === 'needed') return !collection.collected[sprite.id];
    return true;
  }

  function filterSprites(sprites, collection, filters) {
    return sprites.filter(sprite => {
      const themeMatches = filters.theme === 'all' || sprite.theme === filters.theme;

      return (
        themeMatches &&
        matchesStatus(sprite, collection, filters.status) &&
        matchesSearch(sprite, filters.search)
      );
    });
  }

  window.SpriteState = {
    VERSION,
    normalizeCollection,
    setCollected,
    toggleCollected,
    getStats,
    getThemes,
    filterSprites
  };
})();
