import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const NEWS_FEEDS = Object.freeze({
    coindesk: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
    cointelegraph: 'https://cointelegraph.com/rss',
    cryptoslate: 'https://cryptoslate.com/feed/'
});
const STORAGE_KEYS = new Set(['app_config', 'app_ui', 'signals', 'weights', 'forecasts', 'learning']);
const UI_FIELDS = new Set([
    'activeTabs', 'chartSettings', 'autoSignalEnabled', 'alertsEnabled',
    'strategy', 'timeFrame', 'dashboardVisibility'
]);

class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const sendJson = (response, status, body) => {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    response.end(JSON.stringify(body));
};

const readJson = async (request) => {
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) throw new ApiError(413, 'Request body is too large');
        chunks.push(chunk);
    }
    if (size === 0) return {};
    try {
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        throw new ApiError(400, 'Invalid JSON body');
    }
};

const readJsonObject = async (request) => {
    const body = await readJson(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ApiError(400, 'A JSON object is required');
    }
    return body;
};

const normalizeUsername = (value) => value.normalize('NFKC').trim().replace(/\s+/gu, ' ');

const validUsername = (value) =>
    typeof value === 'string' && /^[\p{L}\p{N}][\p{L}\p{M}\p{N}._ @+-]{2,31}$/u.test(normalizeUsername(value));

const validPassword = (value) =>
    typeof value === 'string' && value.length >= 8 && value.length <= 256;

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const publicUser = (row) => ({
    username: row.username,
    role: row.role,
    userId: row.id
});

const fetchVixIndex = async (fetchImpl) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let payload;
    try {
        const response = await fetchImpl(
            'https://query1.finance.yahoo.com/v8/finance/chart/%5EVIX?range=5d&interval=1d',
            {
                signal: controller.signal,
                headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
            }
        );
        if (!response.ok) throw new ApiError(502, `VIX provider returned HTTP ${response.status}`);
        payload = await response.json();
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(502, 'VIX data provider is unreachable');
    } finally {
        clearTimeout(timeout);
    }

    const result = payload?.chart?.result?.[0];
    const meta = result?.meta;
    const closes = result?.indicators?.quote?.[0]?.close;
    const timestamps = result?.timestamp;
    let value = Number(meta?.regularMarketPrice);
    let updatedAt = Number(meta?.regularMarketTime) * 1000;

    if (!Number.isFinite(value) || value <= 0) {
        let latestIndex = Array.isArray(closes) ? closes.length - 1 : -1;
        while (latestIndex >= 0 && (!Number.isFinite(Number(closes[latestIndex])) || Number(closes[latestIndex]) <= 0)) {
            latestIndex--;
        }
        value = Number(closes?.[latestIndex]);
        updatedAt = Number(timestamps?.[latestIndex]) * 1000;
    }
    if (!Number.isFinite(updatedAt) || updatedAt <= 0) {
        let latestTimestamp = Array.isArray(timestamps) ? timestamps.length - 1 : -1;
        while (latestTimestamp >= 0 && (!Number.isFinite(Number(timestamps[latestTimestamp])) || Number(timestamps[latestTimestamp]) <= 0)) {
            latestTimestamp--;
        }
        updatedAt = Number(timestamps?.[latestTimestamp]) * 1000;
    }
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(updatedAt) || updatedAt <= 0) {
        throw new ApiError(502, 'VIX provider returned invalid data');
    }

    return { value, updatedAt };
};

const fetchEconomicCalendar = async (fetchImpl) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let payload;
    try {
        const response = await fetchImpl(
            'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
            {
                signal: controller.signal,
                headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
            }
        );
        if (!response.ok) throw new ApiError(502, `Economic calendar provider returned HTTP ${response.status}`);
        payload = await response.json();
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(502, 'Economic calendar data provider is unreachable');
    } finally {
        clearTimeout(timeout);
    }
    if (!Array.isArray(payload)) {
        throw new ApiError(502, 'Economic calendar provider returned invalid data');
    }
    return payload;
};

