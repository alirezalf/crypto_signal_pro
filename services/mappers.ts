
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

const finiteNumber = (value: unknown): number | undefined => {
    if (value === null || value === undefined || value === '') return undefined;
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
};

const formatCompactUsd = (value: number | undefined): string | undefined => {
    if (value === undefined || value < 0) return undefined;
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

const calculateMarketCapToFdv = (marketCap: unknown, fullyDilutedValuation: unknown): number | undefined => {
    const cap = finiteNumber(marketCap);
    const valuation = finiteNumber(fullyDilutedValuation);
    if (!cap || cap <= 0 || !valuation || valuation <= 0) return undefined;
    const ratio = (cap / valuation) * 100;
    return Number.isFinite(ratio) ? ratio : undefined;
};

const calculateAthDistance = (currentPrice: number, ath: unknown): number | undefined => {
    const allTimeHigh = finiteNumber(ath);
    if (!allTimeHigh || allTimeHigh <= 0) return undefined;
    const distance = ((currentPrice / allTimeHigh) - 1) * 100;
    return Number.isFinite(distance) ? distance : undefined;
};

// --- MAPPERS ---
export const mapCoinGecko = (data: any): Coin | null => {
    if (typeof data?.symbol !== 'string') return null;
    const currentPrice = finiteNumber(data.current_price);
    const change = finiteNumber(data.price_change_percentage_24h);
    if (!currentPrice || currentPrice <= 0 || change === undefined) return null;

    const history = Array.isArray(data.sparkline_in_7d?.price)
        ? data.sparkline_in_7d.price.filter((price: unknown) =>
            typeof price === 'number' && Number.isFinite(price) && price > 0
        )
        : [];

    return {
        id: data.id,
        symbol: data.symbol.toUpperCase() + 'USDT',
        name: data.name,
        category: detectCategory(data.symbol),
        logo: data.image,
        currentPrice,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        history,
        historySource: history.length > 1 ? 'live' : undefined,
        marketCap: formatCompactUsd(finiteNumber(data.market_cap)),
        marketCapProvider: finiteNumber(data.market_cap) !== undefined ? 'coingecko' : undefined,
        vol24h: formatCompactUsd(finiteNumber(data.total_volume)),
        marketCapToFdv: calculateMarketCapToFdv(data.market_cap, data.fully_diluted_valuation),
        athPrice: finiteNumber(data.ath),
        athProvider: finiteNumber(data.ath) !== undefined ? 'coingecko' : undefined,
        athDistance: calculateAthDistance(currentPrice, data.ath)
    };
};

export const mapBinance = (data: any): Coin | null => {
    if (typeof data.symbol !== 'string' || !data.symbol.endsWith('USDT')) return null;
    const currentPrice = finiteNumber(data.lastPrice);
    const change = finiteNumber(data.priceChangePercent);
    if (!currentPrice || currentPrice <= 0 || change === undefined) return null;
    const tradeCount = finiteNumber(data.count);

    const symbolBase = data.symbol.replace('USDT','').toLowerCase();

    return {
        id: data.symbol, 
        symbol: data.symbol,
        name: data.symbol.replace('USDT', ''),
        category: detectCategory(symbolBase), 
        logo: `https://assets.coincap.io/assets/icons/${symbolBase}@2x.png`,
        currentPrice,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        history: [],
        vol24h: formatCompactUsd(finiteNumber(data.quoteVolume)),
        tradeCount24h: tradeCount !== undefined && tradeCount >= 0 && Number.isInteger(tradeCount)
            ? tradeCount
            : undefined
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
    const currentPrice = finiteNumber(usdQuote?.price);
    const change = finiteNumber(usdQuote?.percent_change_24h);
    if (!usdQuote || !currentPrice || currentPrice <= 0 || change === undefined) return null;

    const symbol = `${data.symbol.toUpperCase()}USDT`;
    const mapped = mapBinance({
        symbol,
        lastPrice: currentPrice,
        priceChangePercent: change,
        quoteVolume: usdQuote.volume_24h
    });
    if (!mapped) return null;

    return {
        ...mapped,
        id: symbol,
        name: data.name || mapped.name,
        logo: data.logo || mapped.logo,
        marketCap: formatCompactUsd(finiteNumber(usdQuote.market_cap)),
        marketCapProvider: finiteNumber(usdQuote.market_cap) !== undefined ? 'coinmarketcap' : undefined,
        marketCapToFdv: calculateMarketCapToFdv(usdQuote.market_cap, usdQuote.fully_diluted_market_cap),
        dominance: finiteNumber(usdQuote.market_cap_dominance),
        athPrice: finiteNumber(usdQuote.ath ?? data.ath),
        athProvider: finiteNumber(usdQuote.ath ?? data.ath) !== undefined ? 'coinmarketcap' : undefined,
        athDistance: calculateAthDistance(currentPrice, usdQuote.ath ?? data.ath)
    };
};

export const mapCoinCap = (data: any): Coin | null => {
    if (typeof data?.symbol !== 'string') return null;
    const currentPrice = finiteNumber(data.priceUsd);
    const change = finiteNumber(data.changePercent24Hr);
    if (!currentPrice || currentPrice <= 0 || change === undefined) return null;

    const symbolBase = data.symbol.toLowerCase();

    return {
        id: data.id,
        symbol: data.symbol + 'USDT',
        name: data.name,
        category: detectCategory(symbolBase),
        logo: `https://assets.coincap.io/assets/icons/${symbolBase}@2x.png`,
        currentPrice,
        priceSource: 'live',
        priceUpdatedAt: Date.now(),
        change24h: change,
        history: [],
        marketCap: formatCompactUsd(finiteNumber(data.marketCapUsd)),
        marketCapProvider: finiteNumber(data.marketCapUsd) !== undefined ? 'coincap' : undefined,
        vol24h: formatCompactUsd(finiteNumber(data.volumeUsd24Hr)),
        marketCapToFdv: calculateMarketCapToFdv(
            data.marketCapUsd,
            finiteNumber(data.priceUsd) && finiteNumber(data.maxSupply)
                ? Number(data.priceUsd) * Number(data.maxSupply)
                : undefined
        )
    };
};
