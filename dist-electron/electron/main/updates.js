"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkForUpdates = checkForUpdates;
exports.downloadAndInstallUpdate = downloadAndInstallUpdate;
exports.registerUpdateIpc = registerUpdateIpc;
const electron_1 = require("electron");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const VERSION = '1.0.0';
// Update source configuration. Replace with your own endpoint.
// Expected JSON shape at UPDATE_MANIFEST_URL:
// {
//   "version": "1.0.1",
//   "changelog": "- Fixed bugs",
//   "downloadUrl": "https://..."
// }
const UPDATE_MANIFEST_URL = process.env.SKYY_UPDATE_URL || 'https://example.com/skyy-client/update.json';
async function checkForUpdates() {
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(UPDATE_MANIFEST_URL, {
            signal: controller.signal,
            headers: { 'user-agent': `skyy-client/${VERSION}` },
        });
        clearTimeout(timeout);
        if (!res.ok)
            throw new Error(`Update check failed: ${res.status}`);
        const info = (await res.json());
        const available = compareVersions(info.latest, VERSION) > 0;
        return {
            available,
            version: info.latest,
            current: VERSION,
            changelog: info.changelog,
        };
    }
    catch {
        // Update server unreachable is not fatal - silently return not available
        return { available: false, current: VERSION };
    }
}
function compareVersions(a, b) {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const na = pa[i] ?? 0;
        const nb = pb[i] ?? 0;
        if (na > nb)
            return 1;
        if (na < nb)
            return -1;
    }
    return 0;
}
async function downloadAndInstallUpdate(url) {
    // Downloads the update package, then launches the installer after restart.
    // This is a safe, configurable stub: real implementation would download,
    // verify a signature, and hand off to an NSIS/AppImage installer.
    try {
        const res = await fetch(url, { headers: { 'user-agent': 'skyy-client' } });
        if (!res.ok)
            return false;
        const dir = electron_1.app.getPath('temp');
        const destPath = node_path_1.default.join(dir, `skyy-client-update-${VERSION}.exe`);
        const buffer = Buffer.from(await res.arrayBuffer());
        node_fs_1.default.writeFileSync(destPath, buffer);
        electron_1.shell.openPath(destPath);
        return true;
    }
    catch {
        return false;
    }
}
function registerUpdateIpc() {
    electron_1.ipcMain.handle('updates:check', () => checkForUpdates());
    electron_1.ipcMain.handle('updates:download', async (_e, url) => {
        if (typeof url !== 'string' || !/^https:\/\//.test(url))
            return false;
        return downloadAndInstallUpdate(url);
    });
}
