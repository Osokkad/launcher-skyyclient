"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.installModLoader = installModLoader;
exports.getModLoaderInstalledVersions = getModLoaderInstalledVersions;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const versions_1 = require("./versions");
const console_1 = require("../console");
const FABRIC_META = 'https://meta.fabricmc.net/v2';
const FABRIC_MAVEN = 'https://maven.fabricmc.net';
async function installModLoader(minecraftVersion, loader) {
    switch (loader) {
        case 'fabric':
            return installFabric(minecraftVersion);
        case 'forge':
            return installForge(minecraftVersion);
        case 'neoforge':
            return installNeoForge(minecraftVersion);
        case 'quilt':
            return installQuilt(minecraftVersion);
        default:
            return true; // vanilla needs no extra install
    }
}
async function installFabric(minecraftVersion) {
    (0, console_1.emitLog)('INFO', `Installing Fabric for ${minecraftVersion}`);
    // Get latest loader
    const loaderResp = await fetch(`${FABRIC_META}/versions/loader/${minecraftVersion}`);
    if (!loaderResp.ok) {
        (0, console_1.emitLog)('ERROR', `No Fabric loader available for ${minecraftVersion}`);
        return false;
    }
    const loaders = (await loaderResp.json());
    if (loaders.length === 0) {
        (0, console_1.emitLog)('ERROR', `No Fabric loader available for ${minecraftVersion}`);
        return false;
    }
    const latest = loaders[0];
    const loaderVer = latest.loader.version;
    const intermediaryVer = latest.intermediary.version;
    (0, console_1.emitLog)('INFO', `Fabric loader ${loaderVer}`);
    // Build the fabric version json by extending the base version
    const baseJsonPath = node_path_1.default.join((0, versions_1.getVersionsDir)(), minecraftVersion, `${minecraftVersion}.json`);
    if (!node_fs_1.default.existsSync(baseJsonPath)) {
        (0, console_1.emitLog)('ERROR', `${minecraftVersion} must be installed before Fabric`);
        return false;
    }
    const baseJson = JSON.parse(node_fs_1.default.readFileSync(baseJsonPath, 'utf-8'));
    const fabricVersionId = `${minecraftVersion}-fabric-${loaderVer}`;
    const fabricDir = node_path_1.default.join((0, versions_1.getVersionsDir)(), fabricVersionId);
    node_fs_1.default.mkdirSync(fabricDir, { recursive: true });
    await download(`${FABRIC_META}/v2/versions/loader/${minecraftVersion}/${loaderVer}/${intermediaryVer}/profile/json`, node_path_1.default.join(fabricDir, `${fabricVersionId}.json`));
    // Download the loader libraries into libraries dir
    const libraries = latest.launcherMeta.libraries ?? [];
    const libsDir = node_path_1.default.join((0, versions_1.getVersionsDir)(), '..', 'libraries');
    for (const lib of libraries) {
        const nameParts = lib.name.split(':');
        const artifactPath = nameParts
            .slice(0, -1)
            .join('/')
            .replace(/\./g, '/') + '/' + nameParts[nameParts.length - 1] + '.jar';
        const dest = node_path_1.default.join(libsDir, artifactPath);
        if (node_fs_1.default.existsSync(dest))
            continue;
        const url = lib.url.replace(/\/$/, '') + '/' + artifactPath;
        await download(url, dest);
    }
    (0, console_1.emitLog)('INFO', `Fabric installed as ${fabricVersionId}`);
    return true;
}
async function installForge(minecraftVersion) {
    (0, console_1.emitLog)('INFO', `Installing Forge for ${minecraftVersion}`);
    // Placeholder - Forge requires version-specific installer jars.
    // We emit a clear message since automated Forge install is version-specific.
    (0, console_1.emitLog)('WARNING', 'Forge installation requires a version-specific installer. ' +
        'Use the official Forge installer (https://files.minecraftforge.net/) and point SKYY to the installed version.');
    return false;
}
async function installNeoForge(minecraftVersion) {
    (0, console_1.emitLog)('INFO', `Installing NeoForge for ${minecraftVersion}`);
    (0, console_1.emitLog)('WARNING', 'NeoForge requires a version-specific installer. ' +
        'Use the official NeoForge installer and point SKYY to the installed version.');
    return false;
}
async function installQuilt(minecraftVersion) {
    (0, console_1.emitLog)('INFO', `Installing Quilt for ${minecraftVersion}`);
    (0, console_1.emitLog)('WARNING', 'Quilt requires the Quilt installer. See https://quiltmc.org/en/install/');
    return false;
}
async function download(url, dest) {
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(dest), { recursive: true });
    const res = await fetch(url, { headers: { 'user-agent': 'skyy-client/1.0' } });
    if (!res.ok)
        throw new Error(`Download failed (${res.status}): ${url}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    node_fs_1.default.writeFileSync(dest, buffer);
}
function getModLoaderInstalledVersions() {
    const versionsDir = (0, versions_1.getVersionsDir)();
    if (!node_fs_1.default.existsSync(versionsDir))
        return [];
    return node_fs_1.default
        .readdirSync(versionsDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && /fabric|forge|neoforge|quilt/i.test(e.name))
        .map((e) => e.name);
}
