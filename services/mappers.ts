
import { Coin } from '../types';

// --- CATEGORY DETECTION LOGIC ---
export const detectCategory = (symbol: string): Coin['category'] => {
    const s = symbol.toLowerCase().replace('usdt', '').replace('perp', '');
    if (['doge', 'pepe', 'shib', 'bonk', 'floki', 'wif', 'bome', 'meme', 'dogs', 'sats', 'ordi', 'people', 'turbo', 'ladys', 'coq', 'myro', 'wen', 'mog', 'brett', 'popcat'].includes(s)) return 'Meme';
    if (['eth', 'sol', 'ada', 'avax', 'bnb', 'dot', 'near', 'atom', 'ftm', 'hbar', 'apt', 'sui', 'sei', 'inj', 'kas', 'algo', 'ton', 'mina', 'egld', 'xtz', 'eos', 'flow', 'vet', 'icp', 'trx', 'matic', 'pol'].includes(s)) return 'Layer1';
    if (['fet', 'rndr', 'agix', 'ocean', 'tao', 'wld', 'grt', 'akt', 'rlc', 'nmr', 'theta', 'rose', 'jasmy', 'glm', 'pha', 'arkm', 'nfp', 'ai', 'xai', 'ocean', 'agix'].includes(s)) return 'AI';
    if (['uni', 'aave', 'mkr', 'snx', 'comp', 'crv', '1inch', 'sushi', 'cake', 'rune', 'dydx', 'ldo', 'fxs', 'gmx', 'pendle', 'cvx', 'jup', 'ray', 'pyth', 'perp', 'inj'].includes(s)) return 'DeFi';
    if (['mana', 'sand', 'axs', 'gala', 'ape', 'imx', 'enj', 'ilv', 'super', 'high', 'pixel', 'magic', 'ygg', 'gmt', 'alice', 'tlm', 'ron', 'beam', 'pyr', 'mbox'].includes(s)) return 'Metaverse';
    return 'Major';
};

// --- MAPPERS ---
export const mapCoinGecko = (data: any): Coin => {
    const change = data.price_change_percentage_24h || 0;
    const history = Array.isArray(data.sparkline_in_7d?.price)
        ? data.sparkline_in_7d.price.filter((price: unknown) =>
            typeof price === 'number' && Number.isFinite(price) && price > 0
        )
        : [];
    const isBullish = change > 0;
    const rsi = isBullish ? 50 + (Math.abs(change) * 5) : 50 - (Math.abs(change) * 5);
    const clampedRSI = Math.max(10, Math.min(90, rsi));
    
    return {
        id: data.id,
        symbol: data.symbol.toUpperCase() + 'USDT',
        name: data.name,
        category: detectCategory(data.symbol),
        logo: data.image,
        currentPrice: Number(data.current_price),
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        spread: Number(data.current_price) * 0.001,
        history,
        historySource: history.length > 1 ? 'live' : undefined,
        marketCap: (data.market_cap / 1e9).toFixed(2) + 'B',
        vol24h: (data.total_volume / 1e6).toFixed(1) + 'M',
        dominance: 0,
        sentiment: change > 2 ? 'Bullish' : change < -2 ? 'Bearish' : 'Neutral',
        trend: change > 0 ? 'Uptrend' : 'Downtrend',
        whaleActivity: data.total_volume > 1000000000 ? 'High' : 'Normal',
        technicalRating: clampedRSI > 70 ? 'Strong Buy' : clampedRSI < 30 ? 'Strong Sell' : 'Neutral',
        fundamentalScore: 50 + (Math.random() * 40),
        volatility: Math.abs(change) > 5 ? 'High' : 'Medium',
        suitability: Math.abs(change) > 10 ? 'Scalp' : 'Swing',
        rsi14: Math.floor(clampedRSI),
        nextSupport: Number(data.current_price) * 0.95,
        nextResistance: Number(data.current_price) * 1.05,
        athDistance: data.ath_change_percentage || 0,
        holdersChange: 0,
        prediction1d: Number(data.current_price) * (isBullish ? 1.02 : 0.98),
        prediction1w: Number(data.current_price) * (isBullish ? 1.08 : 0.92)
    };
};

