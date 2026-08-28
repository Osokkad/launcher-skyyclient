"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentOs = currentOs;
exports.currentArch = currentArch;
exports.evalRules = evalRules;
exports.nativeClassifier = nativeClassifier;
function currentOs() {
    if (process.platform === 'win32')
        return 'windows';
    if (process.platform === 'darwin')
        return 'osx';
    return 'linux';
}
function currentArch() {
    return process.arch === 'arm64' ? 'arm64' : 'x86';
}
/**
 * Evaluate the rules array from a library/argument entry.
 * - If no rules, default = allow.
 * - For each rule, check os AND features conditions.
 * - Features rule: all listed features must be true in the provided features map.
 * - Return true only if the final accumulated result is "allow".
 */
function evalRules(rules, features) {
    if (!rules || rules.length === 0)
        return true;
    const os = currentOs();
    const arch = currentArch();
    let allowed = false;
    for (const rule of rules) {
        const action = rule.action === 'disallow' ? 'disallow' : 'allow';
        let matches = true;
        // Check OS conditions
        if (rule.os) {
            if (rule.os.name && rule.os.name !== os)
                matches = false;
            if (rule.os.arch && rule.os.arch !== arch)
                matches = false;
            if (rule.os.version && rule.os.version === 'windows_11' && os !== 'windows')
                matches = false;
        }
        // Check features conditions — all listed features must be true
        if (matches && rule.features) {
            for (const [key, required] of Object.entries(rule.features)) {
                if ((features?.[key] ?? false) !== required) {
                    matches = false;
                    break;
                }
            }
        }
        if (matches) {
            if (action === 'disallow')
                return false;
            allowed = true;
        }
    }
    return allowed;
}
/** Which natives classifier matches this OS from a `natives` map. */
function nativeClassifier(natives) {
    if (!natives)
        return null;
    return natives[currentOs()] ?? null;
}
