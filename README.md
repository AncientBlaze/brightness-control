# Lumen — Brightness Control

A minimal Electron app to control Windows display brightness via a slider panel.

## Requirements

- **Node.js** v18+
- **Windows 10/11** with a monitor that supports WMI brightness control (most built-in laptop displays, some external monitors with DDC/CI)
- **npm** or **bun**

## Setup

```bash
# Install dependencies
npm install
# or
bun install

# Run the app
npm start
# or
bun run start
```

## How it works

Brightness is set via Windows WMI (Windows Management Instrumentation):
- **Read**: `WmiMonitorBrightness.CurrentBrightness`
- **Write**: `WmiMonitorBrightnessMethods.WmiSetBrightness(1, <level>)`

This works on most laptop displays and some external monitors. If your monitor shows **"WMI unavailable"**, see below.

## External Monitor Support

Most external monitors connected via HDMI/DisplayPort don't expose WMI brightness. For those, you have two options:

### Option A: nircmd (free utility)
1. Download [nircmd](https://www.nirsoft.net/utils/nircmd.html) and place `nircmd.exe` in the project folder or PATH
2. In `main.js`, replace the `setBrightness` function body with:
   ```js
   exec(`nircmd.exe changebrightness ${level}`, callback)
   ```

### Option B: ClickMonitorDDC (for DDC/CI capable monitors)
Set brightness via DDC/CI protocol using third-party utilities.

## Build as .exe (optional)

```bash
npm install --save-dev electron-builder

# Add to package.json scripts:
# "build": "electron-builder --win --x64"

npm run build
```

The built `.exe` will appear in `dist/`.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `↑` / `→` | +5% brightness |
| `↓` / `←` | -5% brightness |
| `Escape` | Close window |

## Notes

- The window pins to bottom-right of your primary display
- Always on top so it's accessible over other windows
- Draggable by the titlebar
