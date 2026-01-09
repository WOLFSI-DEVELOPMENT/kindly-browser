const { app, BrowserWindow, ipcMain, session, dialog, Menu } = require('electron');
const path = require('path');

let mainWindow;

// Disable hardware acceleration for better compatibility
// app.disableHardwareAcceleration();

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        frame: false, // Frameless for custom title bar
        transparent: false,
        backgroundColor: '#0a0a0f',
        titleBarStyle: 'hidden',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            webviewTag: true, // Enable webview
            preload: path.join(__dirname, 'preload.js'),
            sandbox: false
        },
        icon: path.join(__dirname, '../renderer/assets/icons/icon.png'),
        show: false
    });

    // Remove default menu
    Menu.setApplicationMenu(null);

    // Load the browser UI
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Handle window close
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Window control IPC handlers
ipcMain.on('window-minimize', () => {
    if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
    if (mainWindow) {
        if (mainWindow.isMaximized()) {
            mainWindow.unmaximize();
        } else {
            mainWindow.maximize();
        }
    }
});

ipcMain.on('window-close', () => {
    if (mainWindow) mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
});

// Download handling
ipcMain.on('download-url', (event, url) => {
    mainWindow.webContents.downloadURL(url);
});

// Get app path for storage
ipcMain.handle('get-app-path', () => {
    return app.getPath('userData');
});

// Handle downloads
app.on('ready', () => {
    session.defaultSession.on('will-download', (event, item, webContents) => {
        // Send download info to renderer
        mainWindow.webContents.send('download-started', {
            filename: item.getFilename(),
            totalBytes: item.getTotalBytes(),
            url: item.getURL()
        });

        item.on('updated', (event, state) => {
            if (state === 'progressing') {
                const progress = item.getReceivedBytes() / item.getTotalBytes();
                mainWindow.webContents.send('download-progress', {
                    filename: item.getFilename(),
                    receivedBytes: item.getReceivedBytes(),
                    totalBytes: item.getTotalBytes(),
                    progress: progress
                });
            }
        });

        item.once('done', (event, state) => {
            mainWindow.webContents.send('download-complete', {
                filename: item.getFilename(),
                state: state,
                path: item.getSavePath()
            });
        });
    });
});

// App ready
app.whenReady().then(createWindow);

// Quit when all windows are closed
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
        // Send new URL to be opened in a new tab instead
        if (mainWindow) {
            mainWindow.webContents.send('open-new-tab', url);
        }
        return { action: 'deny' };
    });
});
