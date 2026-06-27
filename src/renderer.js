const sprites = window.SpriteData.sprites;
const api = window.spriteApi ?? createBrowserFallbackApi();

const elements = {
  saveStatus: document.querySelector('#save-status'),
  collectedCount: document.querySelector('#collected-count'),
  neededCount: document.querySelector('#needed-count'),
  totalCount: document.querySelector('#total-count'),
  progressFill: document.querySelector('#progress-fill'),
  progressLabel: document.querySelector('#progress-label'),
  searchInput: document.querySelector('#search-input'),
  themeFilter: document.querySelector('#theme-filter'),
  statusTabs: [...document.querySelectorAll('[data-status]')],
  spriteGrid: document.querySelector('#sprite-grid'),
  emptyState: document.querySelector('#empty-state'),
  generateImageButton: document.querySelector('#generate-image-button'),
  showOverlayButton: document.querySelector('#show-overlay-button'),
  openFolderButton: document.querySelector('#open-folder-button'),
  shortcutInput: document.querySelector('#overlay-shortcut-input')
};

let collection = window.SpriteState.normalizeCollection(null, sprites);
let currentOverlayHotkey = 'CommandOrControl+Shift+A';
let isOverlayHotkeyRegistered = true;
let filters = {
  search: '',
  theme: 'all',
  status: 'all'
};

const modifierKeys = new Set(['Alt', 'AltGraph', 'Control', 'Meta', 'Shift']);

function getSpriteSymbol(sprite) {
  return sprite.name
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function createBrowserFallbackApi() {
  const fallbackKey = 'sprite-tracker-fallback-state';

  // This fallback is only for opening the HTML directly during learning. In the
  // packaged Electron app, the preload API above stores state in app data and
  // saves generated images through the operating system.
  return {
    async loadCollection() {
      return JSON.parse(localStorage.getItem(fallbackKey));
    },
    async saveCollection(state) {
      localStorage.setItem(fallbackKey, JSON.stringify(state));
      return state;
    },
    async saveNeededImage(dataUrl) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'needed-sprites.png';
      link.click();
      return { filePath: 'Browser download', fileUrl: dataUrl };
    },
    async openLastImageFolder() {
      return false;
    },
    async getOverlayImage() {
      return null;
    },
    async toggleOverlay() {
      return false;
    },
    async getSettings() {
      return { overlayHotkey: currentOverlayHotkey, isOverlayHotkeyRegistered: false };
    },
    async setOverlayShortcut(accelerator) {
      currentOverlayHotkey = accelerator;
      return {
        ok: true,
        settings: { overlayHotkey: currentOverlayHotkey, isOverlayHotkeyRegistered: false }
      };
    },
    async setShortcutCaptureActive() {
      return false;
    },
    onSettingsChanged() {
      return () => {};
    }
  };
}

function setSaveStatus(message) {
  elements.saveStatus.textContent = message;
}

function formatShortcut(accelerator) {
  const isMac = navigator.platform.toLowerCase().includes('mac');
  const labels = {
    CommandOrControl: isMac ? 'Cmd' : 'Ctrl',
    Command: 'Cmd',
    Control: 'Ctrl',
    Super: isMac ? 'Cmd' : 'Win',
    Alt: isMac ? 'Option' : 'Alt',
    Shift: 'Shift',
    Esc: 'Esc',
    Up: 'Up',
    Down: 'Down',
    Left: 'Left',
    Right: 'Right',
    Space: 'Space'
  };

  return String(accelerator ?? '')
    .split('+')
    .filter(Boolean)
    .map(part => labels[part] ?? part)
    .join(' + ');
}

function getAcceleratorKey(event) {
  if (modifierKeys.has(event.key)) return null;

  const specialKeys = {
    ' ': 'Space',
    Escape: 'Esc',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    PageUp: 'PageUp',
    PageDown: 'PageDown',
    Delete: 'Delete',
    Insert: 'Insert',
    Home: 'Home',
    End: 'End',
    Backspace: 'Backspace',
    Enter: 'Enter'
  };

  if (specialKeys[event.key]) return specialKeys[event.key];
  if (/^F([1-9]|1\d|2[0-4])$/.test(event.key)) return event.key;
  if (/^[a-z]$/i.test(event.key)) return event.key.toUpperCase();
  if (/^\d$/.test(event.key)) return event.key;

  return null;
}

