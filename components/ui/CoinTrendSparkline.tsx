import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Candle, Coin, TimeFrame } from '../../types';
import { fetchCandleHistory } from '../../services/api';

interface Props {
    coin: Pick<Coin, 'id' | 'symbol' | 'currentPrice' | 'history' | 'historySource' | 'marketDataProvider'>;
    width: number;
    height: number;
    className?: string;
    candleLimit?: number;
    onCandlesLoaded?: (coinId: string, candles: Candle[]) => void;
}

interface CachedTrend {
    candles: Candle[];
    expiresAt: number;
}

const trendCache = new Map<string, CachedTrend>();
const inFlightRequests = new Map<string, Promise<Candle[]>>();
const visibilityCallbacks = new Map<Element, () => void>();
let visibilityObserver: IntersectionObserver | null = null;

const validPrices = (prices: number[]): number[] =>
    prices.filter(price => Number.isFinite(price) && price > 0);

const validCandles = (candles: Candle[]): Candle[] => candles
    .filter(candle =>
        !candle.dataQuality &&
        [candle.timestamp, candle.open, candle.high, candle.low, candle.close, candle.volume]
            .every(Number.isFinite) &&
        candle.open > 0 &&
        candle.high >= Math.max(candle.open, candle.close) &&
        candle.low > 0 &&
        candle.low <= Math.min(candle.open, candle.close) &&
        candle.volume >= 0
    )
    .sort((left, right) => left.timestamp - right.timestamp);

const observeVisibility = (element: Element, callback: () => void): (() => void) => {
    if (typeof IntersectionObserver === 'undefined') {
        callback();
        return () => {};
    }

    visibilityObserver ??= new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            visibilityCallbacks.get(entry.target)?.();
            visibilityCallbacks.delete(entry.target);
            visibilityObserver?.unobserve(entry.target);
        });
    }, { rootMargin: '120px' });

    visibilityCallbacks.set(element, callback);
    visibilityObserver.observe(element);
    return () => {
        visibilityCallbacks.delete(element);
        visibilityObserver?.unobserve(element);
    };
};

const loadTrend = (coin: Props['coin'], candleLimit: number): Promise<Candle[]> => {
    const requestKey = `${coin.id}:${candleLimit}`;
    const cached = trendCache.get(requestKey);
    if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.candles);

    const pending = inFlightRequests.get(requestKey);
    if (pending) return pending;

    const request = fetchCandleHistory(
        coin,
        TimeFrame.D1,
        candleLimit,
        {
            scannerMode: true,
            allowShortHistory: true,
            preferredApiId: coin.marketDataProvider
        }
    ).then(candles => {
        const valid = validCandles(candles).slice(-candleLimit);
        trendCache.set(requestKey, {
            candles: valid,
            expiresAt: Date.now() + (valid.length > 1 ? 10 * 60_000 : 60_000)
        });
        return valid;
    }).catch(error => {
        console.warn(`Daily price history unavailable for ${coin.symbol}:`, error);
        trendCache.set(requestKey, { candles: [], expiresAt: Date.now() + 60_000 });
        return [];
    }).finally(() => inFlightRequests.delete(requestKey));

    inFlightRequests.set(requestKey, request);
    return request;
};

const CoinTrendSparkline: React.FC<Props> = ({
    coin,
    width,
    height,
    className = '',
    candleLimit = 7,
    onCandlesLoaded
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const providedHistory = useMemo(
        () => coin.historySource === 'live' ? validPrices(coin.history) : [],
        [coin.history, coin.historySource]
    );
    const [prices, setPrices] = useState<number[]>(providedHistory);
    const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>(
        providedHistory.length > 1 ? 'ready' : 'idle'
    );
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (providedHistory.length > 1) {
            setPrices(providedHistory);
            setStatus('ready');
            if (!onCandlesLoaded) return;
        }

        const requestKey = `${coin.id}:${candleLimit}`;
        const cached = trendCache.get(requestKey);
        if (cached && cached.expiresAt > Date.now()) {
            const cachedPrices = cached.candles.slice(-7).map(candle => candle.close);
            if (cachedPrices.length > 1) setPrices(cachedPrices);
            setStatus(cachedPrices.length > 1 || providedHistory.length > 1 ? 'ready' : 'unavailable');
            if (cached.candles.length > 0) onCandlesLoaded?.(coin.id, cached.candles);
            return;
        }

        if (providedHistory.length > 1 && !onCandlesLoaded) return;
        const element = containerRef.current;
        if (!element) return;
        return observeVisibility(element, () => setIsVisible(true));
    }, [coin.id, candleLimit, providedHistory, onCandlesLoaded]);

    useEffect(() => {
        if (!isVisible || (providedHistory.length > 1 && !onCandlesLoaded)) return;
        let active = true;
        if (providedHistory.length <= 1) setStatus('loading');
        void loadTrend(coin, candleLimit).then(candles => {
            if (!active) return;
            const prices = candles.slice(-7).map(candle => candle.close);
            if (prices.length > 1) setPrices(prices);
            if (candles.length > 0) onCandlesLoaded?.(coin.id, candles);
            setStatus(prices.length > 1 || providedHistory.length > 1 ? 'ready' : 'unavailable');
        });
        return () => { active = false; };
    }, [coin.id, coin.symbol, coin.currentPrice, coin.marketDataProvider, candleLimit, isVisible, providedHistory, onCandlesLoaded]);

    const usablePrices = prices.length > 1 ? prices : [];
    const min = usablePrices.length ? Math.min(...usablePrices) : 0;
    const max = usablePrices.length ? Math.max(...usablePrices) : 0;
    const range = max - min || 1;
    const firstPrice = usablePrices[0] ?? 0;
    const lastPrice = usablePrices[usablePrices.length - 1] ?? firstPrice;
    const points = usablePrices.map((price, index) => {
        const x = (index / (usablePrices.length - 1)) * width;
        const y = height - ((price - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');
    const color = lastPrice >= firstPrice ? '#10b981' : '#ef4444';

    return (
        <div
            ref={containerRef}
            className={`flex shrink-0 items-center justify-center ${className}`}
            style={{ width, height }}
            title={usablePrices.length > 1
                ? 'روند قیمت واقعی بر پایهٔ کندل‌های روزانهٔ اخیر'
                : status === 'unavailable'
                    ? 'تاریخچهٔ واقعی هفت‌روزه از منابع عمومی در دسترس نیست'
                    : status === 'loading'
                        ? 'در حال دریافت تاریخچهٔ واقعی قیمت'
                        : 'با نمایش این مورد، تاریخچهٔ واقعی بارگذاری می‌شود'}
            aria-label={usablePrices.length > 1 ? 'نمودار روند واقعی هفت‌روزه' : 'روند هفت‌روزه در دسترس نیست'}
        >
            {usablePrices.length > 1 ? (
                <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
                    <polyline
                        points={points}
                        fill="none"
                        stroke={color}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <circle cx={width} cy={height - ((lastPrice - min) / range) * height} r="1.8" fill={color} />
                </svg>
            ) : (
                <span className={`text-[8px] ${status === 'loading' ? 'animate-pulse text-gray-500' : 'text-gray-600'}`}>
                    {status === 'loading' ? '...' : '—'}
                </span>
            )}
        </div>
    );
};

export default CoinTrendSparkline;
