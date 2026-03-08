# Smart Auto Scroll

A modern Chrome extension for hands-free auto-scrolling on any webpage — ideal for reading long articles, documentation, and feeds.

![Chrome Extension](https://img.shields.io/badge/Manifest-V3-blue) ![Version](https://img.shields.io/badge/version-1.0.0-green)

---

## Features

- **Adjustable Scroll Speed** — Choose from 10 speed levels (1–10) using a slider or keyboard shortcuts.
- **Smooth Scrolling** — Toggle between smooth (60 fps) and normal (30 fps) scrolling modes.
- **Auto-Pause at Paragraphs** — Automatically pauses at the end of paragraphs and headings, giving you time to absorb content before resuming.
- **Reading Progress Tracker** — A real-time progress bar shows how far you've scrolled through the page.
- **Per-Site Preferences** — Remembers your speed and settings for each website individually.
- **Keyboard Shortcuts** — Control scrolling without opening the popup:
  | Shortcut | Action |
  |---|---|
  | `Alt + S` | Toggle auto-scroll on/off |
  | `Alt + ↑` | Increase scroll speed |
  | `Alt + ↓` | Decrease scroll speed |
- **Dark Mode UI** — Clean, modern dark-themed popup interface.
- **Works on All Sites** — Runs on any URL via content script injection.

---

## Installation

1. Download or clone this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extension folder.
5. The Smart Auto Scroll icon will appear in your toolbar.

---

## Usage

### From the Popup

1. Click the **Smart Auto Scroll** icon in the Chrome toolbar.
2. Adjust the **Scroll Speed** slider (1 = slowest, 10 = fastest).
3. Click **Start** to begin auto-scrolling on the current page.
4. Click **Pause** to stop scrolling.
5. Monitor your reading position with the **Reading Progress** bar.

### Advanced Settings

Open the **Advanced Settings** section in the popup to configure:

- **Smooth Scrolling** — Enables fluid 60 fps scrolling (on by default).
- **Auto-pause at end of paragraphs** — Briefly pauses at paragraph/heading boundaries (off by default).
- **Remember settings per site** — Saves your speed and preferences per domain (on by default).

### Keyboard Shortcuts

Use shortcuts anytime without opening the popup:

- **Alt + S** — Start or stop auto-scrolling.
- **Alt + ↑** — Increase speed by one level.
- **Alt + ↓** — Decrease speed by one level.

> Shortcuts can be customized at `chrome://extensions/shortcuts`.

---

## Project Structure

```
Auto Scroll/
├── manifest.json        # Extension configuration (Manifest V3)
├── background.js        # Service worker for keyboard shortcuts & tab management
├── content.js           # Content script handling the actual scrolling logic
├── popup.html           # Popup UI layout
├── popup.js             # Popup interaction logic & preference management
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── styles/
    └── popup.css        # Dark-themed popup styles
```

---

## Permissions

| Permission | Reason |
|---|---|
| `storage` | Save user preferences and per-site settings |
| `activeTab` | Interact with the currently active tab |
| `scripting` | Inject the content script for scrolling |
| `commands` | Register keyboard shortcuts |

---

## License

This project is provided as-is for personal use.
