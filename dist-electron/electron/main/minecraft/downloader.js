"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToTasks = subscribeToTasks;
exports.getTasks = getTasks;
exports.cancelTask = cancelTask;
exports.pauseTask = pauseTask;
exports.downloadFile = downloadFile;
exports.download = downloadFile;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const console_1 = require("../console");
const tasks = new Map();
const abortControllers = new Map();
const listeners = new Set();
function subscribeToTasks(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
function notify(task) {
    listeners.forEach((listener) => listener(task));
}
function createTask(id, name, category) {
    const task = {
        id,
        name,
        current: 0,
        total: 1,
        status: 'queued',
        speed: 0,
        category,
    };
    tasks.set(id, task);
    notify(task);
    return task;
}
function getTasks() {
    return Array.from(tasks.values());
}
function cancelTask(id) {
    const controller = abortControllers.get(id);
    if (controller) {
        controller.abort();
        abortControllers.delete(id);
    }
    const task = tasks.get(id);
    if (task) {
        task.status = 'cancelled';
        notify(task);
    }
}
function pauseTask(id) {
    const controller = abortControllers.get(id);
    if (controller)
        controller.abort();
    const task = tasks.get(id);
    if (task)
        task.status = 'paused';
}
async function downloadFile(url, destPath, options) {
    const { taskId, name, category } = options;
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(destPath), { recursive: true });
    if (abortControllers.has(taskId)) {
        // Reuse the existing task if it exists
    }
    const existTask = tasks.get(taskId);
    let task;
    if (existTask && existTask.status === 'downloading') {
        task = existTask;
    }
    else {
        task = createTask(taskId, name, category);
    }
    const controller = new AbortController();
    abortControllers.set(taskId, controller);
    try {
        task.status = 'downloading';
        task.current = 0;
        task.total = options.expectedSize ?? 0;
        notify(task);
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { 'user-agent': 'skyy-client/1.0' },
        });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} for ${url}`);
        }
        if (!res.body) {
            throw new Error('Response body is empty');
        }
        const total = options.expectedSize ?? Number(res.headers.get('content-length') ?? 0);
        task.total = total;
        const reader = res.body.getReader();
        const fileStream = node_fs_1.default.createWriteStream(destPath);
        let received = 0;
        let lastChunkTime = Date.now();
        let lastChunkBytes = 0;
        // eslint-disable-next-line no-constant-condition
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            received += value.byteLength;
            if (!fileStream.write(Buffer.from(value))) {
                await new Promise((resolve) => {
                    fileStream.once('drain', resolve);
                });
                task.current = received;
                task.total = total;
                notify(task);
                options.onProgress?.(received, total);
            }
            const now = Date.now();
            if (now - lastChunkTime >= 500) {
                const dt = (now - lastChunkTime) / 1000;
                task.speed = (received - lastChunkBytes) / dt;
                task.current = received;
                task.total = total;
                lastChunkTime = now;
                lastChunkBytes = received;
                notify(task);
                options.onProgress?.(received, total);
            }
        }
        task.current = received;
        task.total = total;
        task.speed = 0;
        // Await the stream flushing to disk before the caller reads the file.
        await new Promise((resolve, reject) => {
            fileStream.once('finish', resolve);
            fileStream.once('error', reject);
            fileStream.end();
        });
        task.status = 'completed';
        abortControllers.delete(taskId);
        notify(task);
    }
    catch (error) {
        if (controller.signal.aborted) {
            task.status = task.status === 'paused' ? 'paused' : 'cancelled';
        }
        else {
            task.status = 'error';
            (0, console_1.emitLog)('ERROR', `Download failed for ${name}: ${error instanceof Error ? error.message : String(error)}`);
        }
        notify(task);
        abortControllers.delete(taskId);
        throw error;
    }
}
