import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coin, TimeFrame } from '../../types';
import { fetchCandleHistory } from '../../services/api';

interface Props {
    coin: Pick<Coin, 'id' | 'symbol' | 'currentPrice' | 'history' | 'historySource' | 'marketDataProvider'>;
    width: number;
    height: number;
    className?: string;
}

interface CachedTrend {
    prices: number[];
    expiresAt: number;
}

const trendCache = new Map<string, CachedTrend>();
const inFlightRequests = new Map<string, Promise<number[]>>();
const visibilityCallbacks = new Map<Element, () => void>();
let visibilityObserver: IntersectionObserver | null = null;

const validPrices = (prices: number[]): number[] =>
    prices.filter(price => Number.isFinite(price) && price > 0);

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

const loadTrend = (coin: Props['coin']): Promise<number[]> => {
    const cached = trendCache.get(coin.id);
    if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.prices);

    const pending = inFlightRequests.get(coin.id);
    if (pending) return pending;

    const request = fetchCandleHistory(
        coin,
        TimeFrame.D1,
        7,
        {
            scannerMode: true,
            allowShortHistory: true,
            preferredApiId: coin.marketDataProvider
        }
    ).then(candles => {
        const prices = candles
            .filter(candle => !candle.dataQuality)
            .sort((left, right) => left.timestamp - right.timestamp)
            .slice(-7)
            .map(candle => candle.close)
            .filter(price => Number.isFinite(price) && price > 0);
        trendCache.set(coin.id, {
            prices,
            expiresAt: Date.now() + (prices.length > 1 ? 10 * 60_000 : 60_000)
        });
        return prices;
    }).catch(error => {
        console.warn(`Seven-day price history unavailable for ${coin.symbol}:`, error);
        trendCache.set(coin.id, { prices: [], expiresAt: Date.now() + 60_000 });
        return [];
    }).finally(() => inFlightRequests.delete(coin.id));

    inFlightRequests.set(coin.id, request);
    return request;
};

const CoinTrendSparkline: React.FC<Props> = ({ coin, width, height, className = '' }) => {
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
            return;
        }

        const cached = trendCache.get(coin.id);
        if (cached && cached.expiresAt > Date.now()) {
            setPrices(cached.prices);
            setStatus(cached.prices.length > 1 ? 'ready' : 'unavailable');
            return;
        }

        const element = containerRef.current;
        if (!element) return;
        return observeVisibility(element, () => setIsVisible(true));
    }, [coin.id, providedHistory]);

    useEffect(() => {
        if (!isVisible || providedHistory.length > 1) return;
        let active = true;
        setStatus('loading');
        void loadTrend(coin).then(history => {
            if (!active) return;
            setPrices(history);
            setStatus(history.length > 1 ? 'ready' : 'unavailable');
        });
        return () => { active = false; };
    }, [coin, isVisible, providedHistory]);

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
