import { useCallback, useEffect, useRef, useState } from 'react';
import { Candle, Coin, SignalResult, SignalType, StrategyType, TimeFrame, StoredForecast } from '../types';
import {
    createStoredForecast,
    FORECAST_MODEL_VERSION,
    getForecastId,
    getNextCandleTimestamp
} from '../services/forecastEngine';
import { getCandleDuration } from '../services/mockData';
import { loadForecasts, saveForecasts } from '../services/serverStorage';
import { hasReliableCandleHistory } from '../services/marketDataQuality';

const isValidObservation = (candle: Candle): boolean =>
    !candle.dataQuality &&
    [candle.open, candle.high, candle.low, candle.close].every(value =>
        Number.isFinite(value) && value > 0
    );

const hasFreshClosedHistory = (
    candles: Candle[],
    timeFrame: TimeFrame,
    now: number
): boolean => {
    const latestClosed = candles.at(-1)?.timestamp;
    if (latestClosed === undefined || !Number.isFinite(latestClosed)) return false;
    return latestClosed <= now &&
        now - latestClosed <= getCandleDuration(timeFrame) * 2;
};

const mergeObservations = (
    forecast: StoredForecast,
    actualCandles: Candle[],
    now: number
): StoredForecast => {
    const observations = new Map(
        forecast.observations.map(observation => [observation.timestamp, observation])
    );
    for (const predicted of forecast.forecastPoints) {
        const candleEnd = getNextCandleTimestamp(forecast.timeFrame, predicted.timestamp);
        if (now < candleEnd) continue;
        const actual = actualCandles.find(candle =>
            candle.timestamp === predicted.timestamp && isValidObservation(candle)
        );
        if (!actual || observations.has(predicted.timestamp)) continue;
        observations.set(predicted.timestamp, {
            timestamp: predicted.timestamp,
            actualClose: actual.close,
            closeErrorPercent: (actual.close - predicted.close) / predicted.close * 100
        });
    }
    const nextObservations = [...observations.values()].sort((left, right) => left.timestamp - right.timestamp);
    if (nextObservations.length === forecast.observations.length) return forecast;
    return { ...forecast, observations: nextObservations };
};

