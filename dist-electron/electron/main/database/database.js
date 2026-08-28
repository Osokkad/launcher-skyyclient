"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSettings = getSettings;
exports.setSettings = setSettings;
exports.getProfiles = getProfiles;
exports.saveProfile = saveProfile;
exports.deleteProfile = deleteProfile;
const node_path_1 = __importDefault(require("node:path"));
const electron_1 = require("electron");
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
let db = null;
function getDb() {
    if (!db) {
        const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient');
        require('node:fs').mkdirSync(dir, { recursive: true });
        db = new better_sqlite3_1.default(node_path_1.default.join(dir, 'skyy-client.db'));
        init(db);
    }
    return db;
}
function init(database) {
    database.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      version TEXT NOT NULL,
      mod_loader TEXT NOT NULL,
      mod_loader_version TEXT,
      game_dir TEXT,
      memory INTEGER DEFAULT 4,
      jvm_args TEXT,
      resolution TEXT,
      mods TEXT,
      java_path TEXT,
      created TEXT NOT NULL
    );
  `);
}
function getSettings() {
    const defaultSettings = {
        theme: 'sky',
        language: 'es',
        memory: 4,
        autoLogin: true,
        closeBehavior: 'minimize',
        resolution: { width: 1920, height: 1080 },
        gameDir: '',
    };
    const rows = getDb().prepare('SELECT key, value FROM settings').all();
    const settings = { ...defaultSettings };
    for (const row of rows) {
        try {
            const parsed = JSON.parse(row.value);
            settings[row.key] = parsed;
        }
        catch {
            /* ignore malformed values */
        }
    }
    return settings;
}
function setSettings(patch) {
    const db = getDb();
    const stmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    for (const [key, value] of Object.entries(patch)) {
        stmt.run(key, JSON.stringify(value));
    }
}
function getProfiles() {
    const rows = getDb()
        .prepare('SELECT * FROM profiles')
        .all();
    return rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        version: String(row.version),
        modLoader: String(row.mod_loader),
        modLoaderVersion: row.mod_loader_version ? String(row.mod_loader_version) : undefined,
        gameDir: row.game_dir ? String(row.game_dir) : '',
        memory: Number(row.memory),
        jvmArgs: row.jvm_args ? JSON.parse(String(row.jvm_args)) : [],
        resolution: row.resolution
            ? JSON.parse(String(row.resolution))
            : { width: 1920, height: 1080 },
        mods: row.mods ? JSON.parse(String(row.mods)) : [],
        javaPath: row.java_path ? String(row.java_path) : undefined,
        created: String(row.created),
    }));
}
function saveProfile(profile) {
    getDb()
        .prepare(`INSERT INTO profiles (id, name, version, mod_loader, mod_loader_version, game_dir, memory, jvm_args, resolution, mods, java_path, created)
       VALUES (@id, @name, @version, @modLoader, @modLoaderVersion, @gameDir, @memory, @jvmArgs, @resolution, @mods, @javaPath, @created)
       ON CONFLICT(id) DO UPDATE SET
         name = @name,
         version = @version,
         mod_loader = @modLoader,
         mod_loader_version = @modLoaderVersion,
         game_dir = @gameDir,
         memory = @memory,
         jvm_args = @jvmArgs,
         resolution = @resolution,
         mods = @mods,
         java_path = @javaPath`)
        .run({
        id: profile.id,
        name: profile.name,
        version: profile.version,
        modLoader: profile.modLoader,
        modLoaderVersion: profile.modLoaderVersion ?? null,
        gameDir: profile.gameDir,
        memory: profile.memory,
        jvmArgs: JSON.stringify(profile.jvmArgs),
        resolution: JSON.stringify(profile.resolution),
        mods: JSON.stringify(profile.mods),
        javaPath: profile.javaPath ?? null,
        created: profile.created,
    });
}
function deleteProfile(id) {
    getDb().prepare('DELETE FROM profiles WHERE id = ?').run(id);
}
