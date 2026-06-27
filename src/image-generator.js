(() => {
  function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function getSpriteSymbol(sprite) {
    return sprite.name
      .split(' ')
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function loadSpriteImage(sprite) {
    if (!sprite.image) return Promise.resolve(null);

    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = sprite.image;
    });
  }

  function drawSpriteFallback(ctx, sprite, x, y, size) {
    const center = x + size / 2;
    const gradient = ctx.createRadialGradient(center, y + size * 0.32, size * 0.08, center, center, size * 0.62);
    gradient.addColorStop(0, '#2ec4b6');
    gradient.addColorStop(1, '#23334a');

    ctx.save();
    ctx.fillStyle = gradient;
    roundedRect(ctx, x, y, size, size, 18);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = 'rgba(9, 14, 24, 0.78)';
    ctx.beginPath();
    ctx.arc(center, center, size * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(size * 0.24)}px Segoe UI, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getSpriteSymbol(sprite), center, center + 1);
    ctx.restore();
  }

  function drawSpriteArt(ctx, sprite, image, x, y, size) {
    if (!image) {
      drawSpriteFallback(ctx, sprite, x, y, size);
      return;
    }

    const ratio = Math.min(size / image.naturalWidth, size / image.naturalHeight);
    const width = image.naturalWidth * ratio;
    const height = image.naturalHeight * ratio;

    ctx.drawImage(image, x + (size - width) / 2, y + (size - height) / 2, width, height);
  }

  function drawEmptyState(ctx, width, height) {
    ctx.fillStyle = '#f7fbff';
    ctx.font = '800 34px Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('All sprites collected', width / 2, height / 2 - 8);

    ctx.fillStyle = '#9ca8ba';
    ctx.font = '500 18px Segoe UI, Arial, sans-serif';
    ctx.fillText('Nothing needed right now.', width / 2, height / 2 + 28);
  }

  async function createNeededImage({ sprites, collection }) {
    const neededSprites = sprites.filter(sprite => !collection.collected[sprite.id]);
    const imageEntries = await Promise.all(
      neededSprites.map(async sprite => [sprite.id, await loadSpriteImage(sprite)])
    );
    const loadedImages = new Map(imageEntries);
    const tileWidth = 170;
    const tileHeight = 214;
    const gap = 18;
    const padding = 36;
    const headerHeight = 92;
    const columns = Math.max(1, Math.min(5, neededSprites.length || 1));
    const rows = Math.max(1, Math.ceil(neededSprites.length / columns));
    const width = padding * 2 + columns * tileWidth + (columns - 1) * gap;
    const height = padding * 2 + headerHeight + rows * tileHeight + (rows - 1) * gap;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#101722';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#f7fbff';
    ctx.font = '900 34px Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Needed Sprites', padding, padding + 34);

    ctx.fillStyle = '#9ca8ba';
    ctx.font = '500 16px Segoe UI, Arial, sans-serif';
    ctx.fillText(`${neededSprites.length} remaining / ${sprites.length} total`, padding, padding + 64);

    if (neededSprites.length === 0) {
      drawEmptyState(ctx, width, height);
    }

    neededSprites.forEach((sprite, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = padding + column * (tileWidth + gap);
      const y = padding + headerHeight + row * (tileHeight + gap);

      ctx.fillStyle = '#182131';
      roundedRect(ctx, x, y, tileWidth, tileHeight, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawSpriteArt(ctx, sprite, loadedImages.get(sprite.id), x + 30, y + 18, 110);

      ctx.fillStyle = '#f7fbff';
      ctx.font = '800 18px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(sprite.name, x + tileWidth / 2, y + 126, tileWidth - 24);

      ctx.fillStyle = '#9ca8ba';
      ctx.font = '500 14px Segoe UI, Arial, sans-serif';
      ctx.fillText(sprite.theme, x + tileWidth / 2, y + 158, tileWidth - 24);

      ctx.fillStyle = sprite.accent;
      ctx.font = '800 12px Segoe UI, Arial, sans-serif';
      ctx.fillText(sprite.rarity.toUpperCase(), x + tileWidth / 2, y + 182, tileWidth - 24);
    });

    return {
      dataUrl: canvas.toDataURL('image/png'),
      neededCount: neededSprites.length,
      width,
      height
    };
  }

  window.SpriteImageGenerator = { createNeededImage };
})();
