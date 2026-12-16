import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { afterEach, beforeEach, test } from 'node:test';
import { createLocalApi, createLocalDatabase } from '../server/localApi.mjs';

let database;
let server;
let baseUrl;
let upstreamFetch;

beforeEach(async () => {
    database = createLocalDatabase(':memory:');
    upstreamFetch = (...args) => globalThis.fetch(...args);
    const handleApi = createLocalApi(database, (...args) => upstreamFetch(...args));
    server = createServer((request, response) => void handleApi(request, response));
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    database.close();
});

const request = async (path, { token, ...options } = {}) => {
    const headers = new Headers(options.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
    return { response, body: await response.json() };
};

const json = (method, body) => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
});

test('serves VIX data through the local API to avoid browser CORS restrictions', async () => {
    upstreamFetch = async (url) => {
        assert.equal(
            url,
            'https://query1.finance.yahoo.com/v8/finance/chart/%5EVIX?range=5d&interval=1d'
        );
        return Response.json({
            chart: {
                result: [{
                    meta: { regularMarketPrice: 22.69, regularMarketTime: 1796844331 }
                }]
            }
        });
    };

    const { response, body } = await request('/api/market/vix');
    assert.equal(response.status, 200);
    assert.deepEqual(body.data, { value: 22.69, updatedAt: 1796844331000 });
});

test('reports VIX provider failures instead of returning a fabricated value', async () => {
    upstreamFetch = async () => Response.json({}, { status: 503 });

    const { response, body } = await request('/api/market/vix');
    assert.equal(response.status, 502);
    assert.equal(body.error, 'VIX provider returned HTTP 503');
});

test('serves economic calendar events through a fixed same-origin API endpoint', async () => {
    const events = [{ date: '2026-12-09T15:00:00Z', country: 'USD', title: 'Inflation', impact: 'High' }];
    upstreamFetch = async url => {
        assert.equal(url, 'https://nfs.faireconomy.media/ff_calendar_thisweek.json');
        return Response.json(events);
    };

    const { response, body } = await request('/api/market/economic-calendar');
    assert.equal(response.status, 200);
    assert.deepEqual(body.data, events);
});

test('reports invalid economic calendar provider data explicitly', async () => {
    upstreamFetch = async () => Response.json({ data: [] });

    const { response, body } = await request('/api/market/economic-calendar');
    assert.equal(response.status, 502);
    assert.equal(body.error, 'Economic calendar provider returned invalid data');
});

test('reports economic calendar upstream HTTP failures without returning substitute events', async () => {
    upstreamFetch = async () => Response.json({}, { status: 503 });

    const { response, body } = await request('/api/market/economic-calendar');
    assert.equal(response.status, 502);
    assert.equal(body.error, 'Economic calendar provider returned HTTP 503');
});

test('serves RSS news only through fixed provider IDs', async () => {
    const xml = '<rss><channel><item><title>Bitcoin update</title></item></channel></rss>';
    upstreamFetch = async (url, options) => {
        assert.equal(url, 'https://www.coindesk.com/arc/outboundfeeds/rss/');
        assert.match(options.headers.Accept, /application\/rss\+xml/);
        return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml' } });
    };

    const result = await request('/api/market/news?provider=coindesk');
    assert.equal(result.response.status, 200);
    assert.deepEqual(result.body.data, { provider: 'coindesk', xml });

    const invalidProvider = await request('/api/market/news?provider=http://127.0.0.1');
    assert.equal(invalidProvider.response.status, 400);
    assert.equal(invalidProvider.body.error, 'Unsupported news provider');
});

