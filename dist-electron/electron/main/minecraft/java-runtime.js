"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getJavaDir = getJavaDir;
exports.featureVersion = featureVersion;
exports.compatibleMajor = compatibleMajor;
exports.listCompatibleRuntimes = listCompatibleRuntimes;
exports.ensureJavaRuntime = ensureJavaRuntime;
exports.getJavaRuntimeStatus = getJavaRuntimeStatus;
exports.detectSystemJavaVersions = detectSystemJavaVersions;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_child_process_1 = __importDefault(require("node:child_process"));
const electron_1 = require("electron");
const console_1 = require("../console");
const unzip_1 = require("./unzip");
const downloader_1 = require("./downloader");
function getJavaDir() {
    const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient', 'java');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
}
function listInstalledRuntimes() {
    const javaDir = getJavaDir();
    const runtimes = [];
    if (!node_fs_1.default.existsSync(javaDir))
        return runtimes;
    for (const entry of node_fs_1.default.readdirSync(javaDir, { withFileTypes: true })) {
        if (!entry.isDirectory())
            continue;
        const major = parseInt(entry.name, 10);
        if (isNaN(major))
            continue;
        const found = findJavaInDir(node_path_1.default.join(javaDir, entry.name));
        if (found) {
            runtimes.push({
                major,
                path: found,
                javaExe: found,
                home: node_path_1.default.dirname(node_path_1.default.dirname(found)),
                name: `Java ${major}`,
            });
        }
    }
    return runtimes.sort((a, b) => a.major - b.major);
}
function findJavaInDir(dir) {
    const exe = process.platform === 'win32' ? 'java.exe' : 'java';
    const candidates = [
        node_path_1.default.join(dir, 'bin', exe),
        node_path_1.default.join(dir, 'jdk', 'bin', exe),
    ];
    for (const c of candidates) {
        if (node_fs_1.default.existsSync(c))
            return c;
    }
    // Search one level deep (Adoptium zip nests jdk-<ver> folder)
    let entries = [];
    try {
        entries = node_fs_1.default.readdirSync(dir);
    }
    catch {
        return null;
    }
    for (const e of entries) {
        const nested = node_path_1.default.join(dir, e, 'bin', exe);
        if (node_fs_1.default.existsSync(nested))
            return nested;
        const nested2 = node_path_1.default.join(dir, e);
        for (const sub of node_fs_1.default.readdirSync(nested2)) {
            const deep = node_path_1.default.join(nested2, sub, 'bin', exe);
            if (node_fs_1.default.existsSync(deep))
                return deep;
        }
    }
    return null;
}
function platformName() {
    if (process.platform === 'win32')
        return 'windows';
    if (process.platform === 'darwin')
        return 'mac';
    return 'linux';
}
function archName() {
    return process.arch === 'x64' ? 'x64' : process.arch === 'arm64' ? 'aarch64' : 'x64';
}
/** Map a Minecraft-required Java major to the Adoptium feature version. */
function featureVersion(major) {
    // Minecraft's javaVersion is the major we must honour. Adoptium uses 8/11/17/21/...
    if (major >= 21)
        return 21;
    if (major >= 17)
        return 17;
    if (major >= 16)
        return 17; // 1.17 wants 16/17 -> use 17
    if (major >= 11)
        return 17;
    return 8;
}
/** Whether a detected Java major satisfies a Minecraft-required Java major. */
function compatibleMajor(detectedMajor, requiredMajor) {
    // Same feature tier is always fine; a newer standard JDK also satisfies older reqs
    // only when the required version is a standard LTS. For safety, require exact feature match.
    return featureVersion(detectedMajor) === featureVersion(requiredMajor);
}
/** Bundled runtimes installed locally that satisfy the required Java major. */
function listCompatibleRuntimes(requiredMajor) {
    const want = featureVersion(requiredMajor);
    return listInstalledRuntimes().filter((r) => r.major === want);
}
async function resolveDownloadUrl(major) {
    const feature = featureVersion(major);
    const os = platformName();
    const arch = archName();
    const url = `https://api.adoptium.net/v3/assets/latest/${feature}/hotspot` +
        `?os=${os}&architecture=${arch}&image_type=jdk&vendor=eclipse`;
    (0, console_1.emitLog)('INFO', `Resolving Java ${feature} download from Adoptium`);
    const res = await fetch(url, { headers: { 'user-agent': 'skyy-client/1.0' } });
    if (!res.ok)
        throw new Error(`Adoptium API failed: ${res.status}`);
    const assets = (await res.json());
    const zipAsset = assets.find((a) => a.binary.architecture === arch && a.binary.package.link.endsWith('.zip'));
    const chosen = zipAsset ?? assets[0];
    if (!chosen?.binary?.package?.link)
        throw new Error('No Adoptium asset available');
    return chosen.binary.package.link;
}
/**
 * Ensure a Java runtime of the given major is installed under .skyyclient/java.
 * Returns the runtime, downloading it if needed.
 */
async function ensureJavaRuntime(major) {
    const runtimes = listInstalledRuntimes();
    const local = runtimes.find((r) => r.major === featureVersion(major));
    if (local) {
        (0, console_1.emitLog)('INFO', `Using bundled Java ${local.major} at ${local.javaExe}`);
        return local;
    }
    const feature = featureVersion(major);
    const targetDir = node_path_1.default.join(getJavaDir(), String(feature));
    const dlUrl = await resolveDownloadUrl(major);
    const archivePath = node_path_1.default.join(getJavaDir(), `.download-${feature}.zip`);
    node_fs_1.default.mkdirSync(targetDir, { recursive: true });
    (0, console_1.emitLog)('INFO', `Downloading Java ${feature} runtime...`);
    try {
        await (0, downloader_1.downloadFile)(dlUrl, archivePath, {
            taskId: `java-${feature}`,
            name: `Java ${feature} runtime`,
            category: 'java',
        });
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Java download failed: ${error instanceof Error ? error.message : String(error)}`);
        return null;
    }
    try {
        const buffer = node_fs_1.default.readFileSync(archivePath);
        (0, unzip_1.extractZip)(buffer, targetDir, []);
        node_fs_1.default.rmSync(archivePath, { force: true });
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Java extraction failed: ${error instanceof Error ? error.message : String(error)}`);
        node_fs_1.default.rmSync(archivePath, { force: true });
        return null;
    }
    const javaExe = findJavaInDir(targetDir);
    if (!javaExe) {
        (0, console_1.emitLog)('ERROR', 'Java archive extracted but no java.exe found');
        return null;
    }
    (0, console_1.emitLog)('INFO', `Java ${feature} installed at ${javaExe}`);
    return {
        major: feature,
        path: javaExe,
        javaExe,
        home: node_path_1.default.dirname(node_path_1.default.dirname(javaExe)),
        name: `Java ${feature}`,
    };
}
async function getJavaRuntimeStatus() {
    return {
        runtimes: listInstalledRuntimes(),
        systemRuntimes: detectSystemJavaVersions(),
    };
}
function detectSystemJavaVersions() {
    const { probe } = require('./java');
    const out = [];
    if (typeof probe === 'function') {
        const r = [process.env.JAVA_HOME, 'java'].filter(Boolean);
        for (const c of r) {
            let p = c;
            if (c === 'java') {
                try {
                    p = node_child_process_1.default
                        .spawnSync('where', ['java'], { shell: true, encoding: 'utf-8' })
                        .stdout?.split(/\r?\n/)[0] || 'java';
                }
                catch {
                    p = 'java';
                }
            }
            const major = probe(p);
            if (major)
                out.push({ major, path: p });
        }
    }
    return out;
}
