# Sprite Collection Tracker

A standalone Electron desktop app for tracking collected and needed sprites, generating a PNG of the sprites still needed, and showing that PNG in a scrollable overlay.

The implementation is original code inspired by the workflow of a sprite checklist. The app uses local copies of the public sprite PNG images from the reference site for personal use, but it does not copy the reference site's UI code.

## Family Setup From GitHub

Use this when installing the tracker on another Windows computer at home.

1. Install the current LTS version of Node.js from https://nodejs.org/.
2. Download this repository from GitHub and unzip it, or clone it with Git.
3. Open the project folder.
4. Double-click `setup-windows.bat`.
5. Use the new `Launch Sprite Tracker.bat` shortcut on the desktop.

The repo includes `package-lock.json`, which pins the dependency versions used by the app. `node_modules` is intentionally not committed because `setup-windows.bat` recreates it on each computer.

Each computer keeps its own collection progress, overlay shortcut, and generated images. Collection progress and settings are saved in that computer's Electron app-data folder. Generated images are saved under that user's Pictures folder in `Sprite Tracker`.

## Run Manually

```powershell
npm ci
npm start
```

You can also double-click `launch-sprite-tracker.bat` from inside the project folder after dependencies are installed.

## Workflow

- Click a sprite card to toggle it between needed and collected.
- Use search, theme, and status filters to narrow the grid.
- Click `Generate Image` to create a PNG of needed sprites.
- Click `Show Overlay` or use the configured overlay shortcut to show or hide the scrollable overlay window.
- Click the `X`, click away from the overlay, or press the configured shortcut again to hide it.
- Use the `Overlay Shortcut` field in the tracker controls to set your preferred shortcut.
- Click `Open Folder` after generating an image to reveal the saved PNG.

Collection progress is saved in Electron's local app-data folder. Generated images are saved under the user's Pictures folder in `Sprite Tracker`.

## Project Structure

- `src/main.js`: Electron main process, windows, hotkey, local file persistence, and generated PNG saving.
- `src/preload.js`: narrow IPC bridge between browser UI code and Electron powers.
- `src/index.html`: tracker window markup.
- `src/styles.css`: tracker window layout and sprite grid styling.
- `src/data/sprites.js`: editable 87-sprite catalog with local image paths.
- `src/assets/sprites/`: local sprite PNG assets used by the grid and generated images.
- `src/state.js`: collection state, stats, and filtering helpers.
- `src/image-generator.js`: canvas-based PNG generation for needed sprites.
- `src/renderer.js`: tracker UI orchestration.
- `src/overlay/*`: hidden overlay window that displays the latest generated PNG.