export const mapBinance = (data: any): Coin | null => {
    if (typeof data.symbol !== 'string' || !data.symbol.endsWith('USDT')) return null;
    const currentPrice = parseFloat(data.lastPrice);
    const change = parseFloat(data.priceChangePercent);
    const isBullish = change > 0;
    const symbolBase = data.symbol.replace('USDT','').toLowerCase();

    return {
        id: data.symbol, 
        symbol: data.symbol,
        name: data.symbol.replace('USDT', ''),
        category: detectCategory(symbolBase), 
        logo: `https://assets.coincap.io/assets/icons/${symbolBase}@2x.png`,
        currentPrice: currentPrice,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        spread: currentPrice * 0.0001,
        history: [],
        marketCap: 'N/A',
        vol24h: (parseFloat(data.quoteVolume) / 1e6).toFixed(1) + 'M',
        dominance: 0,
        sentiment: isBullish ? 'Bullish' : 'Bearish',
        trend: isBullish ? 'Uptrend' : 'Downtrend',
        whaleActivity: parseFloat(data.quoteVolume) > 100000000 ? 'High' : 'Normal',
        technicalRating: change > 5 ? 'Strong Buy' : 'Neutral',
        fundamentalScore: 70,
        volatility: Math.abs(change) > 3 ? 'High' : 'Low',
        suitability: 'Scalp',
        rsi14: 50 + change,
        nextSupport: currentPrice * 0.98,
        nextResistance: currentPrice * 1.02,
        athDistance: 0,
        holdersChange: 0,
        prediction1d: currentPrice * (isBullish ? 1.02 : 0.98),
        prediction1w: currentPrice * (isBullish ? 1.08 : 0.92)
    };
};

export const mapKuCoin = (data: any): Coin | null => {
    if (typeof data.symbol !== 'string' || !data.symbol.endsWith('-USDT')) return null;
    return mapBinance({
        symbol: data.symbol.replace('-', ''),
        lastPrice: data.last,
        priceChangePercent: Number(data.changeRate) * 100,
        quoteVolume: data.volValue
    });
};

export const mapBybit = (data: any): Coin | null => {
    if (typeof data.symbol !== 'string' || !data.symbol.endsWith('USDT')) return null;
    return mapBinance({
        symbol: data.symbol,
        lastPrice: data.lastPrice,
        priceChangePercent: Number(data.price24hPcnt) * 100,
        quoteVolume: data.turnover24h
    });
};

export const mapCoinMarketCap = (data: any): Coin | null => {
    if (typeof data.symbol !== 'string' || !data.quote) return null;
    const quotes = Array.isArray(data.quote) ? data.quote : Object.values(data.quote);
    const usdQuote = quotes.find((quote: any) => quote?.symbol === 'USD') ?? quotes[0];
    if (!usdQuote || !Number.isFinite(Number(usdQuote.price))) return null;

    const symbol = `${data.symbol.toUpperCase()}USDT`;
    const mapped = mapBinance({
        symbol,
        lastPrice: usdQuote.price,
        priceChangePercent: usdQuote.percent_change_24h ?? 0,
        quoteVolume: usdQuote.volume_24h ?? 0
    });
    if (!mapped) return null;

    return {
        ...mapped,
        id: symbol,
        name: data.name || mapped.name,
        logo: data.logo || mapped.logo,
        marketCap: Number.isFinite(Number(usdQuote.market_cap))
            ? `${(Number(usdQuote.market_cap) / 1e9).toFixed(2)}B`
            : mapped.marketCap,
        dominance: Number(usdQuote.market_cap_dominance) || 0
    };
};

export const mapCoinCap = (data: any): Coin => {
    const currentPrice = parseFloat(data.priceUsd);
    const change = parseFloat(data.changePercent24Hr);
    const isBullish = change > 0;
    const symbolBase = data.symbol.toLowerCase();

    return {
        id: data.id,
        symbol: data.symbol + 'USDT',
        name: data.name,
        category: detectCategory(symbolBase),
        logo: `https://assets.coincap.io/assets/icons/${symbolBase}@2x.png`,
        currentPrice: currentPrice,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        spread: currentPrice * 0.001,
        history: [],
        marketCap: (parseFloat(data.marketCapUsd) / 1e9).toFixed(2) + 'B',
        vol24h: (parseFloat(data.volumeUsd24Hr) / 1e6).toFixed(1) + 'M',
        dominance: 0,
        sentiment: isBullish ? 'Bullish' : 'Bearish',
        trend: isBullish ? 'Uptrend' : 'Downtrend',
        whaleActivity: 'Normal',
        technicalRating: 'Neutral',
        fundamentalScore: 65,
        volatility: 'Medium',
        suitability: 'Swing',
        rsi14: 50,
        nextSupport: currentPrice * 0.9,
        nextResistance: currentPrice * 1.1,
        athDistance: 0,
        holdersChange: 0,
        prediction1d: currentPrice * (isBullish ? 1.02 : 0.98),
        prediction1w: currentPrice * (isBullish ? 1.08 : 0.92)
    };
};
