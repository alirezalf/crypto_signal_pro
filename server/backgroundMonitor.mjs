const PRICE_POLL_INTERVAL_MS = 60_000;
const AI_SCAN_INTERVAL_MS = 5 * 60_000;
const TELEGRAM_RETRY_INTERVAL_MS = 5 * 60_000;
const DEFAULT_PRICE_ALERT_THRESHOLD = 5;

const readStoredValue = (database, userId, key) => {
    const row = database.prepare(
        'SELECT storage_value FROM app_storage WHERE user_id = ? AND storage_key = ?'
    ).get(userId, key);
    if (!row) return null;
    return JSON.parse(row.storage_value);
};

const writeStoredValue = (database, userId, key, value) => {
    database.prepare(`
        INSERT INTO app_storage (user_id, storage_key, storage_value)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, storage_key)
        DO UPDATE SET storage_value = excluded.storage_value, updated_at = CURRENT_TIMESTAMP
    `).run(userId, key, JSON.stringify(value));
};

const saveMonitorState = (database, userId, state) => {
    database.prepare(`
        INSERT INTO background_monitor_state (
            user_id, market_status, market_provider, market_updated_at,
            scan_status, last_scan_at, last_error, candidates_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            market_status = excluded.market_status,
            market_provider = excluded.market_provider,
            market_updated_at = excluded.market_updated_at,
            scan_status = excluded.scan_status,
            last_scan_at = excluded.last_scan_at,
            last_error = excluded.last_error,
            candidates_json = excluded.candidates_json
    `).run(
        userId,
        state.marketStatus,
        state.marketProvider,
        state.marketUpdatedAt,
        state.scanStatus,
        state.lastScanAt,
        state.lastError,
        JSON.stringify(state.candidates)
    );
};

const sendTelegramMessage = async (fetchImpl, botToken, chatId, text) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
        const response = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text })
        });
        let payload;
        try {
            payload = await response.json();
        } catch {
            throw new Error(`Telegram returned invalid JSON (HTTP ${response.status})`);
        }
        if (!response.ok || payload?.ok !== true) {
            throw new Error(typeof payload?.description === 'string'
                ? `Telegram rejected the message: ${payload.description}`
                : `Telegram returned HTTP ${response.status}`);
        }
    } finally {
        clearTimeout(timeout);
    }
};

const formatPrice = value => value < 1
    ? value.toPrecision(6)
    : value.toLocaleString('en-US', { maximumFractionDigits: 2 });

const updatePriceAlertStates = (database, userId, coins, threshold, enabled, now) => {
    const readState = database.prepare(`
        SELECT last_change, was_above_threshold, pending_change, pending_direction, last_attempt_at
        FROM background_price_alert_state WHERE user_id = ? AND symbol = ?
    `);
    const insertState = database.prepare(`
        INSERT INTO background_price_alert_state (
            user_id, symbol, last_change, was_above_threshold
        ) VALUES (?, ?, ?, ?)
    `);
    const updateState = database.prepare(`
        UPDATE background_price_alert_state
        SET last_change = ?, was_above_threshold = ?,
            pending_change = ?, pending_direction = ?, last_attempt_at = ?
        WHERE user_id = ? AND symbol = ?
    `);

    for (const coin of coins) {
        if (!Number.isFinite(coin.change24h) || typeof coin.symbol !== 'string') continue;
        const change = coin.change24h;
        const aboveThreshold = Math.abs(change) >= threshold;
        const previous = readState.get(userId, coin.symbol);
        if (!previous) {
            insertState.run(userId, coin.symbol, change, Number(aboveThreshold));
            continue;
        }

        const crossedThreshold = !previous.was_above_threshold && aboveThreshold;
        const pendingChange = !enabled
            ? null
            : previous.pending_change ?? (crossedThreshold ? change : null);
        const pendingDirection = !enabled
            ? null
            : previous.pending_direction ?? (crossedThreshold ? change >= 0 ? 'up' : 'down' : null);
        const retryReady = previous.last_attempt_at === null ||
            now - previous.last_attempt_at >= TELEGRAM_RETRY_INTERVAL_MS;
        const shouldAttempt = pendingChange !== null && retryReady;
        updateState.run(
            change,
            Number(aboveThreshold),
            pendingChange,
            pendingDirection,
            shouldAttempt ? now : previous.last_attempt_at,
            userId,
            coin.symbol
        );
    }

    if (!enabled) return [];
    return database.prepare(`
        SELECT symbol, pending_change, pending_direction
        FROM background_price_alert_state
        WHERE user_id = ? AND pending_change IS NOT NULL AND last_attempt_at = ?
        ORDER BY symbol
    `).all(userId, now);
};

