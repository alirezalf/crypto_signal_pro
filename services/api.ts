import { Coin, StrategyConfig, Candle, TimeFrame, EconomicEvent, OrderBookEntry, RecentTrade, CryptoNewsItem } from '../types';
import { generateCandles, getCandleDuration } from './mockData';
import {
    API_PROVIDERS,
    DEFAULT_ECONOMIC_CALENDAR_URL,
    NEWS_FEED_PROVIDERS
} from '../constants';
import { mapBinance, mapBybit, mapCoinGecko, mapCoinMarketCap, mapKuCoin } from './mappers';

// --- ROBUST FETCH WITH TIMEOUT & PROXY FALLBACK ---
export const fetchWithRetry = async (
    url: string,
    retries = 2,
    timeout = 5000,
    allowProxyFallback = true,
    cache: RequestCache = 'default'
): Promise<any> => {
    let requestUrl: URL;
    try {
        requestUrl = new URL(url);
    } catch {
        throw new Error('Invalid request URL');
    }

    const isTelegramRequest = requestUrl.hostname.toLowerCase() === 'api.telegram.org';
    const retryLimit = Math.max(0, Math.floor(retries));
    const requestJson = async (target: string, requestTimeout: number) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), requestTimeout);
        try {
            const response = await fetch(target, { signal: controller.signal, cache });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } finally {
            clearTimeout(timeoutId);
        }
    };

    const proxies = isTelegramRequest || !allowProxyFallback ? [] : [
        (target: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`,
        (target: string) => `https://corsproxy.io/?${encodeURIComponent(target)}`
    ];

    for (let attempt = 0; attempt <= retryLimit; attempt++) {
        try {
            return await requestJson(url, timeout);
        } catch {
            if (isTelegramRequest || attempt === retryLimit) continue;
        }

        for (const makeProxyUrl of proxies) {
            try {
                return await requestJson(makeProxyUrl(url), timeout + 5000);
            } catch {
                // Continue through the configured fallback providers.
            }
        }
    }

    throw new Error(`Request failed for ${requestUrl.origin} after ${retryLimit + 1} attempts`);
};

// --- MARKET DATA FETCHING (List of Coins) ---
const COINGECKO_MARKETS_URL = 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false';
let coinGeckoMarketCache: { coins: Map<string, Coin>; expiresAt: number } | null = null;
let coinGeckoMarketRequest: Promise<Map<string, Coin> | null> | null = null;
let coinGeckoRetryAfter = 0;

const fetchCoinGeckoMarketInfo = (): Promise<Map<string, Coin> | null> => {
    if (coinGeckoMarketCache && coinGeckoMarketCache.expiresAt > Date.now()) {
        return Promise.resolve(coinGeckoMarketCache.coins);
    }
    if (coinGeckoMarketRequest) return coinGeckoMarketRequest;
    if (coinGeckoRetryAfter > Date.now()) return Promise.resolve(null);

    coinGeckoMarketRequest = fetchWithRetry(COINGECKO_MARKETS_URL, 1, 8000, false, 'no-store')
        .then((response: unknown) => {
            if (!Array.isArray(response)) throw new Error('CoinGecko returned an unsupported market-list response');
            const groupedCoins = new Map<string, Coin[]>();
            for (const record of response) {
                const coin = mapCoinGecko(record);
                if (!coin) continue;
                const matches = groupedCoins.get(coin.symbol) ?? [];
                matches.push(coin);
                groupedCoins.set(coin.symbol, matches);
            }
            const coins = new Map(
                [...groupedCoins.entries()]
                    .filter(([, matches]) => matches.length === 1)
                    .map(([symbol, matches]) => [symbol, matches[0]])
            );
            if (coins.size === 0) throw new Error('CoinGecko returned no valid market records');

            coinGeckoRetryAfter = 0;
            coinGeckoMarketCache = { coins, expiresAt: Date.now() + 5 * 60_000 };
            return coins;
        })
        .catch(error => {
            coinGeckoRetryAfter = Date.now() + 60_000;
            console.warn('CoinGecko ATH and market-cap enrichment is unavailable:', error);
            return null;
        })
        .finally(() => { coinGeckoMarketRequest = null; });

    return coinGeckoMarketRequest;
};

