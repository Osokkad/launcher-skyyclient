"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.installVersion = installVersion;
exports.uninstallVersion = uninstallVersion;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const versions_1 = require("./versions");
const downloader_1 = require("./downloader");
const unzip_1 = require("./unzip");
const platform_1 = require("./platform");
const console_1 = require("../console");
async function installVersion(id) {
    (0, console_1.emitLog)('INFO', `Starting installation of version ${id}`);
    const taskId = `version-${id}`;
    const versionDir = node_path_1.default.join((0, versions_1.getVersionsDir)(), id);
    const jarName = `${id}.jar`;
    const jarPath = node_path_1.default.join(versionDir, jarName);
    const jsonPath = node_path_1.default.join(versionDir, `${id}.json`);
    node_fs_1.default.mkdirSync(versionDir, { recursive: true });
    const manifestUrl = await (0, versions_1.getVersionManifestUrl)(id);
    try {
        // 1. Download the version manifest JSON
        (0, console_1.emitLog)('INFO', `Downloading version JSON: ${id}`);
        await (0, downloader_1.downloadFile)(manifestUrl, jsonPath, {
            taskId: `${taskId}-json`,
            name: `${id} (version json)`,
            category: 'version',
        });
        // 2. Parse and download the client jar
        const json = JSON.parse(node_fs_1.default.readFileSync(jsonPath, 'utf-8'));
        if (json.downloads?.client?.url) {
            (0, console_1.emitLog)('INFO', `Downloading client jar: ${id}`);
            await (0, downloader_1.downloadFile)(json.downloads.client.url, jarPath, {
                taskId: `${taskId}-jar`,
                name: `${id} (client)`,
                category: 'client',
                expectedSize: json.downloads.client.size,
            });
        }
        // 3. Download libraries (rules-aware) + extract natives
        const libraries = json.libraries ?? [];
        const libsDir = (0, versions_1.getLibrariesDir)();
        const nativesDir = node_path_1.default.join((0, versions_1.getAssetsDir)(), '..', 'natives', id, (0, platform_1.currentOs)());
        node_fs_1.default.mkdirSync(nativesDir, { recursive: true });
        let libCount = 0;
        for (const lib of libraries) {
            if (!(0, platform_1.evalRules)(lib.rules))
                continue;
            const artifact = lib.downloads?.artifact;
            const classifiers = lib.downloads?.classifiers;
            const classifier = (0, platform_1.nativeClassifier)(lib.natives);
            const classifierArtifact = classifier && classifiers ? classifiers[classifier] : undefined;
            // Native classifier jar -> download and extract
            if (classifier && classifierArtifact?.url) {
                const relPath = classifierArtifact.path ?? `${lib.name}-${classifier}.jar`;
                const classifierJar = node_path_1.default.join(libsDir, relPath);
                try {
                    if (!node_fs_1.default.existsSync(classifierJar)) {
                        await (0, downloader_1.downloadFile)(classifierArtifact.url, classifierJar, {
                            taskId: `${taskId}-native-${libCount}`,
                            name: `${lib.name} (natives)`,
                            category: 'libraries',
                            expectedSize: classifierArtifact.size,
                        });
                    }
                    (0, unzip_1.unzipFile)(classifierJar, nativesDir, lib.extract?.exclude ?? []);
                }
                catch (error) {
                    (0, console_1.emitLog)('ERROR', `Failed to extract natives for ${lib.name}: ${error instanceof Error ? error.message : String(error)}`);
                }
            }
            if (!artifact)
                continue;
            const dest = node_path_1.default.join(libsDir, artifact.path ?? lib.name.replace(/:/g, '_') + '.jar');
            if (node_fs_1.default.existsSync(dest)) {
                libCount++;
                continue;
            }
            await (0, downloader_1.downloadFile)(artifact.url, dest, {
                taskId: `${taskId}-lib-${libCount}`,
                name: `${lib.name} (libraries)`,
                category: 'libraries',
                expectedSize: artifact.size,
            });
            libCount++;
        }
        (0, console_1.emitLog)('INFO', `Downloaded ${libCount} libraries and natives for ${id}`);
        // 4. Asset index + asset objects
        if (json.assetIndex?.url) {
            const assetDir = (0, versions_1.getAssetsDir)();
            const indexesDir = node_path_1.default.join(assetDir, 'indexes');
            node_fs_1.default.mkdirSync(indexesDir, { recursive: true });
            const assetIndexPath = node_path_1.default.join(indexesDir, `${json.assetIndex.id}.json`);
            if (!node_fs_1.default.existsSync(assetIndexPath)) {
                await (0, downloader_1.downloadFile)(json.assetIndex.url, assetIndexPath, {
                    taskId: `${taskId}-assetindex`,
                    name: `${id} (asset index)`,
                    category: 'assets',
                });
            }
            // Download asset objects referenced by the index
            const index = JSON.parse(node_fs_1.default.readFileSync(assetIndexPath, 'utf-8'));
            const objects = index.objects ?? {};
            const objectsDir = node_path_1.default.join(assetDir, 'objects');
            node_fs_1.default.mkdirSync(objectsDir, { recursive: true });
            const entries = Object.entries(objects);
            let assetCount = 0;
            const existing = new Set();
            const walk = (dir) => {
                for (const e of node_fs_1.default.readdirSync(dir, { withFileTypes: true })) {
                    const full = node_path_1.default.join(dir, e.name);
                    if (e.isDirectory())
                        walk(full);
                    else
                        existing.add(e.name);
                }
            };
            if (node_fs_1.default.existsSync(objectsDir)) {
                try {
                    walk(objectsDir);
                }
                catch { /* ignore */ }
            }
            for (const [key, obj] of entries) {
                if (!obj?.hash)
                    continue;
                const hashPath = node_path_1.default.join(objectsDir, obj.hash.slice(0, 2), obj.hash);
                if (existing.has(node_path_1.default.basename(hashPath)) || node_fs_1.default.existsSync(hashPath)) {
                    assetCount++;
                    continue;
                }
                await (0, downloader_1.downloadFile)(`https://resources.download.minecraft.net/${obj.hash.slice(0, 2)}/${obj.hash}`, hashPath, {
                    taskId: `${taskId}-obj-${assetCount}`,
                    name: `asset ${key}`,
                    category: 'assets',
                    expectedSize: obj.size,
                });
                assetCount++;
            }
            (0, console_1.emitLog)('INFO', `Downloaded ${assetCount} assets for ${id}`);
        }
        (0, console_1.emitLog)('INFO', `Installation complete for ${id}`);
        return { id, installed: true, progress: 100, status: 'installed' };
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Installation failed for ${id}: ${error instanceof Error ? error.message : String(error)}`);
        return { id, installed: false, progress: 0, status: 'error' };
    }
}
function uninstallVersion(id) {
    (0, console_1.emitLog)('INFO', `Uninstalling version ${id}`);
    // Delete version jar + json
    const versionDir = node_path_1.default.join((0, versions_1.getVersionsDir)(), id);
    if (node_fs_1.default.existsSync(versionDir)) {
        node_fs_1.default.rmSync(versionDir, { recursive: true, force: true });
    }
    // Delete extracted natives for this version
    const nativesDir = node_path_1.default.join((0, versions_1.getAssetsDir)(), '..', 'natives', id);
    if (node_fs_1.default.existsSync(nativesDir)) {
        node_fs_1.default.rmSync(nativesDir, { recursive: true, force: true });
    }
}
