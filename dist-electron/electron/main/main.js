"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendToRenderer = sendToRenderer;
const electron_1 = require("electron");
const node_path_1 = __importDefault(require("node:path"));
const node_os_1 = __importDefault(require("node:os"));
const versions_1 = require("./minecraft/versions");
const installer_1 = require("./minecraft/installer");
const downloader_1 = require("./minecraft/downloader");
const java_1 = require("./minecraft/java");
const java_runtime_1 = require("./minecraft/java-runtime");
const launcher_1 = require("./minecraft/launcher");
const modloaders_1 = require("./minecraft/modloaders");
const database_1 = require("./database/database");
const microsoft_1 = require("./auth/microsoft");
const discord_1 = require("./auth/discord");
const console_1 = require("./console");
const news_1 = require("../data/news");
const updates_1 = require("./updates");
const mods_1 = require("./minecraft/mods");
const VERSION = electron_1.app.getVersion();
let mainWindow = null;
function createWindow() {
    const isDev = !electron_1.app.isPackaged;
    const iconPath = isDev
        ? node_path_1.default.join(__dirname, '../../../src/img/logo.ico')
        : node_path_1.default.join(process.resourcesPath, 'icon.ico');
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 1024,
        minHeight: 700,
        backgroundColor: '#050816',
        title: 'SKYY CLIENT',
        frame: false,
        show: false,
        icon: iconPath,
        webPreferences: {
            preload: node_path_1.default.join(__dirname, '../preload/index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
        },
    });
    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
    });
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https://'))
            electron_1.shell.openExternal(url);
        return { action: 'deny' };
    });
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    if (devServerUrl) {
        void mainWindow.loadURL(devServerUrl);
    }
    else {
        void mainWindow.loadFile(node_path_1.default.join(__dirname, '../../../dist/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
    // Notify renderer when game process starts/stops
    (0, launcher_1.setGameStateChangedCallback)((running, versionId) => {
        mainWindow?.webContents.send('game:state', { running, versionId });
    });
}
function registerIpc() {
    // Window controls
    electron_1.ipcMain.handle('window:minimize', () => mainWindow?.minimize());
    electron_1.ipcMain.handle('window:maximize', () => {
        if (mainWindow?.isMaximized())
            mainWindow.unmaximize();
        else
            mainWindow?.maximize();
    });
    electron_1.ipcMain.handle('window:close', () => mainWindow?.close());
    electron_1.ipcMain.handle('shell:openExternal', async (_e, url) => {
        if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
            await electron_1.shell.openExternal(url);
        }
    });
    electron_1.ipcMain.handle('app:info', () => ({
        version: VERSION,
        platform: process.platform,
    }));
    // Console
    electron_1.ipcMain.handle('console:recent', () => (0, console_1.getRecentLogs)());
    electron_1.ipcMain.handle('console:clear', () => {
        (0, console_1.clearLogBuffer)();
    });
    // Versions
    electron_1.ipcMain.handle('versions:list', () => (0, versions_1.fetchVersions)());
    electron_1.ipcMain.handle('versions:installed', () => {
        // Ensure the version list is loaded so statuses are complete
        return (0, versions_1.getInstalledVersions)();
    });
    electron_1.ipcMain.handle('versions:install', (_e, id) => {
        if (typeof id !== 'string')
            throw new Error('Invalid version id');
        return (0, installer_1.installVersion)(id);
    });
    electron_1.ipcMain.handle('versions:uninstall', (_e, id) => {
        if (typeof id !== 'string')
            throw new Error('Invalid version id');
        (0, installer_1.uninstallVersion)(id);
    });
    electron_1.ipcMain.handle('versions:cancelDownload', (_e, id) => {
        if (typeof id !== 'string')
            throw new Error('Invalid id');
        (0, downloader_1.cancelTask)(id);
    });
    // Mod loaders
    electron_1.ipcMain.handle('modloaders:install', (_e, version, loader) => {
        if (typeof version !== 'string' || typeof loader !== 'string') {
            throw new Error('Invalid args');
        }
        return (0, modloaders_1.installModLoader)(version, loader);
    });
    // Java
    electron_1.ipcMain.handle('java:detect', () => (0, java_1.detectJava)());
    electron_1.ipcMain.handle('java:validate', (_e, p) => (0, java_1.validateJavaPath)(String(p)));
    electron_1.ipcMain.handle('java:runtimes', () => (0, java_runtime_1.getJavaRuntimeStatus)());
    electron_1.ipcMain.handle('java:ensure', (_e, major) => (0, java_runtime_1.ensureJavaRuntime)(Number(major)));
    electron_1.ipcMain.handle('java:ensure-required', async (_e, requiredMajor) => {
        const compatible = (0, java_runtime_1.listCompatibleRuntimes)(Number(requiredMajor));
        if (compatible.length > 0)
            return compatible[0];
        return (0, java_runtime_1.ensureJavaRuntime)(Number(requiredMajor));
    });
    // Settings
    electron_1.ipcMain.handle('settings:get', () => (0, database_1.getSettings)());
    electron_1.ipcMain.handle('settings:set', (_e, patch) => {
        if (!patch || typeof patch !== 'object')
            throw new Error('Invalid settings');
        (0, database_1.setSettings)(patch);
        return (0, database_1.getSettings)();
    });
    // Profiles
    electron_1.ipcMain.handle('profiles:list', () => (0, database_1.getProfiles)());
    electron_1.ipcMain.handle('profiles:save', (_e, profile) => {
        if (!profile || typeof profile !== 'object')
            throw new Error('Invalid profile');
        (0, database_1.saveProfile)(profile);
        return (0, database_1.getProfiles)();
    });
    electron_1.ipcMain.handle('profiles:delete', (_e, id) => {
        if (typeof id !== 'string')
            throw new Error('Invalid profile id');
        (0, database_1.deleteProfile)(id);
    });
    // News
    electron_1.ipcMain.handle('news:list', () => (0, news_1.getNews)());
    // Launch
    electron_1.ipcMain.handle('launch:game', (_e, profileId) => {
        if (typeof profileId !== 'string')
            throw new Error('Invalid profile id');
        return (0, launcher_1.launchProfile)(profileId);
    });
    electron_1.ipcMain.handle('launch:version', (_e, versionId) => {
        if (typeof versionId !== 'string')
            throw new Error('Invalid version id');
        return (0, launcher_1.launchVersion)(versionId);
    });
    electron_1.ipcMain.handle('lastversion:get', () => (0, launcher_1.getLastVersion)());
    electron_1.ipcMain.handle('launch:stop', () => (0, launcher_1.stopGame)());
    electron_1.ipcMain.handle('game:getState', () => ({
        running: (0, launcher_1.isGameRunning)(),
        versionId: (0, launcher_1.getGameVersionId)(),
    }));
    // Auth
    electron_1.ipcMain.handle('auth:login', () => (0, microsoft_1.microsoftLogin)());
    electron_1.ipcMain.handle('auth:account', () => (0, microsoft_1.getStoredAccount)());
    electron_1.ipcMain.handle('auth:logout', () => (0, microsoft_1.logoutAccount)());
    electron_1.ipcMain.handle('auth:save-offline', (_e, account) => {
        if (!account || typeof account !== 'object')
            throw new Error('Invalid account');
        const fs = require('node:fs');
        const path = require('node:path');
        const { app } = require('electron');
        const filePath = path.join(app.getPath('appData'), '.skyyclient', 'skyy-auth.json');
        fs.writeFileSync(filePath, JSON.stringify(account, null, 2), 'utf-8');
    });
    electron_1.ipcMain.handle('auth:discord', async () => {
        return (0, discord_1.discordLogin)();
    });
    // Downloads
    electron_1.ipcMain.handle('downloads:list', () => (0, downloader_1.getTasks)());
    electron_1.ipcMain.handle('downloads:pause', (_e, id) => {
        (0, downloader_1.pauseTask)(id);
    });
    electron_1.ipcMain.handle('downloads:cancel', (_e, id) => {
        (0, downloader_1.cancelTask)(id);
    });
    // Mods (Modrinth)
    electron_1.ipcMain.handle('mods:search', async (_e, query, mcVersion, loader, category, limit, offset) => {
        return (0, mods_1.searchMods)(query, mcVersion, loader, category, limit, offset);
    });
    electron_1.ipcMain.handle('mods:versions', async (_e, projectId, mcVersion, loader) => {
        return (0, mods_1.getModVersions)(projectId, mcVersion, loader);
    });
    electron_1.ipcMain.handle('mods:download', async (_e, version, filename) => {
        return (0, mods_1.downloadMod)(version, filename);
    });
    electron_1.ipcMain.handle('mods:installed', () => (0, mods_1.getInstalledMods)());
    electron_1.ipcMain.handle('mods:uninstall', (_e, filename) => (0, mods_1.uninstallMod)(filename));
    electron_1.ipcMain.handle('mods:categories', () => mods_1.MOD_CATEGORIES);
    // System info
    electron_1.ipcMain.handle('system:ram', () => {
        const totalBytes = node_os_1.default.totalmem();
        const totalGB = Math.floor(totalBytes / (1024 * 1024 * 1024));
        return { totalGB, totalBytes };
    });
    electron_1.ipcMain.handle('system:resolution', () => {
        const primaryDisplay = electron_1.screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.size;
        const factor = primaryDisplay.scaleFactor;
        return {
            width: Math.floor(width / factor),
            height: Math.floor(height / factor),
            physicalWidth: width,
            physicalHeight: height,
            scaleFactor: factor,
        };
    });
}
function sendToRenderer(channel, payload) {
    mainWindow?.webContents.send(channel, payload);
}
function broadcastTasks() {
    (0, downloader_1.subscribeToTasks)((task) => {
        sendToRenderer('downloads:update', task);
    });
}
function broadcastLogs() {
    (0, console_1.subscribeToLogs)((entry) => {
        sendToRenderer('console:log', entry);
    });
}
electron_1.app.whenReady().then(() => {
    registerIpc();
    (0, updates_1.registerUpdateIpc)();
    broadcastTasks();
    broadcastLogs();
    // Preload version list so the UI is ready quickly
    void (0, versions_1.fetchVersions)().catch(() => {
        /* network may be offline; UI handles errors */
    });
    (0, console_1.emitLog)('INFO', `Starting SKYY Client v${VERSION}`);
    (0, console_1.emitLog)('INFO', `Platform: ${process.platform}`);
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0)
            createWindow();
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin')
        electron_1.app.quit();
});
// Remove default menu (frame is custom already, but keep menu-less)
electron_1.Menu.setApplicationMenu(null);
