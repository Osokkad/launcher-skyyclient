"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isGameRunning = isGameRunning;
exports.getGameVersionId = getGameVersionId;
exports.setGameStateChangedCallback = setGameStateChangedCallback;
exports.launchProfile = launchProfile;
exports.getLastVersion = getLastVersion;
exports.launchVersion = launchVersion;
exports.stopGame = stopGame;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_child_process_1 = require("node:child_process");
const versions_1 = require("./versions");
const microsoft_1 = require("../auth/microsoft");
const console_1 = require("../console");
const platform_1 = require("./platform");
let gameProcess = null;
let gameVersionId = null;
let onGameStateChanged = null;
function isGameRunning() {
    return gameProcess !== null;
}
function getGameVersionId() {
    return gameVersionId;
}
function setGameStateChangedCallback(cb) {
    onGameStateChanged = cb;
}
function tokenStore(meta, profile, account) {
    const isOffline = account.accessToken === 'offline';
    return {
        auth_player_name: account.username,
        version_name: meta.id,
        game_directory: profile.gameDir || (0, versions_1.getMinecraftDir)(),
        assets_root: (0, versions_1.getAssetsDir)(),
        assets_index_name: meta.assetIndex.id,
        auth_uuid: account.uuid,
        auth_access_token: isOffline ? '0' : account.accessToken,
        clientid: 'skyy-client',
        auth_xuid: '',
        user_type: isOffline ? 'legacy' : 'msa',
        version_type: 'release',
        user_properties: '{}',
    };
}
function substituteToken(arg, tokens) {
    let replaced = arg;
    for (const [key, value] of Object.entries(tokens)) {
        replaced = replaced.replaceAll(`\${${key}}`, value);
    }
    return replaced;
}
function buildClasspath(meta) {
    const libsDir = (0, versions_1.getLibrariesDir)();
    const cp = [];
    for (const lib of meta.libraries) {
        if (!(0, platform_1.evalRules)(lib.rules))
            continue;
        const artifact = lib.downloads?.artifact;
        if (!artifact)
            continue;
        const full = node_path_1.default.join(libsDir, artifact.path ?? '');
        if (node_fs_1.default.existsSync(full))
            cp.push(full);
        else if (artifact.path) {
            (0, console_1.emitLog)('WARNING', `Missing library: ${artifact.path}`);
        }
    }
    // Version jar
    const versionJar = node_path_1.default.join((0, versions_1.getVersionsDir)(), meta.id, `${meta.id}.jar`);
    if (node_fs_1.default.existsSync(versionJar))
        cp.push(versionJar);
    else
        (0, console_1.emitLog)('WARNING', `Missing version jar: ${meta.id}.jar`);
    // Add a mod loader jar if present (fabric/forge placed in version dir)
    const loaderJar = node_path_1.default.join((0, versions_1.getVersionsDir)(), meta.id, `${meta.id}-loader.jar`);
    if (node_fs_1.default.existsSync(loaderJar))
        cp.push(loaderJar);
    return cp.join(process.platform === 'win32' ? ';' : ':');
}
function resolveLibPath(fleet, meta, profile, account, features) {
    const tokens = tokenStore(meta, profile, account);
    const out = [];
    for (const item of fleet) {
        if (typeof item === 'string') {
            out.push(substituteToken(item, tokens));
            continue;
        }
        if (!(0, platform_1.evalRules)(item.rules, features))
            continue;
        const values = Array.isArray(item.value) ? item.value : [item.value];
        for (const v of values)
            out.push(substituteToken(v, tokens));
    }
    return out;
}
function resolveGameArgs(meta, profile, account) {
    const tokens = tokenStore(meta, profile, account);
    const args = [];
    // Launcher features — determines which conditional args are included.
    // is_demo_user: we never run in demo mode
    // has_custom_resolution: true if the profile specifies resolution
    const features = {
        is_demo_user: false,
        has_custom_resolution: !!(profile.resolution?.width && profile.resolution?.height),
    };
    // Modern argument format
    if (meta.arguments?.game?.length) {
        args.push(...resolveLibPath(meta.arguments.game, meta, profile, account, features));
    }
    else if (meta.minecraftArguments) {
        // Legacy format (<= 1.12)
        args.push(...meta.minecraftArguments.trim().split(/\s+/).map((a) => substituteToken(a, tokens)));
    }
    // Inject window resolution
    const width = profile.resolution?.width;
    const height = profile.resolution?.height;
    if (width && height) {
        if (meta.arguments?.game?.length) {
            args.push(`--width`, String(width), `--height`, String(height));
        }
        else {
            // Legacy versions accept --width/--height too
            args.push(`--width`, String(width), `--height`, String(height));
        }
    }
    return args.filter(Boolean);
}
function resolveJvmArgs(meta, profile, account) {
    const nativesDir = node_path_1.default.join((0, versions_1.getMinecraftDir)(), 'natives', meta.id, (0, platform_1.currentOs)());
    const tokens = {
        natives_directory: nativesDir,
        launcher_name: 'skyy-client',
        launcher_version: '1.0.0',
        classpath: buildClasspath(meta),
        classpath_separator: process.platform === 'win32' ? ';' : ':',
        library_directory: (0, versions_1.getLibrariesDir)(),
        version_name: meta.id,
    };
    const out = [];
    if (meta.arguments?.jvm?.length) {
        for (const item of meta.arguments.jvm) {
            if (typeof item === 'string') {
                out.push(substituteToken(item, tokens));
            }
            else if ((0, platform_1.evalRules)(item.rules)) {
                const values = Array.isArray(item.value) ? item.value : [item.value];
                for (const v of values)
                    out.push(substituteToken(v, tokens));
            }
        }
    }
    return out;
}
async function launchWithProfile(profile) {
    const account = await (0, microsoft_1.getStoredAccount)();
    if (!account) {
        (0, console_1.emitLog)('ERROR', 'No Microsoft account logged in');
        return { success: false, error: 'Inicia sesión para jugar' };
    }
    const metaPath = node_path_1.default.join((0, versions_1.getVersionsDir)(), profile.version, `${profile.version}.json`);
    if (!node_fs_1.default.existsSync(metaPath)) {
        (0, console_1.emitLog)('ERROR', `Version ${profile.version} is not installed`);
        return { success: false, error: 'La versión no está instalada' };
    }
    let meta;
    try {
        meta = JSON.parse(node_fs_1.default.readFileSync(metaPath, 'utf-8'));
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Invalid version manifest: ${error instanceof Error ? error.message : String(error)}`);
        return { success: false, error: 'Manifest de versión inválido' };
    }
    const javaVersion = meta.javaVersion?.majorVersion ?? 8;
    (0, console_1.emitLog)('INFO', `Launch requires Java ${javaVersion}`);
    // Resolve a Java executable that matches the version requirement.
    // Priority: explicit profile path -> compatible bundled runtime -> compatible system runtime -> auto-download.
    let javaExe = '';
    if (profile.javaPath && node_fs_1.default.existsSync(profile.javaPath)) {
        javaExe = profile.javaPath;
        (0, console_1.emitLog)('INFO', `Using custom Java: ${javaExe}`);
    }
    if (!javaExe) {
        const { listCompatibleRuntimes } = await Promise.resolve().then(() => __importStar(require('./java-runtime')));
        // 1. Prefer an already-installed bundled runtime for this version
        const compatibleBundled = listCompatibleRuntimes(javaVersion);
        if (compatibleBundled && compatibleBundled.length > 0) {
            javaExe = compatibleBundled[0].javaExe;
            (0, console_1.emitLog)('INFO', `Using bundled ${compatibleBundled[0].name} at ${javaExe}`);
        }
    }
    if (!javaExe) {
        // 2. Prefer a system Java with a compatible version
        const { detectJava } = await Promise.resolve().then(() => __importStar(require('./java')));
        const { compatibleMajor } = await Promise.resolve().then(() => __importStar(require('./java-runtime')));
        const detected = detectJava();
        if (detected && compatibleMajor(detected.version, javaVersion)) {
            javaExe = detected.path;
            (0, console_1.emitLog)('INFO', `Using system Java ${detected.version} at ${javaExe}`);
        }
    }
    if (!javaExe) {
        // 3. Auto-download the required runtime so it works for everyone
        const { ensureJavaRuntime } = await Promise.resolve().then(() => __importStar(require('./java-runtime')));
        const runtime = await ensureJavaRuntime(javaVersion);
        if (runtime) {
            javaExe = runtime.javaExe;
            (0, console_1.emitLog)('INFO', `Downloaded and using ${runtime.name} at ${javaExe}`);
        }
    }
    if (!javaExe || !node_fs_1.default.existsSync(javaExe)) {
        (0, console_1.emitLog)('ERROR', 'No compatible Java runtime available');
        return { success: false, error: 'No se pudo conseguir una versión de Java compatible. Revisa tu conexión a internet.' };
    }
    const gameDir = profile.gameDir || (0, versions_1.getMinecraftDir)();
    node_fs_1.default.mkdirSync(gameDir, { recursive: true });
    const nativesDir = node_path_1.default.join((0, versions_1.getMinecraftDir)(), 'natives', meta.id, (0, platform_1.currentOs)());
    const classpath = buildClasspath(meta);
    const gameArgs = resolveGameArgs(meta, profile, account);
    const jvmArgs = resolveJvmArgs(meta, profile, account);
    const maxMem = profile.memory * 1024;
    const minMem = Math.min(256, maxMem);
    const fullArgs = [
        `-Xmx${maxMem}M`,
        `-Xms${minMem}M`,
        '-Djava.net.preferIPv4Stack=true',
        ...(profile.jvmArgs ?? []),
        `-Djava.library.path=${nativesDir}`,
        '-Dminecraft.launcher.brand=skyy-client',
        '-Dminecraft.launcher.version=1.0.0',
        ...jvmArgs,
        '-cp',
        classpath,
        meta.mainClass,
        ...gameArgs,
    ].filter(Boolean);
    (0, console_1.emitLog)('INFO', `Launching ${profile.name} (${profile.version}${profile.modLoader !== 'vanilla' ? ' + ' + profile.modLoader : ''})`);
    (0, console_1.emitLog)('INFO', `Java: ${javaExe}`);
    (0, console_1.emitLog)('INFO', `Working directory: ${gameDir}`);
    (0, console_1.emitLog)('INFO', `Command: ${javaExe} ${fullArgs.join(' ')}`);
    try {
        gameProcess = (0, node_child_process_1.spawn)(javaExe, fullArgs, {
            cwd: gameDir,
            windowsHide: false,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        gameVersionId = profile.version;
        onGameStateChanged?.(true, profile.version);
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Failed to spawn Java: ${error instanceof Error ? error.message : String(error)}`);
        return { success: false, error: 'Error al iniciar Java' };
    }
    gameProcess.stdout?.on('data', (data) => {
        for (const line of data.toString().split(/\r?\n/)) {
            if (line.trim())
                (0, console_1.emitLog)('INFO', line);
        }
    });
    gameProcess.stderr?.on('data', (data) => {
        for (const line of data.toString().split(/\r?\n/)) {
            if (!line.trim())
                continue;
            const text = line.trim();
            if (/error|exception|failed|unsatisfiedlink/i.test(text))
                (0, console_1.emitLog)('ERROR', text);
            else
                (0, console_1.emitLog)('INFO', text);
        }
    });
    gameProcess.on('error', (error) => {
        (0, console_1.emitLog)('ERROR', `Minecraft process error: ${error.message}`);
    });
    gameProcess.on('exit', (code) => {
        (0, console_1.emitLog)('INFO', `Minecraft exited with code ${code}`);
        gameProcess = null;
        gameVersionId = null;
        onGameStateChanged?.(false, null);
    });
    return { success: true };
}
async function launchProfile(profileId) {
    const { getProfiles } = await Promise.resolve().then(() => __importStar(require('../database/database')));
    const profile = getProfiles().find((p) => p.id === profileId);
    if (!profile) {
        (0, console_1.emitLog)('ERROR', `Profile not found: ${profileId}`);
        return { success: false, error: 'Perfil no encontrado' };
    }
    return launchWithProfile(profile);
}
function getLastVersionFilePath() {
    const { app } = require('electron');
    const dir = node_path_1.default.join(app.getPath('appData'), '.skyyclient');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return node_path_1.default.join(dir, 'skyy-last-version.json');
}
function getLastVersion() {
    try {
        const file = getLastVersionFilePath();
        if (!node_fs_1.default.existsSync(file))
            return null;
        const raw = JSON.parse(node_fs_1.default.readFileSync(file, 'utf-8'));
        return raw.version ?? null;
    }
    catch {
        return null;
    }
}
function setLastVersion(id) {
    try {
        node_fs_1.default.writeFileSync(getLastVersionFilePath(), JSON.stringify({ version: id }, null, 2), 'utf-8');
    }
    catch {
        /* ignore */
    }
}
async function launchVersion(versionId) {
    const { installVersion } = await Promise.resolve().then(() => __importStar(require('./installer')));
    const { getSettings } = await Promise.resolve().then(() => __importStar(require('../database/database')));
    const metaPath = node_path_1.default.join((0, versions_1.getVersionsDir)(), versionId, `${versionId}.json`);
    const nativesDir = node_path_1.default.join((0, versions_1.getMinecraftDir)(), 'natives', versionId, (0, platform_1.currentOs)());
    // Detect stale/incomplete native extraction: if any required native library jar
    // is newer than the extracted natives dir, the extraction is outdated and must
    // be redone (e.g. a previous install left a broken/empty native set behind).
    let nativesStale = false;
    if (node_fs_1.default.existsSync(metaPath)) {
        try {
            const meta = JSON.parse(node_fs_1.default.readFileSync(metaPath, 'utf-8'));
            const libsDir = (0, versions_1.getLibrariesDir)();
            let nativesDirMtime = node_fs_1.default.existsSync(nativesDir) ? node_fs_1.default.statSync(nativesDir).mtimeMs : 0;
            for (const lib of meta.libraries ?? []) {
                if (!(0, platform_1.evalRules)(lib.rules) || !lib.natives)
                    continue;
                const classifier = lib.natives[process.platform === 'win32' ? 'windows' : (0, platform_1.currentOs)()];
                if (!classifier)
                    continue;
                const classifierArtifact = lib.downloads?.classifiers?.[classifier];
                const relPath = classifierArtifact?.path ?? `${lib.name ?? 'lib'}-${classifier}.jar`;
                const jarPath = node_path_1.default.join(libsDir, relPath);
                if (node_fs_1.default.existsSync(jarPath) && node_fs_1.default.statSync(jarPath).mtimeMs > nativesDirMtime) {
                    nativesStale = true;
                    break;
                }
            }
        }
        catch {
            nativesStale = false;
        }
    }
    const needsInstall = !node_fs_1.default.existsSync(metaPath) ||
        !node_fs_1.default.existsSync(node_path_1.default.join((0, versions_1.getVersionsDir)(), versionId, `${versionId}.jar`)) ||
        !node_fs_1.default.existsSync(nativesDir) ||
        (node_fs_1.default.existsSync(nativesDir) && node_fs_1.default.readdirSync(nativesDir).length === 0) ||
        nativesStale;
    if (needsInstall) {
        (0, console_1.emitLog)('INFO', `Version ${versionId} needs setup, running installer...`);
        const result = await installVersion(versionId);
        if (!result.installed) {
            (0, console_1.emitLog)('ERROR', `Failed to install version ${versionId}`);
            return { success: false, error: 'Error al descargar la versión' };
        }
    }
    const settings = getSettings();
    const profile = {
        id: `direct-${versionId}`,
        name: versionId,
        version: versionId,
        modLoader: 'vanilla',
        gameDir: settings.gameDir || '',
        memory: settings.memory ?? 4,
        jvmArgs: [],
        resolution: settings.resolution ?? { width: 1366, height: 768 },
        mods: [],
        created: new Date().toISOString(),
    };
    setLastVersion(versionId);
    return launchWithProfile(profile);
}
function stopGame() {
    return new Promise((resolve) => {
        if (gameProcess) {
            gameProcess.kill();
            gameProcess = null;
            gameVersionId = null;
            onGameStateChanged?.(false, null);
            (0, console_1.emitLog)('INFO', 'Minecraft process stopped');
        }
        resolve();
    });
}