const enrichMarketCoinsWithCoinGecko = async (coins: Coin[]): Promise<Coin[]> => {
    const metadata = await fetchCoinGeckoMarketInfo();
    if (!metadata) return coins;

    return coins.map(coin => {
        const info = metadata.get(coin.symbol);
        if (!info) return coin;

        const athPrice = coin.athPrice ?? info.athPrice;
        const marketCap = coin.marketCap && coin.marketCap !== 'N/A' ? coin.marketCap : info.marketCap;
        const marketCapProvider = coin.marketCap && coin.marketCap !== 'N/A'
            ? coin.marketCapProvider ?? coin.marketDataProvider
            : info.marketCapProvider;

        return {
            ...coin,
            name: coin.name === coin.symbol.replace(/USDT$/, '') ? info.name : coin.name,
            logo: coin.logo.includes('assets.coincap.io') ? info.logo : coin.logo,
            marketCap,
            marketCapProvider,
            marketCapToFdv: coin.marketCapToFdv ?? info.marketCapToFdv,
            athPrice,
            athProvider: coin.athPrice ? coin.athProvider : info.athProvider,
            athDistance: athPrice && coin.currentPrice > 0 &&
                Number.isFinite((coin.currentPrice / athPrice - 1) * 100)
                ? (coin.currentPrice / athPrice - 1) * 100
                : undefined
        };
    });
};

export const fetchMarketData = async (config?: StrategyConfig): Promise<Coin[]> => {
    let providers = [...API_PROVIDERS];
    if (config?.activeApiId) {
        const preferred = API_PROVIDERS.find(p => p.id === config.activeApiId);
        if (preferred) {
            providers = [preferred, ...providers.filter(provider => provider.id !== preferred.id)];
        }
    }

    for (const provider of providers) {
        const urls = provider.id === 'binance'
            ? [
                provider.url,
                provider.url.replace('data-api.binance.vision', 'api.binance.com'),
                provider.url.replace('data-api.binance.vision', 'api-gcp.binance.com')
            ]
            : [provider.url];
        for (const url of urls) {
            try {
                const data = await fetchWithRetry(url, 1, 10000, typeof window !== 'undefined');
                const records = provider.id === 'kucoin'
                    ? data?.data?.ticker
                    : provider.id === 'bybit'
                        ? data?.result?.list
                        : provider.id === 'coinmarketcap'
                            ? data?.data
                            : data;
                if (!Array.isArray(records)) continue;

                const mapper = provider.id === 'kucoin'
                    ? mapKuCoin
                    : provider.id === 'bybit'
                        ? mapBybit
                        : provider.id === 'coinmarketcap'
                            ? mapCoinMarketCap
                            : mapBinance;
                const uniqueCoins = new Map<string, Coin>();
                for (const record of records) {
                    const coin = mapper(record);
                    if (coin && !uniqueCoins.has(coin.id)) {
                        uniqueCoins.set(coin.id, { ...coin, marketDataProvider: provider.id });
                    }
                }
                const mappedData = [...uniqueCoins.values()].slice(0, 500);
                if (mappedData.length > 0) return await enrichMarketCoinsWithCoinGecko(mappedData);
            } catch (error) {
                console.warn(`Market data provider ${provider.name} failed:`, error);
            }
        }
    }
    
    console.error('Public market-data endpoints failed; sample assets will not be substituted.');
    return [];
};

export interface LiveMarketDepth {
    asks: OrderBookEntry[];
    bids: OrderBookEntry[];
    recentTrades: RecentTrade[];
    provider: 'binance' | 'kucoin' | 'bybit';
    fetchedAt: number;
}

