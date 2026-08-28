"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.probe = probe;
exports.detectJava = detectJava;
exports.validateJavaPath = validateJavaPath;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_child_process_1 = require("node:child_process");
const console_1 = require("../console");
const COMMON_ROOTS = [
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft',
    'C:\\Program Files\\Amazon Corretto',
    'C:\\Program Files\\Zulu',
    'C:\\Program Files (x86)\\Java',
    '/usr/lib/jvm',
    '/opt/java',
    '/Library/Java/JavaVirtualMachines',
];
function javaExecutableName() {
    return process.platform === 'win32' ? 'java.exe' : 'java';
}
function candidatePaths(root) {
    if (!node_fs_1.default.existsSync(root))
        return [];
    const out = [];
    // root itself might be a dir containing a bin
    const binCandidate = node_path_1.default.join(root, 'bin', javaExecutableName());
    if (node_fs_1.default.existsSync(binCandidate)) {
        out.push(binCandidate);
        return out;
    }
    // walk one level of immediate subdirectories
    let entries = [];
    try {
        entries = node_fs_1.default.readdirSync(root);
    }
    catch {
        return out;
    }
    for (const entry of entries) {
        const nested = node_path_1.default.join(root, entry);
        const candidate = node_path_1.default.join(nested, 'bin', javaExecutableName());
        if (node_fs_1.default.existsSync(candidate)) {
            out.push(candidate);
        }
        else if (node_fs_1.default.existsSync(node_path_1.default.join(nested, javaExecutableName()))) {
            out.push(node_path_1.default.join(nested, javaExecutableName()));
        }
    }
    return out;
}
function probe(javaPath) {
    try {
        const result = (0, node_child_process_1.spawnSync)(javaPath, ['-version'], {
            encoding: 'utf-8',
            timeout: 8000,
            windowsHide: true,
        });
        const output = (result.stderr || result.stdout || '')
            .replace(/\r?\n/g, ' ')
            .trim();
        const match = output.match(/version\s+"?(?:1\.)?(\d+)/);
        if (match) {
            const major = parseInt(match[1], 10);
            return major;
        }
        return null;
    }
    catch {
        return null;
    }
}
function buildJavaInfo(found) {
    return {
        path: found.javaPath,
        version: found.version,
        detected: true,
    };
}
function detectJava() {
    (0, console_1.emitLog)('INFO', 'Detecting Java installations');
    const candidates = [];
    // JAVA_HOME
    if (process.env.JAVA_HOME && node_fs_1.default.existsSync(process.env.JAVA_HOME)) {
        const exe = node_path_1.default.join(process.env.JAVA_HOME, 'bin', javaExecutableName());
        if (node_fs_1.default.existsSync(exe))
            candidates.push(exe);
    }
    // Shell command 'java' on PATH
    candidates.push(javaExecutableName());
    for (const root of COMMON_ROOTS) {
        candidates.push(...candidatePaths(root));
    }
    const found = [];
    const seen = new Set();
    for (const candidate of candidates) {
        if (seen.has(candidate))
            continue;
        seen.add(candidate);
        const version = probe(candidate);
        if (version) {
            found.push({ javaPath: candidate, version });
            (0, console_1.emitLog)('INFO', `Java ${version} found: ${candidate}`);
        }
    }
    if (found.length === 0) {
        (0, console_1.emitLog)('WARNING', 'No Java installation detected');
        return null;
    }
    // Prefer newest
    found.sort((a, b) => b.version - a.version);
    return buildJavaInfo(found[0]);
}
function validateJavaPath(javaPath) {
    if (!node_fs_1.default.existsSync(javaPath)) {
        (0, console_1.emitLog)('ERROR', `Java path does not exist: ${javaPath}`);
        return false;
    }
    const version = probe(javaPath);
    if (!version) {
        (0, console_1.emitLog)('ERROR', `Not a valid Java executable: ${javaPath}`);
        return false;
    }
    (0, console_1.emitLog)('INFO', `Validated Java ${version} at ${javaPath}`);
    return true;
}
