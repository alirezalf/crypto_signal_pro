import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createBackgroundMonitor } from '../server/backgroundMonitor.mjs';
import { createLocalDatabase } from '../server/localApi.mjs';

let database;
let stopMonitor;

afterEach(async () => {
    await stopMonitor?.();
    database?.close();
    stopMonitor = undefined;
    database = undefined;
});

const createUserConfig = (telegramConfig = {}) => {
    const userId = Number(database.prepare(`
        INSERT INTO users (username, password_salt, password_hash, role)
        VALUES (?, ?, ?, ?)
    `).run('monitor-user', 'salt', 'hash', 'admin').lastInsertRowid);
    database.prepare(`
        INSERT INTO app_storage (user_id, storage_key, storage_value)
        VALUES (?, 'app_config', ?)
    `).run(userId, JSON.stringify({
        telegramConfig: {
            botToken: 'test-token',
            chatId: '@test-channel',
            priceAlertsEnabled: true,
            priceAlertThresholdPercent: 5,
            ...telegramConfig
        },
        strategyConfig: { activeApiId: 'coinmarketcap', backtestCandles: 300 }
    }));
    database.prepare(`
        INSERT INTO app_storage (user_id, storage_key, storage_value)
        VALUES (?, 'app_ui', ?)
    `).run(userId, JSON.stringify({
        strategy: 'HYBRID',
        timeFrame: '15m',
        autoSignalEnabled: false
    }));
    return userId;
};

test('server monitor scans stored settings and sends threshold alerts without a browser session', async () => {
    database = createLocalDatabase(':memory:');
    const userId = createUserConfig();
    let currentTime = 1_800_000_000_000;
    let marketChange = 2;
    let scanCount = 0;
    const telegramMessages = [];
    stopMonitor = createBackgroundMonitor(database, {
        fetchMarketData: async config => {
            assert.equal(config.activeApiId, 'coinmarketcap');
            return [{
                id: 'BTCUSDT',
                symbol: 'BTCUSDT',
                currentPrice: 65_000,
                change24h: marketChange,
                marketDataProvider: 'binance'
            }];
        },
        runBackgroundScan: async (_coins, _config, strategy, timeFrame) => {
            assert.equal(strategy, 'HYBRID');
            assert.equal(timeFrame, '15m');
            scanCount++;
            return {
                candidates: [{ symbol: 'BTCUSDT', score: 55, type: 'Buy', reason: 'Trend' }],
                autoSignals: [],
                total: 1,
                reliableCount: 1,
                unavailableCount: 0
            };
        },
        getBackgroundLearningAdjustment: () => ({ adjustment: 1, sampleCount: 0 }),
        fetchImpl: async (url, options) => {
            assert.equal(url, 'https://api.telegram.org/bottest-token/sendMessage');
            telegramMessages.push(JSON.parse(options.body));
            return Response.json({ ok: true });
        },
        now: () => currentTime,
        setIntervalImpl: () => 1,
        clearIntervalImpl: () => {},
        startImmediately: false
    });

    await stopMonitor.runCycle();
    assert.equal(scanCount, 1);
    assert.equal(telegramMessages.length, 0);

    marketChange = 5.4;
    currentTime += 60_000;
    await stopMonitor.runCycle();

    assert.equal(telegramMessages.length, 1);
    assert.match(telegramMessages[0].text, /BTCUSDT: \+5\.40% \/ 24h/);
    const status = database.prepare(`
        SELECT market_status, scan_status, market_provider
        FROM background_monitor_state WHERE user_id = ?
    `).get(userId);
    assert.deepEqual({ ...status }, {
        market_status: 'live',
        scan_status: 'complete',
        market_provider: 'binance'
    });
});

test('disabled Telegram price alerts clear pending notifications', async () => {
    database = createLocalDatabase(':memory:');
    const userId = createUserConfig({ priceAlertsEnabled: false });
    database.prepare(`
        INSERT INTO background_monitor_state (
            user_id, market_status, scan_status, last_scan_at, candidates_json
        ) VALUES (?, 'live', 'complete', ?, '[]')
    `).run(userId, Date.now());
    database.prepare(`
        INSERT INTO background_price_alert_state (
            user_id, symbol, last_change, was_above_threshold,
            pending_change, pending_direction
        ) VALUES (?, 'BTCUSDT', 6, 1, 6, 'up')
    `).run(userId);
    let telegramCalls = 0;
    stopMonitor = createBackgroundMonitor(database, {
        fetchMarketData: async () => [],
        runBackgroundScan: async () => { throw new Error('Should not scan before due'); },
        getBackgroundLearningAdjustment: () => ({ adjustment: 1, sampleCount: 0 }),
        fetchImpl: async () => {
            telegramCalls++;
            return Response.json({ ok: true });
        },
        setIntervalImpl: () => 1,
        clearIntervalImpl: () => {},
        startImmediately: false
    });

    await stopMonitor.runCycle();

    const state = database.prepare(`
        SELECT pending_change, pending_direction
        FROM background_price_alert_state WHERE user_id = ? AND symbol = 'BTCUSDT'
    `).get(userId);
    assert.equal(state.pending_change, null);
    assert.equal(state.pending_direction, null);
    assert.equal(telegramCalls, 0);
});
