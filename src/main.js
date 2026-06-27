const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, nativeImage, shell, screen } = require('electron');
const fsSync = require('fs');
const fs = require('fs/promises');
const path = require('path');
const { pathToFileURL } = require('url');

let mainWindow;
let overlayWindow;
let tray;
let lastGeneratedImagePath = null;
let overlayHotkey;
let registeredOverlayHotkey = null;
let currentSettings;
let isShortcutCaptureActive = false;

const isDev = process.argv.includes('--dev');
const cacheRoot = path.join(app.getPath('temp'), 'sprite-collection-tracker-cache');
const sessionCacheDir = path.join(cacheRoot, 'session');
const diskCacheDir = path.join(cacheRoot, 'disk');

fsSync.mkdirSync(sessionCacheDir, { recursive: true });
fsSync.mkdirSync(diskCacheDir, { recursive: true });
app.setPath('sessionData', sessionCacheDir);
app.commandLine.appendSwitch('disk-cache-dir', diskCacheDir);
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

const defaultSettings = {
  lastGeneratedImagePath: null,
  overlayHotkey: 'CommandOrControl+Shift+A'
};

const modifierNames = new Set([
  'commandorcontrol',
  'command',
  'cmd',
  'control',
  'ctrl',
  'alt',
  'option',
  'shift',
  'super',
  'meta'
]);

const primaryModifierNames = new Set([
  'commandorcontrol',
  'command',
  'cmd',
  'control',
  'ctrl',
  'alt',
  'option',
  'super',
  'meta'
]);

function normalizeShortcutPart(part) {
  const trimmed = part.trim();
  const normalized = trimmed.toLowerCase();

  const aliases = {
    commandorcontrol: 'CommandOrControl',
    command: 'Command',
    cmd: 'Command',
    control: 'CommandOrControl',
    ctrl: 'CommandOrControl',
    alt: 'Alt',
    option: 'Alt',
    shift: 'Shift',
    super: 'Super',
    meta: 'Super',
    escape: 'Esc',
    esc: 'Esc',
    arrowup: 'Up',
    arrowdown: 'Down',
    arrowleft: 'Left',
    arrowright: 'Right',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    delete: 'Delete',
    del: 'Delete',
    insert: 'Insert',
    ins: 'Insert',
    return: 'Enter',
    enter: 'Enter',
    space: 'Space',
    tab: 'Tab',
    home: 'Home',
    end: 'End',
    backspace: 'Backspace'
  };

  if (aliases[normalized]) return aliases[normalized];
  if (/^f([1-9]|1\d|2[0-4])$/.test(normalized)) return normalized.toUpperCase();
  if (/^[a-z]$/.test(normalized)) return normalized.toUpperCase();
  if (/^\d$/.test(normalized)) return normalized;

  return trimmed;
}

function normalizeOverlayHotkey(value) {
  if (typeof value !== 'string') return null;

  const parts = value
    .split('+')
    .map(normalizeShortcutPart)
    .filter(Boolean);

  if (parts.length === 0) return null;

  const keyPart = parts.find(part => !modifierNames.has(part.toLowerCase()));
  if (!keyPart) return null;

  const hasPrimaryModifier = parts.some(part => primaryModifierNames.has(part.toLowerCase()));
  const isFunctionKey = /^F([1-9]|1\d|2[0-4])$/i.test(keyPart);

  if (!hasPrimaryModifier && !isFunctionKey) return null;

  return parts.join('+');
}

function normalizeSettings(rawSettings = {}) {
  return {
    lastGeneratedImagePath: typeof rawSettings.lastGeneratedImagePath === 'string'
      ? rawSettings.lastGeneratedImagePath
      : defaultSettings.lastGeneratedImagePath,
    overlayHotkey: normalizeOverlayHotkey(rawSettings.overlayHotkey) ?? defaultSettings.overlayHotkey
  };
}

function getPublicSettings() {
  return {
    overlayHotkey,
    isOverlayHotkeyRegistered: registeredOverlayHotkey === overlayHotkey
  };
}

