"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMinecraftDir = getMinecraftDir;
exports.getSkyyClientDir = getSkyyClientDir;
exports.getModsDir = getModsDir;
exports.getModpacksDir = getModpacksDir;
exports.getReshadeDir = getReshadeDir;
exports.getResourcePacksDir = getResourcePacksDir;
exports.getSavesDir = getSavesDir;
exports.getScreenshotsDir = getScreenshotsDir;
exports.getLogsDir = getLogsDir;
exports.getVersionsDir = getVersionsDir;
exports.getLibrariesDir = getLibrariesDir;
exports.getAssetsDir = getAssetsDir;
exports.fetchVersions = fetchVersions;
exports.getVersionManifestUrl = getVersionManifestUrl;
exports.getInstalledVersions = getInstalledVersions;
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const electron_1 = require("electron");
const console_1 = require("../console");
const MINECRAFT_VERSION_MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
let cachedVersions = null;
let cacheTime = 0;
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes
function getMinecraftDir() {
    const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient', 'game');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getSkyyClientDir() {
    const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getModsDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'mods');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getModpacksDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'modpacks');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getReshadeDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'reshade');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getResourcePacksDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'resourcepacks');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getSavesDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'saves');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getScreenshotsDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'screenshots');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getLogsDir() {
    const dir = node_path_1.default.join(getSkyyClientDir(), 'logs');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getVersionsDir() {
    const dir = node_path_1.default.join(getMinecraftDir(), 'versions');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getLibrariesDir() {
    const dir = node_path_1.default.join(getMinecraftDir(), 'libraries');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function getAssetsDir() {
    const dir = node_path_1.default.join(getMinecraftDir(), 'assets');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function isFresh() {
    return cachedVersions !== null && Date.now() - cacheTime < CACHE_TTL;
}
async function fetchVersions(force = false) {
    if (!force && isFresh() && cachedVersions) {
        return cachedVersions;
    }
    (0, console_1.emitLog)('INFO', 'Fetching Minecraft version manifest');
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        const res = await fetch(MINECRAFT_VERSION_MANIFEST, {
            signal: controller.signal,
            headers: { 'user-agent': 'skyy-client/1.0' },
        });
        clearTimeout(timeout);
        if (!res.ok) {
            throw new Error(`Manifest request failed: ${res.status}`);
        }
        const manifest = (await res.json());
        cachedVersions = manifest.versions;
        cacheTime = Date.now();
        (0, console_1.emitLog)('INFO', `Loaded ${manifest.versions.length} versions from Mojang`);
        return cachedVersions;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, console_1.emitLog)('ERROR', `Failed to fetch versions: ${message}`);
        throw error;
    }
}
async function getVersionManifestUrl(id) {
    const versions = cachedVersions ?? (await fetchVersions());
    const version = versions.find((v) => v.id === id);
    if (!version)
        throw new Error(`Version not found: ${id}`);
    return version.url ?? `https://piston-meta.mojang.com/mc/game/version/${id}/${id}.json`;
}
function getInstalledVersions() {
    const versionsDir = getVersionsDir();
    node_fs_1.default.mkdirSync(versionsDir, { recursive: true });
    const installed = node_fs_1.default
        .readdirSync(versionsDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
    const all = cachedVersions ?? [];
    const result = all.map((v) => ({
        id: v.id,
        installed: installed.includes(v.id),
        progress: installed.includes(v.id) ? 100 : 0,
        status: installed.includes(v.id) ? 'installed' : 'idle',
    }));
    // Include any locally installed versions not in the manifest
    for (const name of installed) {
        if (!result.some((v) => v.id === name)) {
            result.push({
                id: name,
                installed: true,
                progress: 100,
                status: 'installed',
            });
        }
    }
    return result;
}
