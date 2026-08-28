"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitLog = emitLog;
exports.subscribeToLogs = subscribeToLogs;
exports.getRecentLogs = getRecentLogs;
exports.clearLogBuffer = clearLogBuffer;
const listeners = new Set();
const buffer = [];
let idCounter = 0;
function emitLog(level, message) {
    const entry = {
        id: `log-${idCounter++}`,
        timestamp: Date.now(),
        level,
        message,
    };
    buffer.push(entry);
    if (buffer.length > 500)
        buffer.shift();
    listeners.forEach((listener) => listener(entry));
    return entry;
}
function subscribeToLogs(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
function getRecentLogs(limit = 200) {
    return buffer.slice(-limit);
}
function clearLogBuffer() {
    buffer.length = 0;
}