function getCollectionFilePath() {
  // User data belongs in Electron's per-app data folder instead of the project
  // directory. That keeps personal progress local while allowing the codebase to
  // be reset, copied, or committed without carrying private state with it.
  return path.join(app.getPath('userData'), 'sprite-collection.json');
}

function getSettingsFilePath() {
  return path.join(app.getPath('userData'), 'sprite-settings.json');
}

function getGeneratedImagesDir() {
  // Generated images are intentionally placed in Pictures so they are easy to
  // find and use in the larger overlay workflow.
  return path.join(app.getPath('pictures'), 'Sprite Tracker');
}

function imagePathToPayload(filePath) {
  if (!filePath) return null;

  return {
    filePath,
    fileUrl: pathToFileURL(filePath).toString()
  };
}

async function readCollectionState() {
  try {
    const raw = await fs.readFile(getCollectionFilePath(), 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Collection state could not be read. Starting with defaults.', error);
    }

    return null;
  }
}

async function readSettings() {
  try {
    const raw = await fs.readFile(getSettingsFilePath(), 'utf8');
    return normalizeSettings(JSON.parse(raw));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Settings could not be read. Starting with defaults.', error);
    }

    return { ...defaultSettings };
  }
}

async function writeSettings(settingsPatch) {
  currentSettings = normalizeSettings({
    ...(currentSettings ?? defaultSettings),
    ...settingsPatch
  });

  const filePath = getSettingsFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(currentSettings, null, 2), 'utf8');
  return currentSettings;
}

async function restoreSettings() {
  currentSettings = await readSettings();
  overlayHotkey = currentSettings.overlayHotkey;

  if (!currentSettings.lastGeneratedImagePath) return;

  try {
    await fs.access(currentSettings.lastGeneratedImagePath);
    lastGeneratedImagePath = currentSettings.lastGeneratedImagePath;
  } catch {
    lastGeneratedImagePath = null;
    currentSettings.lastGeneratedImagePath = null;
  }
}

async function writeCollectionState(state) {
  const filePath = getCollectionFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

async function saveGeneratedImage(dataUrl) {
  const match = /^data:image\/png;base64,(?<image>.+)$/.exec(dataUrl);

  if (!match?.groups?.image) {
    throw new Error('Expected a PNG data URL from the renderer.');
  }

  const generatedDir = getGeneratedImagesDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filePath = path.join(generatedDir, `needed-sprites-${timestamp}.png`);

  await fs.mkdir(generatedDir, { recursive: true });
  await fs.writeFile(filePath, Buffer.from(match.groups.image, 'base64'));

  lastGeneratedImagePath = filePath;
  await writeSettings({ lastGeneratedImagePath });
  sendOverlayImage();

  return imagePathToPayload(filePath);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#11151f',
    title: 'Sprite Collection Tracker',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    app.quit();
  });
}

function createOverlayWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const width = 720;
  const height = 520;

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: workArea.x + workArea.width - width - 24,
    y: workArea.y + 40,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    show: false,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // The overlay needs to receive wheel events so a long generated image can be
  // scrolled. Keeping the image-only surface separate from the tracker still
  // keeps editing concerns out of the overlay window.
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.loadFile(path.join(__dirname, 'overlay', 'overlay.html'));

  overlayWindow.webContents.once('did-finish-load', () => {
    sendOverlayImage();
  });

  overlayWindow.on('blur', () => {
    setTimeout(() => {
      if (overlayWindow?.isVisible() && !overlayWindow.isFocused()) {
        overlayWindow.hide();
      }
    }, 80);
  });

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

function sendOverlayImage() {
  if (!overlayWindow || overlayWindow.webContents.isDestroyed()) return;
  overlayWindow.webContents.send('overlay:image-changed', imagePathToPayload(lastGeneratedImagePath));
}

function handleOverlayShortcut() {
  if (!isShortcutCaptureActive) {
    toggleOverlayWindow();
  }
}