export interface MarketIndexReading {
    value: number;
    classification: string;
    updatedAt: number;
    source: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

export const classifyVix = (value: number): string => {
    if (value < 15) return 'Low';
    if (value < 20) return 'Moderate';
    if (value < 30) return 'Elevated';
    return 'High';
};

export const fetchFearGreedIndex = async (): Promise<MarketIndexReading> => {
    const response: unknown = await fetchWithRetry(
        'https://api.alternative.me/fng/?limit=1&format=json',
        1,
        7000,
        false,
        'no-store'
    );
    const root = isRecord(response) ? response : null;
    const firstItem = root && Array.isArray(root.data) ? root.data[0] : null;
    const item = isRecord(firstItem) ? firstItem : null;
    const value = Number(item?.value);
    const updatedAt = Number(item?.timestamp) * 1000;
    const classification = typeof item?.value_classification === 'string'
        ? item.value_classification
        : '';
    if (!Number.isFinite(value) || value < 0 || value > 100 || !Number.isFinite(updatedAt) || updatedAt <= 0 || !classification) {
        throw new Error('Fear and Greed provider returned invalid data');
    }

    return { value, classification, updatedAt, source: 'Alternative.me' };
};

export const fetchVixIndex = async (): Promise<MarketIndexReading> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    let response: Response;
    try {
        response = await fetch('/api/market/vix', { signal: controller.signal, cache: 'no-store' });
    } finally {
        clearTimeout(timeoutId);
    }

    let body: unknown;
    try {
        body = await response.json();
    } catch {
        throw new Error(`Local VIX service returned an invalid response (${response.status})`);
    }
    const root = isRecord(body) ? body : null;
    const data = root && isRecord(root.data) ? root.data : null;
    if (!response.ok) {
        throw new Error(typeof root?.error === 'string' ? root.error : `Local VIX service failed (${response.status})`);
    }

    const value = Number(data?.value);
    const updatedAt = Number(data?.updatedAt);
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(updatedAt) || updatedAt <= 0) {
        throw new Error('VIX provider returned invalid data');
    }

    return { value, classification: classifyVix(value), updatedAt, source: 'Cboe via Yahoo Finance' };
};

type DepthProvider = LiveMarketDepth['provider'];

const normalizeDepthLevels = (levels: unknown, type: OrderBookEntry['type']): OrderBookEntry[] => {
    if (!Array.isArray(levels)) return [];

    const entries = levels.flatMap((level): OrderBookEntry[] => {
        const row = Array.isArray(level) ? level : null;
        const record = typeof level === 'object' && level !== null ? level as Record<string, unknown> : null;
        const price = Number(row?.[0] ?? record?.price);
        const amount = Number(row?.[1] ?? record?.size ?? record?.qty ?? record?.amount);
        if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(amount) || amount <= 0) return [];
        return [{ price, amount, total: 0, type, percent: 0 }];
    });

    entries.sort((left, right) => type === 'ask' ? left.price - right.price : right.price - left.price);
    let total = 0;
    for (const entry of entries) {
        total += entry.amount;
        entry.total = total;
    }
    return entries;
};

const normalizeRecentTrades = (records: unknown, provider: DepthProvider): RecentTrade[] => {
    const rows = provider === 'binance'
        ? Array.isArray(records) ? records : []
        : typeof records === 'object' && records !== null && Array.isArray((records as Record<string, unknown>).list)
            ? (records as { list: unknown[] }).list
            : Array.isArray(records) ? records : [];

    return rows.flatMap((value): { trade: RecentTrade; timestamp: number }[] => {
        if (typeof value !== 'object' || value === null) return [];
        const trade = value as Record<string, unknown>;
        const price = Number(trade.p ?? trade.price);
        const amount = Number(trade.q ?? trade.qty ?? trade.v ?? trade.size);
        const rawTime = Number(trade.T ?? trade.time ?? trade.ts);
        const timestamp = provider !== 'kucoin'
            ? rawTime
            : rawTime > 1e14
                ? rawTime / 1000
                : rawTime < 1e12
                    ? rawTime * 1000
                    : rawTime;
        if (
            !Number.isFinite(price) || price <= 0 ||
            !Number.isFinite(amount) || amount <= 0 ||
            !Number.isFinite(timestamp) || timestamp <= 0 || timestamp > 8.64e15
        ) {
            return [];
        }

        const rawSide = provider === 'binance'
            ? typeof trade.isBuyerMaker === 'boolean' ? trade.isBuyerMaker ? 'sell' : 'buy' : ''
            : String(trade.S ?? trade.side).toLowerCase();
        if (rawSide !== 'buy' && rawSide !== 'sell') return [];
        return [{
            timestamp,
            trade: {
                price,
                amount,
                time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                side: rawSide
            }
        }];
    }).sort((left, right) => right.timestamp - left.timestamp).slice(0, 30).map(({ trade }) => trade);
};