const fetchNewsFeed = async (fetchImpl, provider) => {
    const feedUrl = NEWS_FEEDS[provider];
    if (!feedUrl) throw new ApiError(400, 'Unsupported news provider');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetchImpl(feedUrl, {
            signal: controller.signal,
            redirect: 'error',
            headers: {
                Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
                'User-Agent': 'CryptoSignalPro/1.0'
            }
        });
        if (!response.ok) throw new ApiError(502, `News provider ${provider} returned HTTP ${response.status}`);
        const xml = await response.text();
        if (xml.length > 2_000_000 || !/<(?:rss|feed)\b/i.test(xml)) {
            throw new ApiError(502, `News provider ${provider} returned invalid feed data`);
        }
        return { provider, xml };
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(502, `News provider ${provider} is unreachable`);
    } finally {
        clearTimeout(timeout);
    }
};

const fetchKucoinMarketResource = async (fetchImpl, resource, symbol) => {
    if (!/^[A-Z0-9]{1,20}-[A-Z0-9]{1,12}$/.test(symbol)) {
        throw new ApiError(400, 'Invalid KuCoin market symbol');
    }
    const endpoint = resource === 'orderbook'
        ? `/api/v3/market/orderbook/level2_20?symbol=${encodeURIComponent(symbol)}`
        : `/api/v1/market/histories?symbol=${encodeURIComponent(symbol)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let payload;
    try {
        const response = await fetchImpl(`https://api.kucoin.com${endpoint}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
        });
        if (!response.ok) throw new ApiError(502, `KuCoin ${resource} provider returned HTTP ${response.status}`);
        payload = await response.json();
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(502, `KuCoin ${resource} data provider is unreachable`);
    } finally {
        clearTimeout(timeout);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new ApiError(502, `KuCoin ${resource} provider returned invalid data`);
    }
    return payload;
};