test('proxies only the supported KuCoin public market resources with validated symbols', async () => {
    upstreamFetch = async url => {
        assert.equal(
            url,
            'https://api.kucoin.com/api/v3/market/orderbook/level2_20?symbol=BTC-USDT'
        );
        return Response.json({ code: '200000', data: { asks: [['101', '1']], bids: [['99', '2']] } });
    };

    const { response, body } = await request('/api/market/kucoin/orderbook?symbol=BTC-USDT');
    assert.equal(response.status, 200);
    assert.deepEqual(body.data, {
        code: '200000',
        data: { asks: [['101', '1']], bids: [['99', '2']] }
    });

    const invalidSymbol = await request('/api/market/kucoin/orderbook?symbol=BTC-USDT%26url%3Dhttp%3A%2F%2Flocalhost');
    assert.equal(invalidSymbol.response.status, 400);
    assert.equal(invalidSymbol.body.error, 'Invalid KuCoin market symbol');
});

test('requires a one-time initial admin setup and authenticates that account', async () => {
    const status = await request('/api/auth/setup-status');
    assert.equal(status.body.setupRequired, true);

    const setup = await request('/api/auth/setup', json('POST', {
        username: 'admin-one',
        password: 'secure passphrase'
    }));
    assert.equal(setup.response.status, 201);
    assert.equal(setup.body.user.role, 'admin');
    assert.equal(typeof setup.body.user.token, 'string');

    const completed = await request('/api/auth/setup-status');
    assert.equal(completed.body.setupRequired, false);

    const secondSetup = await request('/api/auth/setup', json('POST', {
        username: 'admin-two',
        password: 'another passphrase'
    }));
    assert.equal(secondSetup.response.status, 409);

    const session = await request('/api/auth/session', { token: setup.body.user.token });
    assert.equal(session.body.user.username, 'admin-one');

    const login = await request('/api/auth/login', json('POST', {
        username: 'admin-one',
        password: 'secure passphrase'
    }));
    assert.equal(login.response.status, 200);
    assert.equal(login.body.user.role, 'admin');
});

test('exposes persisted background monitor status only to its authenticated user', async () => {
    const setup = await request('/api/auth/setup', json('POST', {
        username: 'monitor-admin',
        password: 'secure passphrase'
    }));
    const userId = Number(database.prepare('SELECT id FROM users WHERE username = ?')
        .get('monitor-admin').id);
    database.prepare(`
        INSERT INTO background_monitor_state (
            user_id, market_status, market_provider, market_updated_at,
            scan_status, last_scan_at, candidates_json
        ) VALUES (?, 'live', 'coinmarketcap', 1800000000000, 'complete', 1799999990000, ?)
    `).run(userId, JSON.stringify([{ symbol: 'BTCUSDT', score: 55 }]));

    const unauthenticated = await request('/api/monitor/status');
    assert.equal(unauthenticated.response.status, 401);

    const authenticated = await request('/api/monitor/status', {
        token: setup.body.user.token
    });
    assert.equal(authenticated.response.status, 200);
    assert.deepEqual(authenticated.body.data, {
        marketStatus: 'live',
        marketProvider: 'coinmarketcap',
        marketUpdatedAt: 1800000000000,
        scanStatus: 'complete',
        lastScanAt: 1799999990000,
        lastError: null,
        candidates: [{ symbol: 'BTCUSDT', score: 55 }]
    });
});

test('accepts Persian usernames for setup and login', async () => {
    const setup = await request('/api/auth/setup', json('POST', {
        username: 'مدیر محلی',
        password: 'secure passphrase'
    }));
    assert.equal(setup.response.status, 201);
    assert.equal(setup.body.user.username, 'مدیر محلی');

    const login = await request('/api/auth/login', json('POST', {
        username: 'مدیر   محلی',
        password: 'secure passphrase'
    }));
    assert.equal(login.response.status, 200);
    assert.equal(login.body.user.username, 'مدیر محلی');
});

test('accepts an email address as the username', async () => {
    const setup = await request('/api/auth/setup', json('POST', {
        username: 'alirezalf@gmail.com',
        password: 'secure passphrase'
    }));
    assert.equal(setup.response.status, 201);
    assert.equal(setup.body.user.username, 'alirezalf@gmail.com');

    const login = await request('/api/auth/login', json('POST', {
        username: 'alirezalf@gmail.com',
        password: 'secure passphrase'
    }));
    assert.equal(login.response.status, 200);
});