function registerOverlayShortcut(accelerator) {
  if (!accelerator) return false;
  if (registeredOverlayHotkey === accelerator) return true;

  const previousHotkey = registeredOverlayHotkey;

  if (previousHotkey) {
    globalShortcut.unregister(previousHotkey);
    registeredOverlayHotkey = null;
  }

  try {
    if (globalShortcut.register(accelerator, handleOverlayShortcut)) {
      registeredOverlayHotkey = accelerator;
      return true;
    }
  } catch (error) {
    console.warn(`Overlay shortcut "${accelerator}" could not be registered.`, error);
  }

  if (previousHotkey) {
    try {
      if (globalShortcut.register(previousHotkey, handleOverlayShortcut)) {
        registeredOverlayHotkey = previousHotkey;
      }
    } catch (error) {
      console.warn(`Previous overlay shortcut "${previousHotkey}" could not be restored.`, error);
    }
  }

  return false;
}

function toggleOverlayWindow() {
  if (!overlayWindow) return false;

  if (overlayWindow.isVisible()) {
    overlayWindow.hide();
    return false;
  }

  overlayWindow.show();
  overlayWindow.focus();
  overlayWindow.moveTop();
  overlayWindow.webContents.focus();
  sendOverlayImage();
  return true;
}

function createTray() {
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAI0lEQVR4AWP4//8/AyUYTFhYWJqBASZqGg0jMBoNAwB0PAQe6eGK7AAAAABJRU5ErkJggg=='
  );

  tray = new Tray(icon);
  tray.setToolTip('Sprite Collection Tracker');
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: 'Show tracker',
      click: () => mainWindow?.show()
    },
    {
      label: 'Toggle needed-sprites overlay',
      click: toggleOverlayWindow
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit()
    }
  ]));
}

async function setOverlayShortcut(accelerator) {
  const normalizedHotkey = normalizeOverlayHotkey(accelerator);

  if (!normalizedHotkey) {
    return {
      ok: false,
      reason: 'invalid',
      settings: getPublicSettings()
    };
  }

  const previousHotkey = overlayHotkey;

  if (!registerOverlayShortcut(normalizedHotkey)) {
    return {
      ok: false,
      reason: 'unavailable',
      settings: getPublicSettings()
    };
  }

  overlayHotkey = normalizedHotkey;

  try {
    await writeSettings({ overlayHotkey });
  } catch (error) {
    console.error('Overlay shortcut could not be saved.', error);
    overlayHotkey = previousHotkey;
    registerOverlayShortcut(previousHotkey);

    return {
      ok: false,
      reason: 'save-failed',
      settings: getPublicSettings()
    };
  }

  mainWindow?.webContents.send('settings:changed', getPublicSettings());

  return {
    ok: true,
    settings: getPublicSettings()
  };
}

function registerIpc() {
  ipcMain.handle('collection:load', readCollectionState);
  ipcMain.handle('collection:save', (_event, state) => writeCollectionState(state));
  ipcMain.handle('image:save-needed', (_event, dataUrl) => saveGeneratedImage(dataUrl));
  ipcMain.handle('image:open-last-folder', () => {
    if (!lastGeneratedImagePath) return false;
    shell.showItemInFolder(lastGeneratedImagePath);
    return true;
  });
  ipcMain.handle('overlay:toggle', () => toggleOverlayWindow());
  ipcMain.handle('overlay:get-image', () => imagePathToPayload(lastGeneratedImagePath));
  ipcMain.handle('settings:get', () => getPublicSettings());
  ipcMain.handle('settings:set-overlay-shortcut', (_event, accelerator) => setOverlayShortcut(accelerator));
  ipcMain.handle('settings:set-shortcut-capture-active', (_event, isActive) => {
    isShortcutCaptureActive = Boolean(isActive);
    return isShortcutCaptureActive;
  });
}

app.whenReady().then(async () => {
  registerIpc();
  await restoreSettings();
  createMainWindow();
  createOverlayWindow();
  createTray();

  if (!registerOverlayShortcut(overlayHotkey)) {
    const restoredHotkey = overlayHotkey;
    overlayHotkey = defaultSettings.overlayHotkey;

    if (registerOverlayShortcut(overlayHotkey)) {
      await writeSettings({ overlayHotkey });
    } else {
      overlayHotkey = restoredHotkey;
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
      createOverlayWindow();
    } else {
      mainWindow?.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