export const useChartPrediction = (
    enabled: boolean,
    coin: Coin | null,
    strategy: StrategyType,
    timeFrame: TimeFrame,
    candles: Candle[],
    signal: SignalResult | null
) => {
    const [forecast, setForecast] = useState<StoredForecast | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const requestId = useRef(0);
    const closedCandles = candles.filter(candle =>
        getNextCandleTimestamp(timeFrame, candle.timestamp) <= Date.now()
    );
    const candleCount = candles.length;
    const latestCandleTimestamp = candles[candleCount - 1]?.timestamp ?? 0;
    const latestClosedTimestamp = closedCandles.at(-1)?.timestamp ?? 0;
    const forecastId = coin ? getForecastId(coin.id, strategy, timeFrame) : '';

    useEffect(() => {
        const currentRequestId = ++requestId.current;
        if (!enabled || !coin || !forecastId) {
            setForecast(null);
            setLoading(false);
            setError(null);
            return;
        }

        let active = true;
        setForecast(null);
        setLoading(true);
        setError(null);

        const ensureForecast = async () => {
            try {
                const allForecasts = await loadForecasts();
                if (!active || requestId.current !== currentRequestId) return;

                let selected = allForecasts.find(item => item.id === forecastId) ?? null;
                const hasFreshHistory = hasFreshClosedHistory(closedCandles, timeFrame, Date.now());
                const needsRefresh = !selected ||
                    selected.modelVersion < FORECAST_MODEL_VERSION ||
                    selected.sourceTimestamp < latestClosedTimestamp ||
                    !hasFreshHistory;
                if (needsRefresh) {
                    if (closedCandles.length < 30) {
                        throw new Error('برای پیش‌بینی به دست‌کم ۳۰ کندل تاریخی نیاز است.');
                    }
                    if (!hasFreshHistory) {
                        throw new Error('آخرین کندل معتبر تازه نیست؛ پیش‌بینی از دادهٔ قدیمی بازسازی نشد. دریافت دادهٔ زنده را بررسی کنید.');
                    }
                    if (!hasReliableCandleHistory(closedCandles)) {
                        throw new Error('تاریخچهٔ کندل زنده و معتبر در دسترس نیست؛ پیش‌بینی ساخته نشد.');
                    }
                    const priorObservations = selected?.observations ?? [];
                    const replacement = createStoredForecast(
                        coin.id,
                        coin.symbol,
                        strategy,
                        timeFrame,
                        closedCandles,
                        signal ?? {
                            type: SignalType.NEUTRAL,
                            technicalScore: 0,
                            strategyScore: 0
                        },
                        Date.now(),
                        priorObservations
                    );
                    replacement.observations = priorObservations;
                    selected = replacement;
                    const next = [...allForecasts.filter(item => item.id !== forecastId), selected];
                    await saveForecasts(next);
                }

                const observed = mergeObservations(selected, candles, Date.now());
                if (observed !== selected) {
                    await saveForecasts([
                        ...allForecasts.filter(item => item.id !== forecastId),
                        observed
                    ]);
                    selected = observed;
                }
                if (!active || requestId.current !== currentRequestId) return;
                setForecast(selected);
            } catch (caught) {
                if (!active || requestId.current !== currentRequestId) return;
                const message = caught instanceof Error ? caught.message : 'ساخت یا بارگیری پیش‌بینی ناموفق بود.';
                setError(message);
                console.error('Local chart forecast failed:', caught);
            } finally {
                if (active && requestId.current === currentRequestId) setLoading(false);
            }
        };
        void ensureForecast();
        return () => { active = false; };
    }, [
        enabled, forecastId, coin?.id, coin?.symbol, strategy, timeFrame,
        candleCount, latestCandleTimestamp, latestClosedTimestamp
    ]);

    useEffect(() => {
        if (!enabled || !forecast || candles.length === 0) return;
        const observed = mergeObservations(forecast, candles, Date.now());
        if (observed === forecast) return;
        setForecast(observed);
        void loadForecasts().then(all => saveForecasts([
            ...all.filter(item => item.id !== forecast.id),
            observed
        ])).catch(caught => {
            const message = caught instanceof Error ? caught.message : 'ذخیرهٔ نتیجهٔ پیش‌بینی ناموفق بود.';
            setError(message);
            console.error('Forecast observations could not be saved:', caught);
        });
    }, [enabled, forecast, candles]);

    const resetForecast = useCallback(async () => {
        if (!coin || !enabled) return;
        setLoading(true);
        setError(null);
        try {
            if (closedCandles.length < 30 || !hasReliableCandleHistory(closedCandles)) {
                throw new Error('برای بازنشانی، ۳۰ کندل زنده و معتبر لازم است.');
            }
            if (!hasFreshClosedHistory(closedCandles, timeFrame, Date.now())) {
                throw new Error('آخرین کندل معتبر تازه نیست؛ بازنشانی با دادهٔ قدیمی انجام نشد. دریافت دادهٔ زنده را بررسی کنید.');
            }
            const priorObservations = forecast?.observations ?? [];
            const replacement = createStoredForecast(
                coin.id,
                coin.symbol,
                strategy,
                timeFrame,
                closedCandles,
                signal ?? {
                    type: SignalType.NEUTRAL,
                    technicalScore: 0,
                    strategyScore: 0
                },
                Date.now(),
                priorObservations
            );
            replacement.observations = priorObservations;
            const allForecasts = await loadForecasts();
            await saveForecasts([
                ...allForecasts.filter(item => item.id !== replacement.id),
                replacement
            ]);
            setForecast(replacement);
        } catch (caught) {
            const message = caught instanceof Error ? caught.message : 'بازنشانی پیش‌بینی ناموفق بود.';
            setError(message);
            console.error('Forecast reset failed:', caught);
        } finally {
            setLoading(false);
        }
    }, [coin, enabled, closedCandles, strategy, timeFrame, signal, forecast]);

    return { forecast, loading, error, resetForecast };
};
