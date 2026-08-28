"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discordLogin = discordLogin;
const node_http_1 = __importDefault(require("node:http"));
const node_url_1 = require("node:url");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const electron_1 = require("electron");
const console_1 = require("../console");
// ============================================================
// DISCORD OAUTH2 CONFIGURATION
//
// Los secrets NO se ponen en el codigo fuente. Se cargan desde
// variables de entorno o desde un archivo `.env` local (que esta
// ignorado por git via .gitignore). Configuralas de esta forma:
//
// 1. Crear una Application en https://discord.com/developers/applications
// 2. Copiar Client ID y Client Secret a un archivo `.env`
//    (copia `.env.example` y completa los valores)
// 3. En OAuth2 → General → Redirects, agregar:
//    http://localhost:PORT/callback  (el puerto se asigna solo)
//
// IMPORTANTE: Si un secret ya quedo expuesto en un repo, debe
// REGENERARSE desde el Developer Portal. Nunca dejar secrets
// hardcodeados en el codigo.
// ============================================================
function loadEnv() {
    const candidates = [
        node_path_1.default.join(process.cwd(), '.env'),
        node_path_1.default.join(electron_1.app.getAppPath(), '.env'),
        node_path_1.default.join(electron_1.app.getPath('userData'), '.env'),
    ];
    for (const file of candidates) {
        try {
            if (!node_fs_1.default.existsSync(file))
                continue;
            const content = node_fs_1.default.readFileSync(file, 'utf-8');
            for (const rawLine of content.split(/\r?\n/)) {
                const line = rawLine.trim();
                if (!line || line.startsWith('#') || !line.includes('='))
                    continue;
                const idx = line.indexOf('=');
                const key = line.slice(0, idx).trim();
                let value = line.slice(idx + 1).trim();
                if ((value.startsWith('"') && value.endsWith('"')) ||
                    (value.startsWith("'") && value.endsWith("'"))) {
                    value = value.slice(1, -1);
                }
                if (!(key in process.env))
                    process.env[key] = value;
            }
            break;
        }
        catch {
            // ignorar archivos .env ilegibles
        }
    }
}
loadEnv();
const DISCORD_CLIENT_ID = process.env.SKYY_DISCORD_CLIENT_ID || '';
const DISCORD_CLIENT_SECRET = process.env.SKYY_DISCORD_CLIENT_SECRET || '';
const REDIRECT_PORT = 29347;
const SCOPE = 'identify';
const DISCORD_SERVER_INVITE = process.env.SKYY_DISCORD_SERVER_INVITE || 'https://discord.com/invite/u2KXcKdQTR';
function getStoredAccount() {
    try {
        const fs = require('node:fs');
        const path = require('node:path');
        const filePath = path.join(electron_1.app.getPath('appData'), '.skyyclient', 'skyy-auth.json');
        if (!fs.existsSync(filePath))
            return null;
        return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
    catch {
        return null;
    }
}
function storeAccount(account) {
    const fs = require('node:fs');
    const path = require('node:path');
    const dir = path.join(electron_1.app.getPath('appData'), '.skyyclient');
    fs.mkdirSync(dir, { recursive: true });
    const filePath = path.join(dir, 'skyy-auth.json');
    fs.writeFileSync(filePath, JSON.stringify(account, null, 2), 'utf-8');
}
async function exchangeCode(code, redirectUri) {
    const params = new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
    });
    const res = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Discord token exchange failed: ${res.status} ${text}`);
    }
    return (await res.json());
}
async function fetchDiscordUser(accessToken) {
    const res = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok)
        throw new Error(`Discord user fetch failed: ${res.status}`);
    return (await res.json());
}
function avatarUrl(userId, avatarHash) {
    const ext = avatarHash.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=128`;
}
async function discordLogin() {
    // Abre el servidor de Discord de la comunidad siempre
    if (DISCORD_SERVER_INVITE) {
        await electron_1.shell.openExternal(DISCORD_SERVER_INVITE);
    }
    if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET) {
        (0, console_1.emitLog)('WARNING', 'Discord OAuth no configurado. Configura SKYY_DISCORD_CLIENT_ID y SKYY_DISCORD_CLIENT_SECRET.');
        return null;
    }
    try {
        (0, console_1.emitLog)('INFO', 'Iniciando login con Discord');
        // Start a temporary server to catch the callback
        const { port, server, waitForCode } = await startCallbackServer();
        const redirectUri = `http://localhost:${port}/callback`;
        const authUrl = `https://discord.com/api/oauth2/authorize?` +
            new URLSearchParams({
                client_id: DISCORD_CLIENT_ID,
                redirect_uri: redirectUri,
                response_type: 'code',
                scope: SCOPE,
            }).toString();
        // Abrir en el navegador del sistema (mas confiable que ventana embebida)
        await electron_1.shell.openExternal(authUrl);
        // Esperar a que el servidor local reciba el callback
        const code = await waitForCode;
        server.close();
        if (!code) {
            (0, console_1.emitLog)('WARNING', 'Discord login cancelado o sin codigo');
            return null;
        }
        (0, console_1.emitLog)('INFO', 'Intercambiando codigo de Discord por token');
        const tokenResponse = await exchangeCode(code, redirectUri);
        const discordUser = await fetchDiscordUser(tokenResponse.access_token);
        const account = {
            username: discordUser.global_name || discordUser.username,
            uuid: `discord-${discordUser.id}`,
            accessToken: tokenResponse.access_token,
            avatar: discordUser.avatar ? avatarUrl(discordUser.id, discordUser.avatar) : undefined,
            expiresAt: Date.now() + tokenResponse.expires_in * 1000,
        };
        storeAccount(account);
        (0, console_1.emitLog)('INFO', `Discord login exitoso: ${account.username}`);
        // Abrir link de invitacion al servidor de Discord
        if (DISCORD_SERVER_INVITE) {
            (0, console_1.emitLog)('INFO', `Abriendo invitacion al servidor: ${DISCORD_SERVER_INVITE}`);
            await electron_1.shell.openExternal(DISCORD_SERVER_INVITE);
        }
        return account;
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Discord login failed: ${error instanceof Error ? error.message : String(error)}`);
        return null;
    }
}
function startCallbackServer() {
    return new Promise((resolve) => {
        let codeResolver;
        const codePromise = new Promise((res) => {
            codeResolver = res;
        });
        const server = node_http_1.default.createServer((req, res) => {
            const url = new node_url_1.URL(req.url || '/', `http://localhost`);
            if (url.pathname === '/callback') {
                const code = url.searchParams.get('code');
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end('<html><body><h2 style="font-family:sans-serif">Sesion iniciada correctamente. Ya puedes cerrar esta ventana.</h2></body></html>');
                codeResolver(code);
            }
            else {
                res.writeHead(404);
                res.end('Not found');
            }
        });
        server.listen(REDIRECT_PORT, '127.0.0.1', () => {
            const addr = server.address();
            const port = typeof addr === 'object' && addr ? addr.port : REDIRECT_PORT;
            resolve({ port, server, waitForCode: codePromise });
        });
    });
}