const providerOrderBookUrl = (provider: DepthProvider, symbol: string): string => {
    if (provider === 'binance') {
        return `https://data-api.binance.vision/api/v3/depth?symbol=${encodeURIComponent(symbol)}&limit=100`;
    }
    if (provider === 'bybit') {
        return `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${encodeURIComponent(symbol)}&limit=50`;
    }
    return `https://api.kucoin.com/api/v3/market/orderbook/level2_20?symbol=${encodeURIComponent(toKucoinSymbol(symbol))}`;
};

const providerRecentTradesUrl = (provider: DepthProvider, symbol: string): string => {
    if (provider === 'binance') {
        return `https://data-api.binance.vision/api/v3/trades?symbol=${encodeURIComponent(symbol)}&limit=30`;
    }
    if (provider === 'bybit') {
        return `https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=${encodeURIComponent(symbol)}&limit=30`;
    }
    return `https://api.kucoin.com/api/v1/market/histories?symbol=${encodeURIComponent(toKucoinSymbol(symbol))}`;
};

const toKucoinSymbol = (symbol: string) => {
    const quote = ['USDT', 'USDC', 'BTC', 'ETH', 'USD'].find(candidate => symbol.endsWith(candidate));
    return quote && symbol.length > quote.length
        ? `${symbol.slice(0, -quote.length)}-${quote}`
        : symbol;
};

const fetchKucoinMarketResource = async (
    resource: 'orderbook' | 'trades',
    symbol: string
): Promise<unknown> => {
    const response = await fetch(
        `/api/market/kucoin/${resource}?symbol=${encodeURIComponent(toKucoinSymbol(symbol))}`,
        { cache: 'no-store' }
    );
    let payload: unknown;
    try {
        payload = await response.json();
    } catch {
        if (!response.ok) throw new Error(`KuCoin ${resource} proxy returned HTTP ${response.status}`);
        throw new Error(`KuCoin ${resource} proxy returned invalid JSON`);
    }
    if (!response.ok) {
        const message = payload && typeof payload === 'object' && 'error' in payload
            && typeof payload.error === 'string'
            ? payload.error
            : `KuCoin ${resource} proxy returned HTTP ${response.status}`;
        throw new Error(message);
    }
    if (!payload || typeof payload !== 'object' || !('data' in payload)) {
        throw new Error(`KuCoin ${resource} proxy returned invalid data`);
    }
    return payload.data;
};

const parseProviderDepth = (response: unknown, provider: DepthProvider) => {
    if (typeof response !== 'object' || response === null) return { asks: [], bids: [] };
    const root = response as Record<string, unknown>;
    if (provider === 'binance') {
        return {
            asks: normalizeDepthLevels(root.asks, 'ask'),
            bids: normalizeDepthLevels(root.bids, 'bid')
        };
    }
    if (provider === 'bybit') {
        const book = root.retCode === 0 && typeof root.result === 'object' && root.result !== null
            ? root.result as Record<string, unknown>
            : null;
        return {
            asks: normalizeDepthLevels(book?.a, 'ask'),
            bids: normalizeDepthLevels(book?.b, 'bid')
        };
    }
    const book = root.code === '200000' && typeof root.data === 'object' && root.data !== null
        ? root.data as Record<string, unknown>
        : null;
    return {
        asks: normalizeDepthLevels(book?.asks, 'ask'),
        bids: normalizeDepthLevels(book?.bids, 'bid')
    };
};