test('requires authentication and scopes persisted app data by user', async () => {
    const unauthenticated = await request('/api/storage/app_config');
    assert.equal(unauthenticated.response.status, 401);

    const adminSetup = await request('/api/auth/setup', json('POST', {
        username: 'admin-one',
        password: 'secure passphrase'
    }));
    const adminToken = adminSetup.body.user.token;

    await request('/api/storage/app_config', {
        ...json('PUT', { value: { marker: 'admin-data' } }),
        token: adminToken
    });
    await request('/api/storage/app_ui', {
        ...json('PATCH', { field: 'activeTabs', value: ['BTC'] }),
        token: adminToken
    });
    await request('/api/storage/app_ui', {
        ...json('PATCH', {
            field: 'dashboardVisibility',
            value: { marketSidebar: false, mainContent: true }
        }),
        token: adminToken
    });

    const ui = await request('/api/storage/app_ui', { token: adminToken });
    assert.deepEqual(ui.body.data, {
        activeTabs: ['BTC'],
        dashboardVisibility: { marketSidebar: false, mainContent: true }
    });

    const createdUser = await request('/api/admin/users', {
        ...json('POST', { username: 'regular-user', password: 'user passphrase' }),
        token: adminToken
    });
    assert.equal(createdUser.response.status, 201);

    const userLogin = await request('/api/auth/login', json('POST', {
        username: 'regular-user',
        password: 'user passphrase'
    }));
    const userToken = userLogin.body.user.token;
    const isolatedData = await request('/api/storage/app_config', { token: userToken });
    assert.equal(isolatedData.body.data, null);

    const forbiddenAdminAction = await request('/api/admin/users', {
        ...json('POST', { username: 'another-user', password: 'user passphrase' }),
        token: userToken
    });
    assert.equal(forbiddenAdminAction.response.status, 403);
});

test('accepts POST method overrides for shared-host storage writes', async () => {
    const setup = await request('/api/auth/setup', json('POST', {
        username: 'admin-one',
        password: 'secure passphrase'
    }));
    const token = setup.body.user.token;
    await request('/api/storage/signals', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-HTTP-Method-Override': 'PUT'
        },
        body: JSON.stringify({ value: [{ id: 'signal-one' }] }),
        token
    });
    await request('/api/storage/app_ui', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-HTTP-Method-Override': 'PATCH'
        },
        body: JSON.stringify({ field: 'activeTabs', value: ['BTCUSDT'] }),
        token
    });

    assert.deepEqual((await request('/api/storage/signals', { token })).body.data, [{ id: 'signal-one' }]);
    assert.deepEqual((await request('/api/storage/app_ui', { token })).body.data, { activeTabs: ['BTCUSDT'] });
});

test('stores forecasts and internal learning data in authenticated local SQLite storage', async () => {
    const setup = await request('/api/auth/setup', json('POST', {
        username: 'admin-one',
        password: 'secure passphrase'
    }));
    const token = setup.body.user.token;
    const forecast = {
        id: 'BTCUSDT::RSI::1h',
        coinId: 'BTCUSDT',
        forecastCandles: [{ timestamp: 1000, close: 10 }]
    };
    const learning = {
        enabled: true,
        history: [{ signalId: 'signal-one', outcome: 'WIN' }],
        experimentalScenarios: []
    };

    await request('/api/storage/forecasts', {
        ...json('PUT', { value: [forecast] }),
        token
    });
    await request('/api/storage/learning', {
        ...json('PUT', { value: learning }),
        token
    });

    const loadedForecasts = await request('/api/storage/forecasts', { token });
    const loadedLearning = await request('/api/storage/learning', { token });
    assert.deepEqual(loadedForecasts.body.data, [forecast]);
    assert.deepEqual(loadedLearning.body.data, learning);
    assert.equal((await request('/api/storage/forecasts')).response.status, 401);
});