export const createLocalDatabase = (databasePath) => {
    const database = new DatabaseSync(databasePath);
    database.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS app_storage (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            storage_key TEXT NOT NULL,
            storage_value TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, storage_key)
        );
        CREATE TABLE IF NOT EXISTS background_monitor_state (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            market_status TEXT NOT NULL DEFAULT 'waiting',
            market_provider TEXT,
            market_updated_at INTEGER,
            scan_status TEXT NOT NULL DEFAULT 'waiting',
            last_scan_at INTEGER,
            last_error TEXT,
            candidates_json TEXT NOT NULL DEFAULT '[]'
        );
        CREATE TABLE IF NOT EXISTS background_price_alert_state (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            symbol TEXT NOT NULL,
            last_change REAL NOT NULL,
            was_above_threshold INTEGER NOT NULL,
            pending_change REAL,
            pending_direction TEXT,
            last_attempt_at INTEGER,
            last_alert_at INTEGER,
            PRIMARY KEY (user_id, symbol)
        );
    `);
    return database;
};

export const createLocalApi = (database, fetchImpl = fetch) => {
    const getUserFromRequest = (request) => {
        const token = /^Bearer ([A-Za-z0-9_-]+)$/.exec(request.headers.authorization ?? '')?.[1];
        if (!token) return null;
        const row = database.prepare(`
            SELECT users.id, users.username, users.role
            FROM sessions JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ? AND sessions.expires_at > ?
        `).get(hashToken(token), Date.now());
        return row ? { ...publicUser(row), token } : null;
    };

    const createSession = (userId) => {
        const token = randomBytes(32).toString('base64url');
        database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
            .run(hashToken(token), userId, Date.now() + SESSION_TTL_MS);
        return token;
    };

    const createUser = (username, password, role) => {
        if (!validUsername(username)) {
            throw new ApiError(400, 'نام کاربری باید ۳ تا ۳۲ نویسه باشد و می‌تواند شامل حروف، اعداد، فاصله و نشانه‌های ایمیل باشد');
        }
        if (!validPassword(password)) throw new ApiError(400, 'Password must be between 8 and 256 characters');
        const normalized = normalizeUsername(username);
        const salt = randomBytes(16).toString('hex');
        const passwordHash = scryptSync(password, salt, 64).toString('hex');
        try {
            const result = database.prepare(`
                INSERT INTO users (username, password_salt, password_hash, role)
                VALUES (?, ?, ?, ?)
            `).run(normalized, salt, passwordHash, role);
            return Number(result.lastInsertRowid);
        } catch (error) {
            if (error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') throw new ApiError(409, 'Username already exists');
            throw error;
        }
    };

    return async (request, response) => {
        try {
            const url = new URL(request.url, 'http://localhost');
            const path = url.pathname;
            const requestedMethod = request.method ?? 'GET';
            const methodOverride = request.headers['x-http-method-override'];
            const method = requestedMethod === 'POST' &&
                (methodOverride === 'PUT' || methodOverride === 'PATCH')
                ? methodOverride
                : requestedMethod;

            if (path === '/api/health' && method === 'GET') {
                sendJson(response, 200, { success: true, storage: 'SQLite' });
                return;
            }

            if (path === '/api/auth/setup-status' && method === 'GET') {
                const userCount = database.prepare('SELECT COUNT(*) AS count FROM users').get().count;
                sendJson(response, 200, { setupRequired: userCount === 0 });
                return;
            }

            if (path === '/api/auth/setup' && method === 'POST') {
                const body = await readJsonObject(request);
                database.exec('BEGIN IMMEDIATE');
                try {
                    if (database.prepare('SELECT COUNT(*) AS count FROM users').get().count !== 0) {
                        throw new ApiError(409, 'Initial setup has already been completed');
                    }
                    const userId = createUser(body.username, body.password, 'admin');
                    database.exec('COMMIT');
                    const token = createSession(userId);
                    sendJson(response, 201, {
                        success: true,
                        user: { username: normalizeUsername(body.username), role: 'admin', userId, token }
                    });
                } catch (error) {
                    database.exec('ROLLBACK');
                    throw error;
                }
                return;
            }

            if (path === '/api/market/vix' && method === 'GET') {
                const data = await fetchVixIndex(fetchImpl);
                sendJson(response, 200, { success: true, data });
                return;
            }

            if (path === '/api/market/economic-calendar' && method === 'GET') {
                const data = await fetchEconomicCalendar(fetchImpl);
                sendJson(response, 200, { success: true, data });
                return;
            }

            if (path === '/api/market/news' && method === 'GET') {
                const provider = url.searchParams.get('provider') ?? '';
                const data = await fetchNewsFeed(fetchImpl, provider);
                sendJson(response, 200, { success: true, data });
                return;
            }

            const kucoinResource = path === '/api/market/kucoin/orderbook'
                ? 'orderbook'
                : path === '/api/market/kucoin/trades'
                    ? 'trades'
                    : null;
            if (kucoinResource && method === 'GET') {
                const symbol = url.searchParams.get('symbol') ?? '';
                const data = await fetchKucoinMarketResource(fetchImpl, kucoinResource, symbol);
                sendJson(response, 200, { success: true, data });
                return;
            }

            if (path === '/api/auth/login' && method === 'POST') {
                const body = await readJsonObject(request);
                const username = typeof body.username === 'string' ? normalizeUsername(body.username) : '';
                const user = username
                    ? database.prepare('SELECT * FROM users WHERE username = ?').get(username)
                    : null;
                const candidate = user && typeof body.password === 'string' && body.password.length <= 256
                    ? scryptSync(body.password, user.password_salt, 64)
                    : Buffer.alloc(64);
                const stored = user ? Buffer.from(user.password_hash, 'hex') : Buffer.alloc(64);
                if (!user || candidate.length !== stored.length || !timingSafeEqual(candidate, stored)) {
                    throw new ApiError(401, 'Invalid username or password');
                }
                database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
                const token = createSession(user.id);
                sendJson(response, 200, { success: true, user: { ...publicUser(user), token } });
                return;
            }

            const currentUser = getUserFromRequest(request);
            if (path === '/api/monitor/status' && method === 'GET') {
                if (!currentUser) throw new ApiError(401, 'Authentication required');
                const row = database.prepare(`
                    SELECT market_status, market_provider, market_updated_at,
                           scan_status, last_scan_at, last_error, candidates_json
                    FROM background_monitor_state WHERE user_id = ?
                `).get(currentUser.userId);
                sendJson(response, 200, {
                    success: true,
                    data: row ? {
                        marketStatus: row.market_status,
                        marketProvider: row.market_provider,
                        marketUpdatedAt: row.market_updated_at,
                        scanStatus: row.scan_status,
                        lastScanAt: row.last_scan_at,
                        lastError: row.last_error,
                        candidates: JSON.parse(row.candidates_json)
                    } : null
                });
                return;
            }

            if (path.startsWith('/api/auth/') && path !== '/api/auth/login' && path !== '/api/auth/setup' && path !== '/api/auth/setup-status') {
                if (!currentUser) throw new ApiError(401, 'Authentication required');
                if (path === '/api/auth/session' && method === 'GET') {
                    sendJson(response, 200, { success: true, user: publicUser(currentUser) });
                    return;
                }
                if (path === '/api/auth/logout' && method === 'POST') {
                    database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(currentUser.token));
                    sendJson(response, 200, { success: true });
                    return;
                }
            }

            if (path === '/api/admin/users' && method === 'POST') {
                if (!currentUser || currentUser.role !== 'admin') throw new ApiError(403, 'Administrator access required');
                const body = await readJsonObject(request);
                const userId = createUser(body.username, body.password, 'user');
                sendJson(response, 201, { success: true, userId });
                return;
            }

            if (path === '/api/admin/password' && method === 'POST') {
                if (!currentUser) throw new ApiError(401, 'Authentication required');
                const body = await readJsonObject(request);
                const targetUsername = typeof body.target_username === 'string'
                    ? normalizeUsername(body.target_username)
                    : '';
                if (currentUser.role !== 'admin' && targetUsername !== currentUser.username) {
                    throw new ApiError(403, 'Administrator access required');
                }
                if (!validPassword(body.new_password)) throw new ApiError(400, 'Password must be between 8 and 256 characters');
                const target = database.prepare('SELECT id FROM users WHERE username = ?').get(targetUsername);
                if (!target) throw new ApiError(404, 'User not found');
                const salt = randomBytes(16).toString('hex');
                const passwordHash = scryptSync(body.new_password, salt, 64).toString('hex');
                database.prepare('UPDATE users SET password_salt = ?, password_hash = ? WHERE id = ?')
                    .run(salt, passwordHash, target.id);
                database.prepare('DELETE FROM sessions WHERE user_id = ?').run(target.id);
                sendJson(response, 200, { success: true });
                return;
            }

            if (path.startsWith('/api/storage/')) {
                if (!currentUser) throw new ApiError(401, 'Authentication required');
                let key;
                try {
                    key = decodeURIComponent(path.slice('/api/storage/'.length));
                } catch {
                    throw new ApiError(400, 'Invalid storage key');
                }
                if (!STORAGE_KEYS.has(key)) throw new ApiError(404, 'Storage key not found');

                if (method === 'GET') {
                    const row = database.prepare(`
                        SELECT storage_value FROM app_storage WHERE user_id = ? AND storage_key = ?
                    `).get(currentUser.userId, key);
                    sendJson(response, 200, {
                        success: true,
                        data: row ? JSON.parse(row.storage_value) : null
                    });
                    return;
                }

                if (method === 'PUT') {
                    const body = await readJsonObject(request);
                    const value = JSON.stringify(body.value);
                    if (value === undefined) throw new ApiError(400, 'A JSON value is required');
                    database.prepare(`
                        INSERT INTO app_storage (user_id, storage_key, storage_value)
                        VALUES (?, ?, ?)
                        ON CONFLICT(user_id, storage_key)
                        DO UPDATE SET storage_value = excluded.storage_value, updated_at = CURRENT_TIMESTAMP
                    `).run(currentUser.userId, key, value);
                    sendJson(response, 200, { success: true });
                    return;
                }

                if (method === 'PATCH' && key === 'app_ui') {
                    const body = await readJsonObject(request);
                    if (!UI_FIELDS.has(body.field)) throw new ApiError(400, 'Invalid UI state field');
                    const row = database.prepare(`
                        SELECT storage_value FROM app_storage WHERE user_id = ? AND storage_key = ?
                    `).get(currentUser.userId, key);
                    const current = row ? JSON.parse(row.storage_value) : {};
                    current[body.field] = body.value;
                    database.prepare(`
                        INSERT INTO app_storage (user_id, storage_key, storage_value)
                        VALUES (?, ?, ?)
                        ON CONFLICT(user_id, storage_key)
                        DO UPDATE SET storage_value = excluded.storage_value, updated_at = CURRENT_TIMESTAMP
                    `).run(currentUser.userId, key, JSON.stringify(current));
                    sendJson(response, 200, { success: true });
                    return;
                }

                throw new ApiError(405, 'Method not allowed');
            }

            throw new ApiError(404, 'Route not found');
        } catch (error) {
            if (response.headersSent) {
                response.destroy();
                return;
            }
            if (error instanceof ApiError) {
                sendJson(response, error.status, { success: false, error: error.message, message: error.message });
                return;
            }
            console.error('Local API request failed:', error);
            sendJson(response, 500, { success: false, error: 'Local server error', message: 'Local server error' });
        }
    };
};