export const fetchMarketDepth = async (
    coin: Pick<Coin, 'symbol' | 'marketDataProvider'>
): Promise<LiveMarketDepth> => {
    const symbol = coin.symbol.replace(/[\/_-]/g, '').trim().toUpperCase();
    if (!symbol || !/^[A-Z0-9]+$/.test(symbol)) {
        throw new Error(`Invalid market symbol: ${coin.symbol}`);
    }

    const providers: DepthProvider[] = ['binance', 'kucoin', 'bybit'];
    const preferredProvider = coin.marketDataProvider;
    if (providers.includes(preferredProvider as DepthProvider)) {
        providers.splice(providers.indexOf(preferredProvider as DepthProvider), 1);
        providers.unshift(preferredProvider as DepthProvider);
    }

    const failures: string[] = [];
    for (const provider of providers) {
        try {
            const response = provider === 'kucoin'
                ? await fetchKucoinMarketResource('orderbook', symbol)
                : await fetchWithRetry(providerOrderBookUrl(provider, symbol), 0, 4000, false, 'no-store');
            const { asks, bids } = parseProviderDepth(response, provider);
            if (asks.length === 0 || bids.length === 0) {
                throw new Error('The exchange returned an empty or invalid order book');
            }

            const maxTotal = Math.max(asks[asks.length - 1].total, bids[bids.length - 1].total);
            for (const entry of [...asks, ...bids]) {
                entry.percent = maxTotal > 0 ? (entry.total / maxTotal) * 100 : 0;
            }

            let recentTrades: RecentTrade[] = [];
            try {
                const tradeResponse = provider === 'kucoin'
                    ? await fetchKucoinMarketResource('trades', symbol)
                    : await fetchWithRetry(providerRecentTradesUrl(provider, symbol), 0, 4000, false, 'no-store');
                const records = provider === 'binance'
                    ? tradeResponse
                    : provider === 'bybit'
                        ? typeof tradeResponse === 'object' && tradeResponse !== null &&
                            (tradeResponse as Record<string, unknown>).retCode === 0
                            ? (tradeResponse as { result?: unknown }).result
                            : null
                        : typeof tradeResponse === 'object' && tradeResponse !== null &&
                            (tradeResponse as Record<string, unknown>).code === '200000'
                            ? (tradeResponse as { data?: unknown }).data
                            : null;
                recentTrades = normalizeRecentTrades(records, provider);
            } catch (error) {
                console.warn(`Recent trades unavailable from ${provider}:`, error);
            }

            return { asks, bids, recentTrades, provider, fetchedAt: Date.now() };
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown exchange error';
            failures.push(`${provider}: ${message}`);
        }
    }

    throw new Error(`No live order book available for ${symbol}. ${failures.join('; ')}`);
};

// --- NEW: DYNAMIC SEARCH ON API ---
export const searchCoinsOnAPI = async (query: string): Promise<Coin[]> => {
    if (!query || query.length < 2) return [];
    
    try {
        const url = 'https://data-api.binance.vision/api/v3/ticker/24hr';
        const data = await fetchWithRetry(url, 1, 5000);
        const normalizedQuery = query.replace(/USDT$/i, '').toUpperCase();
        if (Array.isArray(data)) {
            return data
                .filter((ticker: any) =>
                    typeof ticker.symbol === 'string' &&
                    ticker.symbol.endsWith('USDT') &&
                    ticker.symbol.startsWith(normalizedQuery)
                )
                .slice(0, 10)
                .map(mapBinance)
                .filter((coin): coin is Coin => coin !== null);
        }
    } catch (e) {
        console.error('Public market search failed:', e);
    }
    return [];
};

