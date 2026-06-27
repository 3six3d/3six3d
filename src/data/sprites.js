(() => {
  // The tracker uses local image files so personal progress, generated exports,
  // and the overlay keep working without live network access. These records map
  // the currently tracked released sprites to their local PNG assets.
  const releasedSprites = [
    { id: 'water_basic', name: 'Water', theme: 'Basic', rarity: 'Rare' },
    { id: 'water_gold', name: 'Gold Water', theme: 'Gold', rarity: 'Special' },
    { id: 'water_candy', name: 'Gummy Water', theme: 'Gummy', rarity: 'Special' },
    { id: 'water_galaxy', name: 'Galaxy Water', theme: 'Galaxy', rarity: 'Special' },
    { id: 'water_gem', name: 'Gem Water', theme: 'Gem', rarity: 'Special' },
    { id: 'water_holofoil', name: 'Holofoil Water', theme: 'Holofoil', rarity: 'Special' },

    { id: 'earth_basic', name: 'Earth', theme: 'Basic', rarity: 'Rare' },
    { id: 'earth_gold', name: 'Gold Earth', theme: 'Gold', rarity: 'Special' },
    { id: 'earth_candy', name: 'Gummy Earth', theme: 'Gummy', rarity: 'Special' },
    { id: 'earth_galaxy', name: 'Galaxy Earth', theme: 'Galaxy', rarity: 'Special' },
    { id: 'earth_gem', name: 'Gem Earth', theme: 'Gem', rarity: 'Special' },

    { id: 'fire_basic', name: 'Fire', theme: 'Basic', rarity: 'Rare' },
    { id: 'fire_gold', name: 'Gold Fire', theme: 'Gold', rarity: 'Special' },
    { id: 'fire_candy', name: 'Gummy Fire', theme: 'Gummy', rarity: 'Special' },
    { id: 'fire_galaxy', name: 'Galaxy Fire', theme: 'Galaxy', rarity: 'Special' },
    { id: 'fire_holofoil', name: 'Holofoil Fire', theme: 'Holofoil', rarity: 'Special' },

    { id: 'duck_basic', name: 'Duck', theme: 'Basic', rarity: 'Epic' },
    { id: 'duck_gold', name: 'Gold Duck', theme: 'Gold', rarity: 'Special' },
    { id: 'duck_candy', name: 'Gummy Duck', theme: 'Gummy', rarity: 'Special' },
    { id: 'duck_galaxy', name: 'Galaxy Duck', theme: 'Galaxy', rarity: 'Special' },
    { id: 'duck_gem', name: 'Gem Duck', theme: 'Gem', rarity: 'Special' },

    { id: 'ghost_basic', name: 'Ghost', theme: 'Basic', rarity: 'Epic' },
    { id: 'ghost_gold', name: 'Gold Ghost', theme: 'Gold', rarity: 'Special' },
    { id: 'ghost_candy', name: 'Gummy Ghost', theme: 'Gummy', rarity: 'Special' },
    { id: 'ghost_galaxy', name: 'Galaxy Ghost', theme: 'Galaxy', rarity: 'Special' },
    { id: 'ghost_holofoil', name: 'Holofoil Ghost', theme: 'Holofoil', rarity: 'Special' },

    { id: 'dream_basic', name: 'Dream', theme: 'Basic', rarity: 'Legendary' },
    { id: 'dream_gold', name: 'Gold Dream', theme: 'Gold', rarity: 'Special' },
    { id: 'dream_candy', name: 'Gummy Dream', theme: 'Gummy', rarity: 'Special' },
    { id: 'dream_galaxy', name: 'Galaxy Dream', theme: 'Galaxy', rarity: 'Special' },
    { id: 'dream_rift', name: 'Rift Dream', theme: 'Rift', rarity: 'Special' },

    { id: 'demon_basic', name: 'Demon', theme: 'Basic', rarity: 'Epic' },
    { id: 'demon_gold', name: 'Gold Demon', theme: 'Gold', rarity: 'Special' },
    { id: 'demon_candy', name: 'Gummy Demon', theme: 'Gummy', rarity: 'Special' },
    { id: 'demon_galaxy', name: 'Galaxy Demon', theme: 'Galaxy', rarity: 'Special' },
    { id: 'demon_gem', name: 'Gem Demon', theme: 'Gem', rarity: 'Special' },

    { id: 'punk_basic', name: 'Punk', theme: 'Basic', rarity: 'Legendary' },
    { id: 'punk_gold', name: 'Gold Punk', theme: 'Gold', rarity: 'Special' },
    { id: 'punk_candy', name: 'Gummy Punk', theme: 'Gummy', rarity: 'Special' },
    { id: 'punk_galaxy', name: 'Galaxy Punk', theme: 'Galaxy', rarity: 'Special' },
    { id: 'punk_gem', name: 'Gem Punk', theme: 'Gem', rarity: 'Special' },
    { id: 'punk_rift', name: 'Rift Punk', theme: 'Rift', rarity: 'Special' },

    { id: 'king_basic', name: 'King', theme: 'Basic', rarity: 'Epic' },
    { id: 'king_gold', name: 'Gold King', theme: 'Gold', rarity: 'Special' },
    { id: 'king_candy', name: 'Gummy King', theme: 'Gummy', rarity: 'Special' },
    { id: 'king_galaxy', name: 'Galaxy King', theme: 'Galaxy', rarity: 'Special' },
    { id: 'king_holofoil', name: 'Holofoil King', theme: 'Holofoil', rarity: 'Special' },

    { id: 'zeropoint_basic', name: 'Zero Point', theme: 'Basic', rarity: 'Mythic' },
    { id: 'zeropoint_gold', name: 'Gold Zero Point', theme: 'Gold', rarity: 'Special' },
    { id: 'zeropoint_candy', name: 'Gummy Zero Point', theme: 'Gummy', rarity: 'Special' },
    { id: 'zeropoint_galaxy', name: 'Galaxy Zero Point', theme: 'Galaxy', rarity: 'Special' },
    { id: 'zeropoint_gem', name: 'Gem Zero Point', theme: 'Gem', rarity: 'Special' },
    { id: 'zeropoint_holofoil', name: 'Quack Zero Point', theme: 'Holofoil', rarity: 'Special' },

    { id: 'theburntpeanut_basic', name: 'Burnt Peanut', theme: 'Basic', rarity: 'Mythic' },

    { id: 'fishy_basic', name: 'Fishy', theme: 'Basic', rarity: 'Rare' },
    { id: 'fishy_gold', name: 'Gold Fishy', theme: 'Gold', rarity: 'Special' },
    { id: 'fishy_candy', name: 'Gummy Fishy', theme: 'Gummy', rarity: 'Special' },
    { id: 'fishy_galaxy', name: 'Galaxy Fishy', theme: 'Galaxy', rarity: 'Special' },

    { id: 'striker_basic', name: 'Striker', theme: 'Basic', rarity: 'Epic' },
    { id: 'striker_gold', name: 'Gold Striker', theme: 'Gold', rarity: 'Special' },
    { id: 'striker_candy', name: 'Gummy Striker', theme: 'Gummy', rarity: 'Special' },
    { id: 'striker_galaxy', name: 'Galaxy Striker', theme: 'Galaxy', rarity: 'Special' },
    { id: 'striker_holofoil', name: 'Holofoil Striker', theme: 'Holofoil', rarity: 'Special' },

    { id: 'aura_basic', name: 'Aura', theme: 'Basic', rarity: 'Epic' },
    { id: 'aura_gold', name: 'Gold Aura', theme: 'Gold', rarity: 'Special' },
    { id: 'aura_candy', name: 'Gummy Aura', theme: 'Gummy', rarity: 'Special' },
    { id: 'aura_galaxy', name: 'Galaxy Aura', theme: 'Galaxy', rarity: 'Special' },
    { id: 'aura_gem', name: 'Gem Aura', theme: 'Gem', rarity: 'Special' },

    { id: 'boss_basic', name: 'Boss', theme: 'Basic', rarity: 'Legendary' },
    { id: 'boss_gold', name: 'Gold Boss', theme: 'Gold', rarity: 'Special' },
    { id: 'boss_candy', name: 'Gummy Boss', theme: 'Gummy', rarity: 'Special' },
    { id: 'boss_galaxy', name: 'Galaxy Boss', theme: 'Galaxy', rarity: 'Special' },

    { id: 'grim_basic', name: 'Grim', theme: 'Basic', rarity: 'Mythic' },
    { id: 'grim_gold', name: 'Gold Grim', theme: 'Gold', rarity: 'Special' },
    { id: 'grim_candy', name: 'Gummy Grim', theme: 'Gummy', rarity: 'Special' },
    { id: 'grim_galaxy', name: 'Galaxy Grim', theme: 'Galaxy', rarity: 'Special' },

    { id: 'air_basic', name: 'Air', theme: 'Basic', rarity: 'Rare' },
    { id: 'air_gold', name: 'Gold Air', theme: 'Gold', rarity: 'Special' },
    { id: 'air_candy', name: 'Gummy Air', theme: 'Gummy', rarity: 'Special' },
    { id: 'air_galaxy', name: 'Galaxy Air', theme: 'Galaxy', rarity: 'Special' },
    { id: 'air_holofoil', name: 'Holofoil Air', theme: 'Holofoil', rarity: 'Special' },

    { id: 'seven_basic', name: 'Seven', theme: 'Basic', rarity: 'Legendary' },
    { id: 'seven_gold', name: 'Gold Seven', theme: 'Gold', rarity: 'Special' },
    { id: 'seven_candy', name: 'Gummy Seven', theme: 'Gummy', rarity: 'Special' },
    { id: 'seven_galaxy', name: 'Galaxy Seven', theme: 'Galaxy', rarity: 'Special' },
    { id: 'seven_holofoil', name: 'Holofoil Seven', theme: 'Holofoil', rarity: 'Special' },

    { id: 'wick_basic', name: 'John Wick', theme: 'Basic', rarity: 'Mythic' }
  ];

  const sprites = releasedSprites.map(sprite => ({
    ...sprite,
    image: `./assets/sprites/${sprite.id}.png`
  }));

  window.SpriteData = { sprites };
})();
