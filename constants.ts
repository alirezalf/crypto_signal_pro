
export const APP_INFO = {
    name: 'CryptoSignal Pro',
    version: '2.5.0',
    author: 'Alireza Labaf',
    email: 'alirezalfgpt1@gmail.com',
    phone: '+98 919 660 0545',
    year: new Date().getFullYear()
};

export const DEFAULT_ECONOMIC_CALENDAR_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';

export const NEWS_FEED_PROVIDERS = [
    { id: 'coindesk', name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
    { id: 'cointelegraph', name: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
    { id: 'cryptoslate', name: 'CryptoSlate', url: 'https://cryptoslate.com/feed/' }
] as const;

export const DEFAULT_NEWS_PROVIDER_ID = NEWS_FEED_PROVIDERS[0].id;
export const DEFAULT_NEWS_FALLBACK_PROVIDER_IDS = NEWS_FEED_PROVIDERS
    .slice(1)
    .map(provider => provider.id);

export const API_PROVIDERS = [
    {
        id: 'binance',
        name: 'Binance Spot',
        url: 'https://data-api.binance.vision/api/v3/ticker/24hr',
        description: 'قیمت و حجم بازار اسپات؛ رایگان و بدون کلید. ممکن است در بعضی مناطق محدود باشد.'
    },
    {
        id: 'kucoin',
        name: 'KuCoin Spot',
        url: 'https://api.kucoin.com/api/v1/market/allTickers',
        description: 'تیکرهای بازار اسپات؛ رایگان و بدون حساب یا کلید API.'
    },
    {
        id: 'bybit',
        name: 'Bybit Spot',
        url: 'https://api.bybit.com/v5/market/tickers?category=spot',
        description: 'تیکرهای بازار اسپات؛ رایگان و بدون حساب یا کلید API.'
    },
    {
        id: 'coinmarketcap',
        name: 'CoinMarketCap Public',
        url: 'https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?start=1&limit=250&convert=USD',
        description: 'دادهٔ تجمیعی بازار؛ دسترسی عمومی رایگان و بدون کلید، با محدودیت نرخ درخواست.'
    }
];

export const EXCHANGES = [
    { id: 'binance', name: 'Binance', status: 'Operational' },
    { id: 'kucoin', name: 'KuCoin', status: 'Operational' },
    { id: 'bybit', name: 'Bybit', status: 'Maintenance' },
    { id: 'mexc', name: 'MEXC', status: 'Operational' },
    { id: 'coinex', name: 'CoinEx', status: 'Operational' },
];

