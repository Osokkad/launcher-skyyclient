"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOD_CATEGORIES = void 0;
exports.searchMods = searchMods;
exports.getModVersions = getModVersions;
exports.downloadMod = downloadMod;
exports.getInstalledMods = getInstalledMods;
exports.uninstallMod = uninstallMod;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const electron_1 = require("electron");
const console_1 = require("../console");
const MODRINTH_API = 'https://api.modrinth.com/v2';
const USER_AGENT = 'skyy-client/1.0 (contact@skyyclient.com)';
// ─── Helpers ────────────────────────────────────────────────
function getModsDir() {
    const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient', 'mods');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getInstalledModsFile() {
    return node_path_1.default.join(getModsDir(), 'installed.json');
}
function loadInstalledMods() {
    try {
        const file = getInstalledModsFile();
        if (!node_fs_1.default.existsSync(file))
            return [];
        return JSON.parse(node_fs_1.default.readFileSync(file, 'utf-8'));
    }
    catch {
        return [];
    }
}
function saveInstalledMods(mods) {
    const file = getInstalledModsFile();
    node_fs_1.default.writeFileSync(file, JSON.stringify(mods, null, 2), 'utf-8');
}
// ─── Modrinth API ───────────────────────────────────────────
async function modrinthFetch(endpoint, params) {
    let url = MODRINTH_API + endpoint;
    if (params && Object.keys(params).length > 0) {
        const qs = Object.entries(params)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&');
        url += '?' + qs;
    }
    (0, console_1.emitLog)('INFO', `Modrinth fetch: ${url}`);
    const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
    });
    if (!res.ok) {
        const body = await res.text().catch(() => '');
        (0, console_1.emitLog)('ERROR', `Modrinth ${res.status}: ${body.substring(0, 200)}`);
        throw new Error(`Modrinth API error: ${res.status} ${res.statusText}`);
    }
    return (await res.json());
}
async function searchMods(query, mcVersion, loader, category, limit = 30, offset = 0) {
    const facets = [];
    if (mcVersion)
        facets.push([`versions:${mcVersion}`]);
    if (loader && loader !== 'vanilla')
        facets.push([`loaders:${loader}`]);
    if (category)
        facets.push([`categories:${category}`]);
    const params = {
        query,
        limit: String(limit),
        offset: String(offset),
        index: 'relevance',
    };
    if (facets.length > 0) {
        params.facets = JSON.stringify(facets);
    }
    (0, console_1.emitLog)('INFO', `Searching Modrinth: "${query}" v=${mcVersion} loader=${loader}`);
    const data = await modrinthFetch('/search', params);
    return { mods: data.hits, total: data.total_hits };
}
async function getModVersions(projectId, mcVersion, loader) {
    const params = {};
    if (mcVersion)
        params.game_versions = JSON.stringify([mcVersion]);
    if (loader && loader !== 'vanilla')
        params.loaders = JSON.stringify([loader]);
    (0, console_1.emitLog)('INFO', `Fetching versions for mod ${projectId}`);
    return modrinthFetch(`/project/${projectId}/version`, params);
}
async function downloadMod(version, filename) {
    try {
        const file = version.files.find((f) => f.primary) || version.files[0];
        if (!file)
            return { success: false, error: 'No hay archivos para descargar' };
        const modsDir = getModsDir();
        const destPath = node_path_1.default.join(modsDir, file.filename);
        (0, console_1.emitLog)('INFO', `Downloading mod: ${file.filename} (${(file.size / 1024 / 1024).toFixed(1)} MB)`);
        const res = await fetch(file.url, {
            headers: { 'User-Agent': USER_AGENT },
        });
        if (!res.ok)
            return { success: false, error: `Error HTTP ${res.status}` };
        const buffer = Buffer.from(await res.arrayBuffer());
        node_fs_1.default.writeFileSync(destPath, buffer);
        // Register as installed
        const installed = loadInstalledMods();
        installed.push({
            slug: version.project_id,
            name: version.name,
            version: version.version_number,
            filename: file.filename,
            modrinthId: version.project_id,
            installedAt: new Date().toISOString(),
        });
        saveInstalledMods(installed);
        (0, console_1.emitLog)('INFO', `Mod installed: ${file.filename}`);
        return { success: true, path: destPath };
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        (0, console_1.emitLog)('ERROR', `Download failed: ${msg}`);
        return { success: false, error: msg };
    }
}
function getInstalledMods() {
    return loadInstalledMods();
}
function uninstallMod(filename) {
    try {
        const modsDir = getModsDir();
        const filePath = node_path_1.default.join(modsDir, filename);
        if (node_fs_1.default.existsSync(filePath))
            node_fs_1.default.unlinkSync(filePath);
        const installed = loadInstalledMods();
        const updated = installed.filter((m) => m.filename !== filename);
        saveInstalledMods(updated);
        (0, console_1.emitLog)('INFO', `Mod uninstalled: ${filename}`);
        return { success: true };
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { success: false, error: msg };
    }
}
exports.MOD_CATEGORIES = [
    'fabric',
    'forge',
    'neoforge',
    'quilt',
    'performance',
    'optimization',
    'technology',
    'magic',
    'adventure',
    'rpg',
    'utility',
    'decoration',
    'library',
    'storage',
    'transport',
    'worldgen',
    'cosmetic',
    'food',
    'game-mechanics',
    'redstone',
    'crafting',
    'mobs',
    'dimensons',
];