const persistAutoSignals = (database, userId, autoSignals) => {
    if (autoSignals.length === 0) return;
    const existing = readStoredValue(database, userId, 'signals');
    const signals = Array.isArray(existing) ? existing : [];
    const activeCoins = new Set(signals
        .filter(signal => ['ACTIVE', 'TP1_HIT', 'TP2_HIT'].includes(signal.status))
        .map(signal => signal.coinId));
    const additions = autoSignals.filter(signal =>
        !signals.some(existingSignal => existingSignal.id === signal.id) &&
        !activeCoins.has(signal.coinId)
    );
    if (additions.length > 0) writeStoredValue(database, userId, 'signals', [...additions, ...signals]);
};

export const createBackgroundMonitor = (
    database,
    {
        fetchMarketData,
        runBackgroundScan,
        getBackgroundLearningAdjustment,
        fetchImpl = fetch,
        now = Date.now,
        setIntervalImpl = setInterval,
        clearIntervalImpl = clearInterval,
        startImmediately = true
    }
) => {
    let stopped = false;
    let activeCycle = null;

    const runUserCycle = async (userId, configRecord) => {
        if (!configRecord || typeof configRecord !== 'object') return;
        const telegramConfig = configRecord.telegramConfig ?? {};
        const strategyConfig = configRecord.strategyConfig ?? {};
        const uiState = readStoredValue(database, userId, 'app_ui') ?? {};
        const previousState = database.prepare(
            'SELECT * FROM background_monitor_state WHERE user_id = ?'
        ).get(userId);
        const currentTime = now();
        const scanDue = !previousState?.last_scan_at ||
            currentTime - previousState.last_scan_at >= AI_SCAN_INTERVAL_MS;
        const priceAlertsEnabled = telegramConfig.priceAlertsEnabled === true &&
            typeof telegramConfig.botToken === 'string' &&
            telegramConfig.botToken.trim().length > 0 &&
            typeof telegramConfig.chatId === 'string' &&
            telegramConfig.chatId.trim().length > 0;
        if (!priceAlertsEnabled) {
            database.prepare(`
                UPDATE background_price_alert_state
                SET pending_change = NULL, pending_direction = NULL
                WHERE user_id = ?
            `).run(userId);
        }
        if (!scanDue && !priceAlertsEnabled) return;

        const state = {
            marketStatus: previousState?.market_status ?? 'waiting',
            marketProvider: previousState?.market_provider ?? null,
            marketUpdatedAt: previousState?.market_updated_at ?? null,
            scanStatus: previousState?.scan_status ?? 'waiting',
            lastScanAt: previousState?.last_scan_at ?? null,
            lastError: null,
            candidates: JSON.parse(previousState?.candidates_json ?? '[]')
        };

        try {
            const config = {
                ...strategyConfig,
                activeApiId: strategyConfig.activeApiId || 'coinmarketcap'
            };
            const coins = await fetchMarketData(config);
            if (coins.length === 0) throw new Error('All configured market data providers returned no live assets.');

            state.marketStatus = 'live';
            state.marketProvider = coins[0].marketDataProvider ?? 'unknown';
            state.marketUpdatedAt = now();

            if (telegramConfig.priceAlertsEnabled === true) {
                const threshold = Number(telegramConfig.priceAlertThresholdPercent);
                const safeThreshold = Number.isFinite(threshold)
                    ? Math.max(0.1, Math.min(100, threshold))
                    : DEFAULT_PRICE_ALERT_THRESHOLD;
                const pending = updatePriceAlertStates(
                    database,
                    userId,
                    coins,
                    safeThreshold,
                    priceAlertsEnabled,
                    now()
                );
                if (pending.length > 0) {
                    const lines = pending.slice(0, 20).map(item =>
                        `${item.pending_direction === 'up' ? '▲' : '▼'} ${item.symbol}: ` +
                        `${Number(item.pending_change) >= 0 ? '+' : ''}${Number(item.pending_change).toFixed(2)}% / 24h`
                    );
                    const remaining = pending.length - lines.length;
                    const message = [
                        'CryptoSignal Pro — Price movement alert',
                        `24h change crossed the ${safeThreshold}% threshold.`,
                        ...lines,
                        ...(remaining > 0 ? [`And ${remaining} additional assets.`] : '')
                    ].join('\n');
                    try {
                        await sendTelegramMessage(
                            fetchImpl,
                            telegramConfig.botToken,
                            telegramConfig.chatId,
                            message
                        );
                        const symbols = pending.map(item => item.symbol);
                        const placeholders = symbols.map(() => '?').join(',');
                        database.prepare(`
                            UPDATE background_price_alert_state
                            SET pending_change = NULL, pending_direction = NULL, last_alert_at = ?
                            WHERE user_id = ? AND symbol IN (${placeholders})
                        `).run(now(), userId, ...symbols);
                    } catch (error) {
                        state.lastError = error instanceof Error ? error.message : 'Telegram price alert failed.';
                        console.error(`Telegram price alert delivery failed for user ${userId}:`, error);
                    }
                }
            } else {
                updatePriceAlertStates(
                    database,
                    userId,
                    coins,
                    DEFAULT_PRICE_ALERT_THRESHOLD,
                    false,
                    now()
                );
            }

            if (scanDue) {
                state.scanStatus = 'running';
                state.lastScanAt = now();
                saveMonitorState(database, userId, state);
                const strategy = uiState.strategy || 'HYBRID';
                const timeFrame = uiState.timeFrame || '4h';
                const learningState = readStoredValue(database, userId, 'learning');
                const adjustment = getBackgroundLearningAdjustment(learningState, strategy, timeFrame);
                const result = await runBackgroundScan(
                    coins,
                    config,
                    strategy,
                    timeFrame,
                    (await readStoredValue(database, userId, 'weights')) ?? undefined,
                    adjustment.adjustment,
                    adjustment.sampleCount,
                    uiState.autoSignalEnabled === true,
                    now()
                );
                state.scanStatus = 'complete';
                state.lastScanAt = now();
                state.candidates = result.candidates;
                persistAutoSignals(database, userId, result.autoSignals);
            }
        } catch (error) {
            state.marketStatus = 'unavailable';
            if (scanDue) {
                state.scanStatus = 'error';
                state.lastScanAt = now();
            }
            state.lastError = error instanceof Error ? error.message : 'Background market monitor failed.';
            console.error(`Background market monitor failed for user ${userId}:`, error);
        }

        saveMonitorState(database, userId, state);
    };

    const runCycle = async () => {
        if (stopped || activeCycle) return;
        activeCycle = (async () => {
            const configuredUsers = database.prepare(`
                SELECT user_id, storage_value
                FROM app_storage WHERE storage_key = 'app_config'
            `).all();
            for (const row of configuredUsers) {
                if (stopped) return;
                try {
                    await runUserCycle(row.user_id, JSON.parse(row.storage_value));
                } catch (error) {
                    console.error(`Background monitor could not process user ${row.user_id}:`, error);
                }
            }
        })().finally(() => { activeCycle = null; });
        await activeCycle;
    };

    const timer = setIntervalImpl(() => { void runCycle(); }, PRICE_POLL_INTERVAL_MS);

    const stop = async () => {
        stopped = true;
        clearIntervalImpl(timer);
        await activeCycle;
    };
    stop.runCycle = runCycle;
    if (startImmediately) void runCycle();
    return stop;
};
