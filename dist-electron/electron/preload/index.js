"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
function subscribe(channel, callback) {
    const listener = (_event, payload) => callback(payload);
    electron_1.ipcRenderer.on(channel, listener);
    return () => {
        electron_1.ipcRenderer.removeListener(channel, listener);
    };
}
const api = {
    getAppInfo: () => electron_1.ipcRenderer.invoke('app:info'),
    openExternal: (url) => electron_1.ipcRenderer.invoke('shell:openExternal', url),
    minimize: () => electron_1.ipcRenderer.invoke('window:minimize'),
    maximize: () => electron_1.ipcRenderer.invoke('window:maximize'),
    close: () => electron_1.ipcRenderer.invoke('window:close'),
    onConsoleLog: (callback) => subscribe('console:log', callback),
    onDownloadUpdate: (callback) => subscribe('downloads:update', callback),
    getVersions: () => electron_1.ipcRenderer.invoke('versions:list'),
    getInstalledVersions: () => electron_1.ipcRenderer.invoke('versions:installed'),
    installVersion: (id) => electron_1.ipcRenderer.invoke('versions:install', id),
    uninstallVersion: (id) => electron_1.ipcRenderer.invoke('versions:uninstall', id),
    cancelDownload: (id) => electron_1.ipcRenderer.invoke('versions:cancelDownload', id),
    detectJava: () => electron_1.ipcRenderer.invoke('java:detect'),
    getJavaInfo: () => electron_1.ipcRenderer.invoke('java:detect'),
    getJavaRuntimes: () => electron_1.ipcRenderer.invoke('java:runtimes'),
    ensureJavaRuntime: (major) => electron_1.ipcRenderer.invoke('java:ensure', major),
    ensureJavaForVersion: (requiredMajor) => electron_1.ipcRenderer.invoke('java:ensure-required', requiredMajor),
    getSettings: () => electron_1.ipcRenderer.invoke('settings:get'),
    setSettings: (patch) => electron_1.ipcRenderer.invoke('settings:set', patch),
    getProfiles: () => electron_1.ipcRenderer.invoke('profiles:list'),
    saveProfile: (profile) => electron_1.ipcRenderer.invoke('profiles:save', profile),
    deleteProfile: (id) => electron_1.ipcRenderer.invoke('profiles:delete', id),
    getNews: () => electron_1.ipcRenderer.invoke('news:list'),
    launchGame: (profileId) => electron_1.ipcRenderer.invoke('launch:game', profileId),
    launchVersion: (versionId) => electron_1.ipcRenderer.invoke('launch:version', versionId),
    getLastVersion: () => electron_1.ipcRenderer.invoke('lastversion:get'),
    stopGame: () => electron_1.ipcRenderer.invoke('launch:stop'),
    getGameState: () => electron_1.ipcRenderer.invoke('game:getState'),
    onGameState: (callback) => subscribe('game:state', callback),
    microsoftLogin: () => electron_1.ipcRenderer.invoke('auth:login'),
    getAccount: () => electron_1.ipcRenderer.invoke('auth:account'),
    logout: () => electron_1.ipcRenderer.invoke('auth:logout'),
    getDownloads: () => electron_1.ipcRenderer.invoke('downloads:list'),
    checkForUpdates: () => electron_1.ipcRenderer.invoke('updates:check'),
    saveOfflineAccount: (account) => electron_1.ipcRenderer.invoke('auth:save-offline', account),
    discordLogin: () => electron_1.ipcRenderer.invoke('auth:discord'),
    // Mods (Modrinth)
    searchMods: (query, mcVersion, loader, category, limit, offset) => electron_1.ipcRenderer.invoke('mods:search', query, mcVersion, loader, category, limit, offset),
    getModVersions: (projectId, mcVersion, loader) => electron_1.ipcRenderer.invoke('mods:versions', projectId, mcVersion, loader),
    downloadMod: (version, filename) => electron_1.ipcRenderer.invoke('mods:download', version, filename),
    getInstalledMods: () => electron_1.ipcRenderer.invoke('mods:installed'),
    uninstallMod: (filename) => electron_1.ipcRenderer.invoke('mods:uninstall', filename),
    getModCategories: () => electron_1.ipcRenderer.invoke('mods:categories'),
    // System info
    getSystemRam: () => electron_1.ipcRenderer.invoke('system:ram'),
    getSystemResolution: () => electron_1.ipcRenderer.invoke('system:resolution'),
};
electron_1.contextBridge.exposeInMainWorld('skyy', api);