const decodeXmlText = (value: string): string => value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => {
        const point = Number.parseInt(code, 16);
        return point <= 0x10ffff ? String.fromCodePoint(point) : '';
    })
    .replace(/&#(\d+);/g, (_match, code: string) => {
        const point = Number.parseInt(code, 10);
        return point <= 0x10ffff ? String.fromCodePoint(point) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, '\'')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const readXmlElement = (xml: string, name: string): string => {
    const element = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}\\s*>`, 'i'));
    return element?.[1] ?? '';
};

const parseNewsFeed = (xml: string, providerId: string): CryptoNewsItem[] => {
    const provider = NEWS_FEED_PROVIDERS.find(item => item.id === providerId);
    if (!provider || !/<(?:rss|feed)\b/i.test(xml)) return [];

    return [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)]
        .flatMap((match, index) => {
            const itemXml = match[2];
            const title = decodeXmlText(readXmlElement(itemXml, 'title'));
            if (!title) return [];

            const linkElement = itemXml.match(/<link\b([^>]*)>([\s\S]*?)<\/link\s*>/i);
            const selfClosingLink = itemXml.match(/<link\b([^>]*)\/\s*>/i);
            const linkAttributes = linkElement?.[1] ?? selfClosingLink?.[1] ?? '';
            const href = linkAttributes.match(/\bhref=["']([^"']+)["']/i)?.[1];
            const linkText = decodeXmlText(linkElement?.[2] ?? '');
            let url: string | undefined;
            try {
                const candidate = new URL(href ?? linkText);
                if (candidate.protocol === 'https:' || candidate.protocol === 'http:') {
                    url = candidate.href;
                }
            } catch {
                url = undefined;
            }

            const guid = decodeXmlText(readXmlElement(itemXml, 'guid') || readXmlElement(itemXml, 'id'));
            return [{
                id: `${providerId}:${guid || url || `${title}:${index}`}`,
                title,
                source: provider.name,
                url
            }];
        })
        .slice(0, 30);
};

export const fetchCryptoNews = async (
    providerOrder: string[] = NEWS_FEED_PROVIDERS.map(provider => provider.id)
): Promise<CryptoNewsItem[]> => {
    const providers = [...new Set(providerOrder.filter(provider =>
        NEWS_FEED_PROVIDERS.some(source => source.id === provider)
    ))];
    if (providers.length === 0) throw new Error('No valid news providers are configured.');

    const failures: string[] = [];
    for (const provider of providers) {
        const source = NEWS_FEED_PROVIDERS.find(item => item.id === provider)!;
        try {
            const response = await fetch(
                `/api/market/news?provider=${encodeURIComponent(provider)}`,
                { cache: 'no-store' }
            );
            let payload: unknown;
            try {
                payload = await response.json();
            } catch {
                throw new Error(`News provider ${source.name} returned invalid JSON.`);
            }
            if (!response.ok) {
                const message = payload && typeof payload === 'object' && 'error' in payload &&
                    typeof payload.error === 'string'
                    ? payload.error
                    : `News provider ${source.name} returned HTTP ${response.status}`;
                throw new Error(message);
            }
            const xml = payload && typeof payload === 'object' && 'data' in payload &&
                payload.data && typeof payload.data === 'object' &&
                'xml' in payload.data && typeof payload.data.xml === 'string'
                ? payload.data.xml
                : '';
            const items = parseNewsFeed(xml, provider);
            if (items.length === 0) throw new Error(`News provider ${source.name} returned no valid headlines.`);
            return items;
        } catch (error) {
            failures.push(error instanceof Error ? error.message : `News provider ${source.name} failed.`);
        }
    }

    throw new Error(failures.join('; '));
};

// --- ECONOMIC CALENDAR FETCHING ---
export const fetchEconomicEvents = async (
    customUrl?: string | string[],
    now = Date.now()
): Promise<EconomicEvent[]> => {
    if (!customUrl) return [];
    const sourceUrls = [...new Set((Array.isArray(customUrl) ? customUrl : [customUrl])
        .map(url => url.trim())
        .filter(Boolean))];
    if (sourceUrls.length === 0) return [];

    const failures: Error[] = [];
    for (const sourceUrl of sourceUrls) {
        try {
            let data: unknown;
            if (sourceUrl === DEFAULT_ECONOMIC_CALENDAR_URL) {
                const response = await fetch('/api/market/economic-calendar', { cache: 'no-store' });
                let payload: unknown;
                try {
                    payload = await response.json();
                } catch {
                    throw new Error('Economic calendar endpoint returned invalid JSON.');
                }
                if (!response.ok) {
                    const message = payload && typeof payload === 'object' && 'error' in payload
                        && typeof payload.error === 'string'
                        ? payload.error
                        : `Economic calendar endpoint returned HTTP ${response.status}`;
                    throw new Error(message);
                }
                data = payload && typeof payload === 'object' && 'data' in payload
                    ? payload.data
                    : undefined;
            } else {
                data = await fetchWithRetry(sourceUrl, 0, 5000, false, 'no-store');
            }
            if (!Array.isArray(data)) {
                throw new Error('Economic calendar feed returned an unsupported format.');
            }

            const events = data.flatMap((item): (EconomicEvent & { timestamp: number })[] => {
                if (!item || typeof item !== 'object') return [];
                const event = item as Record<string, unknown>;
                const dateValue = typeof event.date === 'string'
                    ? event.date
                    : typeof event.time === 'string'
                        ? event.time
                        : null;
                const title = typeof event.title === 'string'
                    ? event.title
                    : typeof event.name === 'string'
                        ? event.name
                        : null;
                const currency = typeof event.country === 'string'
                    ? event.country
                    : typeof event.currency === 'string'
                        ? event.currency
                        : null;
                const timestamp = dateValue ? Date.parse(dateValue) : NaN;
                if (!dateValue || !title || !currency || !Number.isFinite(timestamp)) return [];

                const impact = event.impact === 'High' || event.impact === 'Medium' || event.impact === 'Low'
                    ? event.impact
                    : 'Low';
                return [{ time: dateValue, currency, event: title, impact, timestamp }];
            });

            if (data.length > 0 && events.length === 0) {
                throw new Error('Economic calendar feed contained no recognizable events.');
            }

            return events
                .filter(event => event.timestamp >= now)
                .sort((left, right) => left.timestamp - right.timestamp)
                .slice(0, 5)
                .map(({ timestamp: _timestamp, ...event }) => event);
        } catch (error) {
            failures.push(error instanceof Error ? error : new Error('Economic calendar source failed.'));
        }
    }

    if (failures.length === 1) throw failures[0];
    throw new Error(`All configured economic calendar sources failed: ${failures.map(error => error.message).join('; ')}`);
};

// --- CANDLE HISTORY HELPERS ---

const mapBinanceInterval = (tf: TimeFrame): string => {
    switch(tf) {
        case TimeFrame.M1: return '1m';
        case TimeFrame.M15: return '15m';
        case TimeFrame.H1: return '1h';
        case TimeFrame.H4: return '4h';
        case TimeFrame.D1: return '1d';
        case TimeFrame.W1: return '1w';
        case TimeFrame.MN1: return '1M'; 
        default: return '1h';
    }
};

const mapKuCoinInterval = (tf: TimeFrame): string | null => {
    switch (tf) {
        case TimeFrame.M1: return '1min';
        case TimeFrame.M15: return '15min';
        case TimeFrame.H1: return '1hour';
        case TimeFrame.H4: return '4hour';
        case TimeFrame.D1: return '1day';
        case TimeFrame.W1: return '1week';
        case TimeFrame.MN1: return '1month';
        default: return null;
    }
};

const mapBybitInterval = (tf: TimeFrame): string | null => {
    switch (tf) {
        case TimeFrame.M1: return '1';
        case TimeFrame.M15: return '15';
        case TimeFrame.H1: return '60';
        case TimeFrame.H4: return '240';
        case TimeFrame.D1: return 'D';
        case TimeFrame.W1: return 'W';
        case TimeFrame.MN1: return 'M';
        default: return null;
    }
};

const formatCandleTime = (timestamp: number): string =>
    new Date(timestamp).toLocaleString([], {
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });

// --- REAL CANDLE FETCHING LOGIC (With Failover) ---
export const fetchCandleHistory = async (
    coin: Pick<Coin, 'id' | 'symbol' | 'currentPrice'>,
    timeFrame: TimeFrame,
    requestedLimit = 300,
    options: { allowSimulatedFallback?: boolean; scannerMode?: boolean; preferredApiId?: string; allowShortHistory?: boolean } = {}
): Promise<Candle[]> => {
    const symbol = coin.symbol.replace('/', '').toUpperCase(); 
    const minimumLimit = options.allowShortHistory ? 2 : 150;
    const limit = Math.max(minimumLimit, Math.min(1000, Math.floor(requestedLimit)));
    const retries = options.scannerMode ? 0 : 1;
    const timeout = options.scannerMode ? 2500 : 3000;
    const candleProviders = ['binance', 'kucoin', 'bybit', 'kraken'];
    const preferredApiId = options.preferredApiId;
    const providerOrder = preferredApiId && candleProviders.includes(preferredApiId)
        ? [preferredApiId, ...candleProviders.filter(provider => provider !== preferredApiId)]
        : candleProviders;
    const krakenIntervals: Partial<Record<TimeFrame, number>> = {
        [TimeFrame.M1]: 1,
        [TimeFrame.M15]: 15,
        [TimeFrame.H1]: 60,
        [TimeFrame.H4]: 240,
        [TimeFrame.D1]: 1440,
        [TimeFrame.W1]: 10080
    };
    for (const provider of providerOrder) {
        try {
            if (provider === 'binance') {
                const interval = mapBinanceInterval(timeFrame);
                const bases = [
                    'https://data-api.binance.vision',
                    'https://api.binance.com',
                    'https://api-gcp.binance.com'
                ];
                for (const base of bases) {
                    try {
                        const url = `${base}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
                        const data = await fetchWithRetry(url, retries, timeout, false);
                        if (Array.isArray(data) && data.length > 0) {
                            return data.map((row: any[]) => ({
                                time: formatCandleTime(Number(row[0])),
                                timestamp: Number(row[0]),
                                open: Number(row[1]),
                                high: Number(row[2]),
                                low: Number(row[3]),
                                close: Number(row[4]),
                                volume: Number(row[5]),
                                comparisonClose: Number(row[4])
                            }));
                        }
                    } catch {
                        continue;
                    }
                }
            } else if (provider === 'kucoin') {
                const type = mapKuCoinInterval(timeFrame);
                if (!type) continue;
                const endAt = Math.floor(Date.now() / 1000);
                const startAt = endAt - Math.ceil(limit * getCandleDuration(timeFrame) / 1000);
                const url = `https://api.kucoin.com/api/v1/market/candles?symbol=${symbol.replace(/USDT$/, '-USDT')}&type=${type}&startAt=${startAt}&endAt=${endAt}`;
                const data = await fetchWithRetry(url, retries, timeout, !options.scannerMode);
                if (data?.code === '200000' && Array.isArray(data.data) && data.data.length > 0) {
                    return data.data.slice(-limit).map((row: any[]) => ({
                        time: formatCandleTime(Number(row[0]) * 1000),
                        timestamp: Number(row[0]) * 1000,
                        open: Number(row[1]),
                        high: Number(row[3]),
                        low: Number(row[4]),
                        close: Number(row[2]),
                        volume: Number(row[5]),
                        comparisonClose: Number(row[2])
                    })).sort((left: Candle, right: Candle) => left.timestamp - right.timestamp);
                }
            } else if (provider === 'bybit') {
                const interval = mapBybitInterval(timeFrame);
                if (!interval) continue;
                const url = `https://api.bybit.com/v5/market/kline?category=spot&symbol=${symbol}&interval=${interval}&limit=${limit}`;
                const data = await fetchWithRetry(url, retries, timeout, !options.scannerMode);
                const rows = data?.retCode === 0 ? data.result?.list : null;
                if (Array.isArray(rows) && rows.length > 0) {
                    return rows.map((row: any[]) => ({
                        time: formatCandleTime(Number(row[0])),
                        timestamp: Number(row[0]),
                        open: Number(row[1]),
                        high: Number(row[2]),
                        low: Number(row[3]),
                        close: Number(row[4]),
                        volume: Number(row[5]),
                        comparisonClose: Number(row[4])
                    })).sort((left: Candle, right: Candle) => left.timestamp - right.timestamp);
                }
            } else {
                const interval = krakenIntervals[timeFrame];
                if (!interval) continue;
                const baseSymbol = symbol.replace(/USDT$/, '');
                const krakenBase = baseSymbol === 'BTC' ? 'XBT' : baseSymbol;
                const since = options.allowShortHistory
                    ? `&since=${Math.floor(Date.now() / 1000) - Math.ceil(limit * getCandleDuration(timeFrame) / 1000)}`
                    : '';
                const url = `https://api.kraken.com/0/public/OHLC?pair=${krakenBase}USD&interval=${interval}${since}`;
                const data = await fetchWithRetry(url, retries, timeout, !options.scannerMode);
                const result = data?.result;
                const pairKey = result && Object.keys(result).find(key => key !== 'last');
                const rows = pairKey ? result[pairKey] : null;
                if (Array.isArray(rows) && rows.length > 0 && (!data.error || data.error.length === 0)) {
                    return rows.slice(-limit).map((row: any[]) => ({
                        time: formatCandleTime(Number(row[0]) * 1000),
                        timestamp: Number(row[0]) * 1000,
                        open: Number(row[1]),
                        high: Number(row[2]),
                        low: Number(row[3]),
                        close: Number(row[4]),
                        volume: Number(row[6]),
                        comparisonClose: Number(row[4])
                    }));
                }
            }
        } catch {
            continue;
        }
    }

    if (options.allowSimulatedFallback === true) {
        return generateCandles(coin.symbol, coin.currentPrice, limit, timeFrame)
            .map(candle => ({ ...candle, dataQuality: 'simulated' }));
    }

    return [];
};