function buildAcceleratorFromEvent(event) {
  const key = getAcceleratorKey(event);

  if (!key) {
    return { error: 'modifier-only' };
  }

  const parts = [];
  const hasPrimaryModifier = event.ctrlKey || event.metaKey || event.altKey;
  const isFunctionKey = /^F([1-9]|1\d|2[0-4])$/.test(key);

  if (!hasPrimaryModifier && !isFunctionKey) {
    return { error: 'needs-modifier' };
  }

  if (event.ctrlKey || event.metaKey) parts.push('CommandOrControl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  parts.push(key);

  return { accelerator: parts.join('+') };
}

function updateShortcutInput(settings = {}) {
  currentOverlayHotkey = settings.overlayHotkey ?? currentOverlayHotkey;
  isOverlayHotkeyRegistered = typeof settings.isOverlayHotkeyRegistered === 'boolean'
    ? settings.isOverlayHotkeyRegistered
    : isOverlayHotkeyRegistered;
  elements.shortcutInput.value = formatShortcut(currentOverlayHotkey);
  elements.shortcutInput.classList.toggle('is-unregistered', !isOverlayHotkeyRegistered);
  elements.shortcutInput.title = !isOverlayHotkeyRegistered
    ? 'Shortcut could not be registered'
    : `Overlay shortcut: ${formatShortcut(currentOverlayHotkey)}`;
}

async function saveOverlayShortcut(accelerator) {
  const attemptedShortcut = formatShortcut(accelerator);
  elements.shortcutInput.value = attemptedShortcut;
  setSaveStatus(`Saving ${attemptedShortcut}`);

  try {
    const result = await api.setOverlayShortcut(accelerator);
    updateShortcutInput(result.settings);

    if (result.ok) {
      setSaveStatus(`Overlay shortcut set to ${formatShortcut(result.settings.overlayHotkey)}`);
    } else if (result.reason === 'unavailable') {
      setSaveStatus(`${attemptedShortcut} is already in use`);
    } else {
      setSaveStatus('Shortcut could not be saved');
    }
  } catch (error) {
    console.error(error);
    updateShortcutInput({ overlayHotkey: currentOverlayHotkey });
    setSaveStatus('Shortcut could not be saved');
  } finally {
    elements.shortcutInput.blur();
  }
}

function populateThemeFilter() {
  elements.themeFilter.textContent = '';

  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'All themes';
  elements.themeFilter.append(allOption);

  window.SpriteState.getThemes(sprites).forEach(theme => {
    const option = document.createElement('option');
    option.value = theme;
    option.textContent = theme;
    elements.themeFilter.append(option);
  });
}

function renderStats() {
  const stats = window.SpriteState.getStats(sprites, collection);

  elements.collectedCount.textContent = stats.collected;
  elements.neededCount.textContent = stats.needed;
  elements.totalCount.textContent = stats.total;
  elements.progressFill.style.width = `${stats.percent}%`;
  elements.progressLabel.textContent = `${stats.percent}%`;
}

function renderStatusTabs() {
  elements.statusTabs.forEach(button => {
    const isActive = button.dataset.status === filters.status;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
}

function createSpriteCard(sprite) {
  const isCollected = collection.collected[sprite.id];
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'sprite-card';
  card.classList.toggle('is-collected', isCollected);
  card.setAttribute('aria-pressed', String(isCollected));
  card.addEventListener('click', () => toggleSprite(sprite.id));

  const icon = document.createElement('span');
  icon.className = 'sprite-icon';

  const symbol = document.createElement('span');
  symbol.className = 'sprite-symbol';
  symbol.textContent = getSpriteSymbol(sprite);

  if (sprite.image) {
    const image = document.createElement('img');
    image.className = 'sprite-image';
    image.src = sprite.image;
    image.alt = '';
    image.addEventListener('error', () => {
      image.remove();
      icon.append(symbol);
    }, { once: true });
    icon.append(image);
  } else {
    icon.append(symbol);
  }

  const copy = document.createElement('span');
  copy.className = 'sprite-copy';

  const name = document.createElement('strong');
  name.textContent = sprite.name;

  const meta = document.createElement('span');
  meta.className = 'sprite-meta';
  meta.textContent = `${sprite.theme} / ${sprite.rarity}`;

  copy.append(name, meta);

  const status = document.createElement('span');
  status.className = 'sprite-status';
  status.textContent = isCollected ? 'Collected' : 'Needed';

  card.append(icon, copy, status);
  return card;
}

function renderGrid() {
  const visibleSprites = window.SpriteState.filterSprites(sprites, collection, filters);

  elements.spriteGrid.textContent = '';
  visibleSprites.forEach(sprite => elements.spriteGrid.append(createSpriteCard(sprite)));
  elements.emptyState.hidden = visibleSprites.length > 0;
}

function render() {
  renderStats();
  renderStatusTabs();
  renderGrid();
}

async function persistCollection() {
  try {
    await api.saveCollection(collection);
    setSaveStatus('Saved locally');
  } catch (error) {
    console.error(error);
    setSaveStatus('Unable to save collection');
  }
}

async function toggleSprite(spriteId) {
  collection = window.SpriteState.toggleCollected(collection, spriteId);
  render();
  await persistCollection();
}

async function generateNeededImage() {
  elements.generateImageButton.disabled = true;
  setSaveStatus('Generating image...');

  try {
    const generated = await window.SpriteImageGenerator.createNeededImage({
      sprites,
      collection
    });
    const saved = await api.saveNeededImage(generated.dataUrl);

    elements.openFolderButton.disabled = false;
    setSaveStatus(`Saved ${generated.neededCount} needed sprites`);

    return saved;
  } catch (error) {
    console.error(error);
    setSaveStatus('Image generation failed');
    return null;
  } finally {
    elements.generateImageButton.disabled = false;
  }
}

function bindControls() {
  elements.searchInput.addEventListener('input', () => {
    filters = { ...filters, search: elements.searchInput.value.trim() };
    renderGrid();
  });

  elements.themeFilter.addEventListener('change', () => {
    filters = { ...filters, theme: elements.themeFilter.value };
    renderGrid();
  });

  elements.statusTabs.forEach(button => {
    button.addEventListener('click', () => {
      filters = { ...filters, status: button.dataset.status };
      renderStatusTabs();
      renderGrid();
    });
  });

  elements.generateImageButton.addEventListener('click', generateNeededImage);
  elements.showOverlayButton.addEventListener('click', () => api.toggleOverlay());
  elements.openFolderButton.addEventListener('click', () => api.openLastImageFolder());

  elements.shortcutInput.addEventListener('focus', () => {
    api.setShortcutCaptureActive(true);
    elements.shortcutInput.value = '';
    elements.shortcutInput.placeholder = formatShortcut(currentOverlayHotkey);
  });

  elements.shortcutInput.addEventListener('blur', () => {
    api.setShortcutCaptureActive(false);
    elements.shortcutInput.placeholder = 'Set shortcut';
    updateShortcutInput({ overlayHotkey: currentOverlayHotkey });
  });

  elements.shortcutInput.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'Escape') {
      elements.shortcutInput.blur();
      return;
    }

    const shortcut = buildAcceleratorFromEvent(event);

    if (shortcut.error === 'needs-modifier') {
      setSaveStatus('Use Ctrl, Alt, or a function key');
      return;
    }

    if (shortcut.error) {
      return;
    }

    saveOverlayShortcut(shortcut.accelerator);
  });

  api.onSettingsChanged?.(updateShortcutInput);
}

async function init() {
  populateThemeFilter();
  bindControls();

  try {
    const savedState = await api.loadCollection();
    const overlayImage = await api.getOverlayImage();
    const settings = await api.getSettings();
    collection = window.SpriteState.normalizeCollection(savedState, sprites);
    updateShortcutInput(settings);
    elements.openFolderButton.disabled = !overlayImage?.filePath;
    setSaveStatus('Saved locally');
  } catch (error) {
    console.error(error);
    setSaveStatus('Using unsaved defaults');
  }

  render();
}

init();
