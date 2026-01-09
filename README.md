# Nova Browser

A beautiful, modern Chromium-based web browser built with Electron.

![Nova Browser](./docs/screenshot.png)

## Features

- 🎨 **Premium Dark Theme** - Sleek glassmorphism design with vibrant gradients
- 🗂️ **Multi-Tab Browsing** - Create, close, and switch between tabs effortlessly
- 🔍 **Smart Address Bar** - Automatically detects URLs vs search queries
- ⭐ **Bookmarks** - Save and organize your favorite pages
- 📜 **History** - Track your browsing history
- ⬇️ **Downloads Manager** - Monitor all your downloads
- 🔧 **Developer Tools** - Built-in Chromium DevTools
- ⌨️ **Keyboard Shortcuts** - Full keyboard navigation support

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+T` | New Tab |
| `Ctrl+W` | Close Tab |
| `Ctrl+Tab` | Next Tab |
| `Ctrl+Shift+Tab` | Previous Tab |
| `Ctrl+L` | Focus Address Bar |
| `Ctrl+R` / `F5` | Refresh |
| `Ctrl+F` | Find in Page |
| `F12` | Developer Tools |
| `Alt+←` | Go Back |
| `Alt+→` | Go Forward |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start the browser
npm start
```

### Building for Distribution

```bash
# Build for Windows
npm run build:win

# Build for macOS
npm run build:mac

# Build for Linux
npm run build:linux
```

## Project Structure

```
nova-browser/
├── src/
│   ├── main/
│   │   ├── main.js        # Electron main process
│   │   └── preload.js     # Secure IPC bridge
│   └── renderer/
│       ├── index.html     # Browser UI
│       ├── styles/
│       │   └── main.css   # Premium dark theme
│       ├── js/
│       │   └── browser.js # Browser logic
│       └── assets/
│           └── icons/     # App icons
└── package.json
```

## License

MIT License
