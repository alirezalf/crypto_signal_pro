/// <reference lib="webworker" />

import { fetchCandleHistory } from '../services/api';
import {
    evaluateMarketCoin,
    isEligibleMarketScanCoin,
    MarketCandidate,
    MarketScanRequest,
    MarketScanWorkerMessage
} from '../services/marketScanner';
import { SentSignal } from '../types';

const workerScope = self as unknown as DedicatedWorkerGlobalScope;
const MAX_CONCURRENT_FETCHES = 4;
const PROGRESS_BATCH_SIZE = 20;

const getTopCandidates = (candidates: Map<string, MarketCandidate>): MarketCandidate[] =>
    [...candidates.values()]
        .sort((left, right) => right.score - left.score)
        .slice(0, 5);

const getErrorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : 'Market scan failed unexpectedly';

workerScope.addEventListener('message', event => {
    const request = event.data as MarketScanRequest;
    if (request.type !== 'scan') return;

    void scanMarket(request).catch(error => {
        const message: MarketScanWorkerMessage = {
            type: 'error',
            message: getErrorMessage(error)
        };
        workerScope.postMessage(message);
    });
});

const scanMarket = async (request: MarketScanRequest): Promise<void> => {
    const uniqueCoins = new Map<string, MarketScanRequest['coins'][number]>();
    for (const coin of request.coins) {
        if (!isEligibleMarketScanCoin(coin)) continue;
        const normalizedSymbol = coin.symbol.replace('/', '').toUpperCase();
        if (!uniqueCoins.has(normalizedSymbol)) uniqueCoins.set(normalizedSymbol, coin);
    }

    const coins = [...uniqueCoins.values()];
    const total = coins.length;
    const candidates = new Map<string, MarketCandidate>();
    const autoSignals = new Map<string, SentSignal>();
    let processed = 0;
    let reliableCount = 0;
    let unavailableCount = request.coins.length - total;
    let currentSymbol: string | null = null;
    let nextIndex = 0;

    const requestedLimit = Number.isFinite(request.config.backtestCandles)
        ? Math.max(200, Math.min(300, Math.floor(request.config.backtestCandles)))
        : 300;

    const postProgress = () => {
        const message: MarketScanWorkerMessage = {
            type: 'progress',
            currentSymbol,
            processed,
            total,
            reliableCount,
            candidates: getTopCandidates(candidates)
        };
        workerScope.postMessage(message);
    };

    if (total === 0) {
        const message: MarketScanWorkerMessage = {
            type: 'complete',
            currentSymbol: null,
            processed: 0,
            total: 0,
            reliableCount: 0,
            candidates: [],
            autoSignals: [],
            unavailableCount
        };
        workerScope.postMessage(message);
        return;
    }

    postProgress();

    const scanNextCoin = async (): Promise<void> => {
        while (nextIndex < total) {
            const index = nextIndex++;
            const coin = coins[index];
            currentSymbol = coin.symbol;

            try {
                const candles = await fetchCandleHistory(
                    coin,
                    request.timeFrame,
                    requestedLimit,
                    {
                        allowSimulatedFallback: false,
                        scannerMode: true,
                        preferredApiId: request.config.activeApiId
                    }
                );
                const evaluation = evaluateMarketCoin(
                    coin,
                    candles,
                    request.config,
                    request.strategy,
                    request.timeFrame,
                    request.strategyWeights,
                    request.autoTrackingEnabled,
                    Date.now(),
                    request.learningAdjustment,
                    request.learningSampleCount
                );
                if (evaluation.hasReliableData) reliableCount++;
                else unavailableCount++;
                if (evaluation.candidate) candidates.set(coin.id, evaluation.candidate);
                if (evaluation.autoSignal) autoSignals.set(coin.id, evaluation.autoSignal);
            } catch (error) {
                unavailableCount++;
                console.error(`Background scan failed for ${coin.symbol}:`, error);
            }

            processed++;
            if (processed % PROGRESS_BATCH_SIZE === 0 || processed === total) {
                postProgress();
            }
        }
    };

    await Promise.all(
        Array.from(
            { length: Math.min(MAX_CONCURRENT_FETCHES, total) },
            () => scanNextCoin()
        )
    );

    const message: MarketScanWorkerMessage = {
        type: 'complete',
        currentSymbol: null,
        processed,
        total,
        reliableCount,
        candidates: getTopCandidates(candidates),
        autoSignals: [...autoSignals.values()],
        unavailableCount
    };
    workerScope.postMessage(message);
};
