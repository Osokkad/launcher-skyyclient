"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStoredAccount = getStoredAccount;
exports.logoutAccount = logoutAccount;
exports.microsoftLogin = microsoftLogin;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const electron_1 = require("electron");
const console_1 = require("../console");
// Note: In production this is a public client ID for a native application.
// Replace with your own Azure app registration (Native / Mobile app).
const CLIENT_ID = process.env.SKYY_MICROSOFT_CLIENT_ID || '';
const REDIRECT_URI = 'https://login.microsoftonline.com/common/oauth2/nativeclient';
const TOKEN_FILE = 'skyy-auth.json';
function getAuthFilePath() {
    const dir = node_path_1.default.join(electron_1.app.getPath('appData'), '.skyyclient');
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    return node_path_1.default.join(dir, TOKEN_FILE);
}
async function getStoredAccount() {
    try {
        const file = getAuthFilePath();
        if (!node_fs_1.default.existsSync(file))
            return null;
        const raw = node_fs_1.default.readFileSync(file, 'utf-8');
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
async function storeAccount(account) {
    node_fs_1.default.writeFileSync(getAuthFilePath(), JSON.stringify(account, null, 2), 'utf-8');
}
async function logoutAccount() {
    try {
        if (node_fs_1.default.existsSync(getAuthFilePath())) {
            node_fs_1.default.rmSync(getAuthFilePath(), { force: true });
        }
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Failed to logout: ${error instanceof Error ? error.message : String(error)}`);
    }
}
async function exchangeCodeForToken(authCode) {
    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        code: authCode,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
        scope: 'XboxLive.signin offline_access',
    });
    const res = await fetch('https://login.microsoftonline.com/consumers/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
    });
    if (!res.ok) {
        throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
    }
    return (await res.json());
}
async function xboxLiveAuthenticate(accessToken) {
    const body = JSON.stringify({
        Properties: {
            AuthMethod: 'RPS',
            SiteName: 'user.auth.xboxlive.com',
            RpsTicket: `d=${accessToken}`,
        },
        RelyingParty: 'http://auth.xboxlive.com',
        TokenType: 'JWT',
    });
    const res = await fetch('https://user.auth.xboxlive.com/user/authenticate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body,
    });
    if (!res.ok)
        throw new Error(`XBL authentication failed: ${res.status}`);
    return (await res.json());
}
async function xstsAuthenticate(xboxToken) {
    const body = JSON.stringify({
        Properties: { SandboxId: 'RETAIL', UserTokens: [xboxToken] },
        RelyingParty: 'rp://api.minecraftservices.com/',
        TokenType: 'JWT',
    });
    const res = await fetch('https://xsts.auth.xboxlive.com/xsts/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body,
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`XSTS authentication failed: ${res.status} ${text}`);
    }
    return (await res.json());
}
async function minecraftAuthenticate(userHash, xstsToken) {
    const body = JSON.stringify({ identityToken: `XBL3.0 x=${userHash};${xstsToken}` });
    const res = await fetch('https://api.minecraftservices.com/authentication/login_with_xbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body,
    });
    if (!res.ok)
        throw new Error(`Minecraft auth failed: ${res.status}`);
    return (await res.json());
}
async function getMinecraftProfile(accessToken) {
    const res = await fetch('https://api.minecraftservices.com/minecraft/profile', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok)
        throw new Error(`Profile fetch failed: ${res.status}`);
    return (await res.json());
}
async function microsoftLogin() {
    if (!CLIENT_ID) {
        (0, console_1.emitLog)('ERROR', 'Microsoft OAuth no está configurado. No se puede iniciar sesión real de Minecraft (se necesita un Client ID de Azure).');
        return null;
    }
    try {
        (0, console_1.emitLog)('INFO', 'Starting Microsoft OAuth flow');
        const authWindow = new electron_1.BrowserWindow({
            width: 520,
            height: 690,
            title: 'SKYY CLIENT - Microsoft Login',
            webPreferences: {
                contextIsolation: true,
                nodeIntegration: false,
            },
        });
        const authUrl = `https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize?` +
            new URLSearchParams({
                client_id: CLIENT_ID,
                response_type: 'code',
                redirect_uri: REDIRECT_URI,
                response_mode: 'query',
                scope: 'XboxLive.signin offline_access',
            }).toString();
        const code = await new Promise((resolve) => {
            const handle = async (url) => {
                try {
                    const parsed = new URL(url);
                    if (parsed.hostname === 'login.microsoftonline.com')
                        return;
                    if (url.startsWith(REDIRECT_URI)) {
                        const authCode = parsed.searchParams.get('code');
                        if (!authCode) {
                            (0, console_1.emitLog)('ERROR', 'OAuth callback missing code');
                            resolve(null);
                        }
                        else {
                            resolve(authCode);
                        }
                        authWindow.close();
                    }
                }
                catch {
                    /* ignore */
                }
            };
            authWindow.webContents.on('will-redirect', (_event, url) => handle(url));
            // Also listen for any navigation matching the redirect
            authWindow.webContents.on('will-navigate', (_event, url) => handle(url));
            authWindow.on('closed', () => {
                resolve(null);
            });
            void authWindow.loadURL(authUrl);
        });
        if (!code) {
            (0, console_1.emitLog)('WARNING', 'Microsoft login cancelled');
            return null;
        }
        (0, console_1.emitLog)('INFO', 'Exchanging authorization code for token');
        // Clear session cookies that could interfere
        await electron_1.session.defaultSession.clearStorageData({ storages: ['cookies'] });
        const tokenResponse = await exchangeCodeForToken(code);
        const xbl = await xboxLiveAuthenticate(tokenResponse.access_token);
        const userHash = xbl.DisplayClaims.xui[0].uhs;
        const xsts = await xstsAuthenticate(xbl.Token);
        const mc = await minecraftAuthenticate(userHash, xsts.Token);
        const profile = await getMinecraftProfile(mc.access_token);
        const account = {
            username: profile.name,
            uuid: profile.id,
            accessToken: mc.access_token,
            refreshToken: tokenResponse.refresh_token,
            expiresAt: Date.now() + mc.expires_in * 1000,
        };
        await storeAccount(account);
        (0, console_1.emitLog)('INFO', `Logged in as ${profile.name} (${profile.id})`);
        return account;
    }
    catch (error) {
        (0, console_1.emitLog)('ERROR', `Microsoft login failed: ${error instanceof Error ? error.message : String(error)}`);
        return null;
    }
}
