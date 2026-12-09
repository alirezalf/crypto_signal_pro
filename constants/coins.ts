
import { Coin } from '../types';

// Helper to generate history (moved from mockData)
const generateHistory = (price: number) => {
    return Array.from({length: 300}, () => price * (1 + (Math.random() - 0.5) * 0.1));
}

// Helper to generate extended data (moved from mockData)
const enrichCoin = (base: any): Coin => {
    const isBullish = base.change24h > 0;
    const predFactor1d = isBullish ? (1 + Math.random() * 0.03) : (1 - Math.random() * 0.03);
    const predFactor1w = isBullish ? (1 + Math.random() * 0.10) : (1 - Math.random() * 0.10);

    return {
        ...base,
        priceSource: 'mock',
        historySource: 'mock',
        marketCap: (Math.random() * 500 + 1).toFixed(1) + 'B',
        vol24h: (Math.random() * 20 + 0.1).toFixed(1) + 'M',
        dominance: parseFloat((Math.random() * 5).toFixed(1)),
        sentiment: isBullish ? 'Bullish' : 'Bearish',
        trend: isBullish ? 'Uptrend' : 'Downtrend',
        whaleActivity: Math.random() > 0.7 ? 'High' : 'Normal',
        technicalRating: isBullish ? (base.change24h > 5 ? 'Strong Buy' : 'Buy') : (base.change24h < -5 ? 'Strong Sell' : 'Sell'),
        fundamentalScore: Math.floor(Math.random() * 40) + 50,
        volatility: Math.random() > 0.5 ? 'High' : 'Medium',
        suitability: Math.random() > 0.5 ? 'Swing' : 'Scalp',
        rsi14: Math.floor(Math.random() * 60) + 20,
        nextSupport: base.currentPrice * 0.9,
        nextResistance: base.currentPrice * 1.1,
        athDistance: -(Math.floor(Math.random() * 30) + 5),
        holdersChange: (Math.random() - 0.3) * 5,
        prediction1d: base.currentPrice * predFactor1d,
        prediction1w: base.currentPrice * predFactor1w,
        history: generateHistory(base.currentPrice)
    };
};

// --- EXPANDED COIN LIST (95 Items - 15+ per Category) ---
export const MOCK_COINS: Coin[] = [
  // --- MAJOR (15) ---
  enrichCoin({ id: 'BTC', symbol: 'BTCUSDT', name: 'Bitcoin', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/btc@2x.png', currentPrice: 64230, change24h: 2.4 }),
  enrichCoin({ id: 'ETH', symbol: 'ETHUSDT', name: 'Ethereum', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/eth@2x.png', currentPrice: 3450, change24h: 1.1 }),
  enrichCoin({ id: 'BNB', symbol: 'BNBUSDT', name: 'Binance Coin', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/bnb@2x.png', currentPrice: 590, change24h: 0.2 }),
  enrichCoin({ id: 'XRP', symbol: 'XRPUSDT', name: 'Ripple', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/xrp@2x.png', currentPrice: 0.62, change24h: -1.2 }),
  enrichCoin({ id: 'SOL', symbol: 'SOLUSDT', name: 'Solana', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/sol@2x.png', currentPrice: 145, change24h: 3.5 }),
  enrichCoin({ id: 'ADA', symbol: 'ADAUSDT', name: 'Cardano', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/ada@2x.png', currentPrice: 0.45, change24h: 0.5 }),
  enrichCoin({ id: 'AVAX', symbol: 'AVAXUSDT', name: 'Avalanche', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/avax@2x.png', currentPrice: 35.2, change24h: 3.1 }),
  enrichCoin({ id: 'DOT', symbol: 'DOTUSDT', name: 'Polkadot', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/dot@2x.png', currentPrice: 7.2, change24h: -0.8 }),
  enrichCoin({ id: 'LINK', symbol: 'LINKUSDT', name: 'Chainlink', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/link@2x.png', currentPrice: 18.5, change24h: 1.5 }),
  enrichCoin({ id: 'MATIC', symbol: 'MATICUSDT', name: 'Polygon', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/matic@2x.png', currentPrice: 0.75, change24h: -2.1 }),
  enrichCoin({ id: 'TON', symbol: 'TONUSDT', name: 'Toncoin', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/ton@2x.png', currentPrice: 6.8, change24h: 4.2 }),
  enrichCoin({ id: 'LTC', symbol: 'LTCUSDT', name: 'Litecoin', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/ltc@2x.png', currentPrice: 85, change24h: 0.4 }),
  enrichCoin({ id: 'BCH', symbol: 'BCHUSDT', name: 'Bitcoin Cash', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/bch@2x.png', currentPrice: 450, change24h: 1.2 }),
  enrichCoin({ id: 'TRX', symbol: 'TRXUSDT', name: 'Tron', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/trx@2x.png', currentPrice: 0.12, change24h: 0.1 }),
  enrichCoin({ id: 'ETC', symbol: 'ETCUSDT', name: 'Ethereum Classic', category: 'Major', logo: 'https://assets.coincap.io/assets/icons/etc@2x.png', currentPrice: 28, change24h: -1.5 }),

  // --- AI (15) ---
  enrichCoin({ id: 'FET', symbol: 'FETUSDT', name: 'Fetch.ai', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/fet@2x.png', currentPrice: 2.1, change24h: 12.5 }),
  enrichCoin({ id: 'RNDR', symbol: 'RNDRUSDT', name: 'Render', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/rndr@2x.png', currentPrice: 10.2, change24h: 8.4 }),
  enrichCoin({ id: 'AGIX', symbol: 'AGIXUSDT', name: 'SingularityNET', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/agix@2x.png', currentPrice: 0.95, change24h: 15.2 }),
  enrichCoin({ id: 'OCEAN', symbol: 'OCEANUSDT', name: 'Ocean Protocol', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/ocean@2x.png', currentPrice: 1.1, change24h: 6.7 }),
  enrichCoin({ id: 'TAO', symbol: 'TAOUSDT', name: 'Bittensor', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/tao@2x.png', currentPrice: 580, change24h: 4.5 }),
  enrichCoin({ id: 'WLD', symbol: 'WLDUSDT', name: 'Worldcoin', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/wld@2x.png', currentPrice: 5.8, change24h: -3.2 }),
  enrichCoin({ id: 'GRT', symbol: 'GRTUSDT', name: 'The Graph', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/grt@2x.png', currentPrice: 0.32, change24h: 2.1 }),
  enrichCoin({ id: 'AKT', symbol: 'AKTUSDT', name: 'Akash Network', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/akt@2x.png', currentPrice: 4.5, change24h: 9.1 }),
  enrichCoin({ id: 'RLC', symbol: 'RLCUSDT', name: 'iExec RLC', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/rlc@2x.png', currentPrice: 3.2, change24h: 1.8 }),
  enrichCoin({ id: 'NMR', symbol: 'NMRUSDT', name: 'Numeraire', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/nmr@2x.png', currentPrice: 28, change24h: 0.5 }),
  enrichCoin({ id: 'THETA', symbol: 'THETAUSDT', name: 'Theta Network', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/theta@2x.png', currentPrice: 2.5, change24h: -1.1 }),
  enrichCoin({ id: 'ROSE', symbol: 'ROSEUSDT', name: 'Oasis Network', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/rose@2x.png', currentPrice: 0.12, change24h: 3.3 }),
  enrichCoin({ id: 'JASMY', symbol: 'JASMYUSDT', name: 'JasmyCoin', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/jasmy@2x.png', currentPrice: 0.02, change24h: 7.8 }),
  enrichCoin({ id: 'GLM', symbol: 'GLMUSDT', name: 'Golem', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/glm@2x.png', currentPrice: 0.55, change24h: 2.4 }),
  enrichCoin({ id: 'PHA', symbol: 'PHAUSDT', name: 'Phala Network', category: 'AI', logo: 'https://assets.coincap.io/assets/icons/pha@2x.png', currentPrice: 0.22, change24h: 5.6 }),

  // --- MEME (15) ---
  enrichCoin({ id: 'DOGE', symbol: 'DOGEUSDT', name: 'Dogecoin', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/doge@2x.png', currentPrice: 0.16, change24h: 5.2 }),
  enrichCoin({ id: 'SHIB', symbol: 'SHIBUSDT', name: 'Shiba Inu', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/shib@2x.png', currentPrice: 0.000028, change24h: 4.1 }),
  enrichCoin({ id: 'PEPE', symbol: 'PEPEUSDT', name: 'Pepe', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/pepe@2x.png', currentPrice: 0.0000078, change24h: 12.4 }),
  enrichCoin({ id: 'WIF', symbol: 'WIFUSDT', name: 'dogwifhat', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/wif@2x.png', currentPrice: 3.2, change24h: 15.5 }),
  enrichCoin({ id: 'FLOKI', symbol: 'FLOKIUSDT', name: 'Floki', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/floki@2x.png', currentPrice: 0.00021, change24h: 8.2 }),
  enrichCoin({ id: 'BONK', symbol: 'BONKUSDT', name: 'Bonk', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/bonk@2x.png', currentPrice: 0.000025, change24h: 6.3 }),
  enrichCoin({ id: 'BOME', symbol: 'BOMEUSDT', name: 'Book of Meme', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/bome@2x.png', currentPrice: 0.012, change24h: -5.4 }),
  enrichCoin({ id: 'MEME', symbol: 'MEMEUSDT', name: 'Memecoin', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/meme@2x.png', currentPrice: 0.035, change24h: 1.2 }),
  enrichCoin({ id: 'DOGS', symbol: 'DOGSUSDT', name: 'Dogs', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/dogs@2x.png', currentPrice: 0.0015, change24h: 22.1 }),
  enrichCoin({ id: 'SATS', symbol: 'SATSUSDT', name: 'SATS', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/sats@2x.png', currentPrice: 0.00000045, change24h: -1.2 }),
  enrichCoin({ id: 'ORDI', symbol: 'ORDIUSDT', name: 'Ordinals', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/ordi@2x.png', currentPrice: 65, change24h: 3.4 }),
  enrichCoin({ id: 'PEOPLE', symbol: 'PEOPLEUSDT', name: 'ConstitutionDAO', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/people@2x.png', currentPrice: 0.045, change24h: 8.7 }),
  enrichCoin({ id: 'TURBO', symbol: 'TURBOUSDT', name: 'Turbo', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/turbo@2x.png', currentPrice: 0.006, change24h: 14.2 }),
  enrichCoin({ id: 'LADYS', symbol: 'LADYSUSDT', name: 'Milady', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/ladys@2x.png', currentPrice: 0.00000018, change24h: 2.1 }),
  enrichCoin({ id: 'COQ', symbol: 'COQUSDT', name: 'Coq Inu', category: 'Meme', logo: 'https://assets.coincap.io/assets/icons/coq@2x.png', currentPrice: 0.000004, change24h: -4.5 }),

  // --- DeFi (16) ---
  enrichCoin({ id: 'UNI', symbol: 'UNIUSDT', name: 'Uniswap', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/uni@2x.png', currentPrice: 11.5, change24h: 2.2 }),
  enrichCoin({ id: 'AAVE', symbol: 'AAVEUSDT', name: 'Aave', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/aave@2x.png', currentPrice: 125, change24h: 3.5 }),
  enrichCoin({ id: 'MKR', symbol: 'MKRUSDT', name: 'Maker', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/mkr@2x.png', currentPrice: 3200, change24h: 1.1 }),
  enrichCoin({ id: 'SNX', symbol: 'SNXUSDT', name: 'Synthetix', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/snx@2x.png', currentPrice: 4.2, change24h: -0.5 }),
  enrichCoin({ id: 'COMP', symbol: 'COMPUSDT', name: 'Compound', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/comp@2x.png', currentPrice: 65, change24h: 0.8 }),
  enrichCoin({ id: 'CRV', symbol: 'CRVUSDT', name: 'Curve DAO', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/crv@2x.png', currentPrice: 0.65, change24h: 1.5 }),
  enrichCoin({ id: '1INCH', symbol: '1INCHUSDT', name: '1inch', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/1inch@2x.png', currentPrice: 0.52, change24h: -1.2 }),
  enrichCoin({ id: 'SUSHI', symbol: 'SUSHIUSDT', name: 'SushiSwap', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/sushi@2x.png', currentPrice: 1.45, change24h: 2.1 }),
  enrichCoin({ id: 'CAKE', symbol: 'CAKEUSDT', name: 'PancakeSwap', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/cake@2x.png', currentPrice: 3.8, change24h: 0.5 }),
  enrichCoin({ id: 'RUNE', symbol: 'RUNEUSDT', name: 'THORChain', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/rune@2x.png', currentPrice: 8.5, change24h: 6.4 }),
  enrichCoin({ id: 'DYDX', symbol: 'DYDXUSDT', name: 'dYdX', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/dydx@2x.png', currentPrice: 3.1, change24h: 4.2 }),
  enrichCoin({ id: 'LDO', symbol: 'LDOUSDT', name: 'Lido DAO', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/ldo@2x.png', currentPrice: 2.8, change24h: -2.3 }),
  enrichCoin({ id: 'FXS', symbol: 'FXSUSDT', name: 'Frax Share', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/fxs@2x.png', currentPrice: 6.5, change24h: 1.8 }),
  enrichCoin({ id: 'GMX', symbol: 'GMXUSDT', name: 'GMX', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/gmx@2x.png', currentPrice: 45, change24h: 3.2 }),
  enrichCoin({ id: 'PENDLE', symbol: 'PENDLEUSDT', name: 'Pendle', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/pendle@2x.png', currentPrice: 4.2, change24h: 10.5 }),
  enrichCoin({ id: 'CVX', symbol: 'CVXUSDT', name: 'Convex', category: 'DeFi', logo: 'https://assets.coincap.io/assets/icons/cvx@2x.png', currentPrice: 2.8, change24h: 1.5 }),

  // --- LAYER 1 (16) ---
  enrichCoin({ id: 'NEAR', symbol: 'NEARUSDT', name: 'NEAR Protocol', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/near@2x.png', currentPrice: 7.8, change24h: 5.1 }),
  enrichCoin({ id: 'ATOM', symbol: 'ATOMUSDT', name: 'Cosmos', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/atom@2x.png', currentPrice: 11.2, change24h: 1.2 }),
  enrichCoin({ id: 'ALGO', symbol: 'ALGOUSDT', name: 'Algorand', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/algo@2x.png', currentPrice: 0.25, change24h: -0.5 }),
  enrichCoin({ id: 'FTM', symbol: 'FTMUSDT', name: 'Fantom', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/ftm@2x.png', currentPrice: 0.92, change24h: 7.3 }),
  enrichCoin({ id: 'HBAR', symbol: 'HBARUSDT', name: 'Hedera', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/hbar@2x.png', currentPrice: 0.11, change24h: 2.4 }),
  enrichCoin({ id: 'APT', symbol: 'APTUSDT', name: 'Aptos', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/apt@2x.png', currentPrice: 14.5, change24h: 4.8 }),
  enrichCoin({ id: 'SUI', symbol: 'SUIUSDT', name: 'Sui', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/sui@2x.png', currentPrice: 1.8, change24h: 6.2 }),
  enrichCoin({ id: 'SEI', symbol: 'SEIUSDT', name: 'Sei', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/sei@2x.png', currentPrice: 0.75, change24h: 9.5 }),
  enrichCoin({ id: 'INJ', symbol: 'INJUSDT', name: 'Injective', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/inj@2x.png', currentPrice: 35, change24h: 3.4 }),
  enrichCoin({ id: 'KAS', symbol: 'KASUSDT', name: 'Kaspa', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/kas@2x.png', currentPrice: 0.14, change24h: 11.2 }),
  enrichCoin({ id: 'EGLD', symbol: 'EGLDUSDT', name: 'MultiversX', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/egld@2x.png', currentPrice: 45, change24h: 2.1 }),
  enrichCoin({ id: 'FLOW', symbol: 'FLOWUSDT', name: 'Flow', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/flow@2x.png', currentPrice: 0.85, change24h: -1.2 }),
  enrichCoin({ id: 'XTZ', symbol: 'XTZUSDT', name: 'Tezos', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/xtz@2x.png', currentPrice: 1.1, change24h: 0.5 }),
  enrichCoin({ id: 'EOS', symbol: 'EOSUSDT', name: 'EOS', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/eos@2x.png', currentPrice: 0.8, change24h: -0.2 }),
  enrichCoin({ id: 'MINA', symbol: 'MINAUSDT', name: 'Mina', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/mina@2x.png', currentPrice: 0.82, change24h: 4.5 }),
  enrichCoin({ id: 'VET', symbol: 'VETUSDT', name: 'VeChain', category: 'Layer1', logo: 'https://assets.coincap.io/assets/icons/vet@2x.png', currentPrice: 0.04, change24h: 1.8 }),

  // --- METAVERSE (16) ---
  enrichCoin({ id: 'MANA', symbol: 'MANAUSDT', name: 'Decentraland', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/mana@2x.png', currentPrice: 0.65, change24h: -1.2 }),
  enrichCoin({ id: 'SAND', symbol: 'SANDUSDT', name: 'The Sandbox', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/sand@2x.png', currentPrice: 0.58, change24h: -0.8 }),
  enrichCoin({ id: 'AXS', symbol: 'AXSUSDT', name: 'Axie Infinity', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/axs@2x.png', currentPrice: 8.5, change24h: 1.5 }),
  enrichCoin({ id: 'GALA', symbol: 'GALAUSDT', name: 'Gala', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/gala@2x.png', currentPrice: 0.055, change24h: 4.2 }),
  enrichCoin({ id: 'APE', symbol: 'APEUSDT', name: 'ApeCoin', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/ape@2x.png', currentPrice: 1.8, change24h: -2.5 }),
  enrichCoin({ id: 'IMX', symbol: 'IMXUSDT', name: 'Immutable', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/imx@2x.png', currentPrice: 2.8, change24h: 3.1 }),
  enrichCoin({ id: 'ENJ', symbol: 'ENJUSDT', name: 'Enjin', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/enj@2x.png', currentPrice: 0.45, change24h: 1.2 }),
  enrichCoin({ id: 'ILV', symbol: 'ILVUSDT', name: 'Illuvium', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/ilv@2x.png', currentPrice: 95, change24h: 5.4 }),
  enrichCoin({ id: 'SUPER', symbol: 'SUPERUSDT', name: 'SuperVerse', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/super@2x.png', currentPrice: 1.2, change24h: 8.5 }),
  enrichCoin({ id: 'HIGH', symbol: 'HIGHUSDT', name: 'Highstreet', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/high@2x.png', currentPrice: 2.5, change24h: -1.5 }),
  enrichCoin({ id: 'PIXEL', symbol: 'PIXELUSDT', name: 'Pixels', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/pixel@2x.png', currentPrice: 0.65, change24h: 3.2 }),
  enrichCoin({ id: 'MAGIC', symbol: 'MAGICUSDT', name: 'Magic', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/magic@2x.png', currentPrice: 0.85, change24h: 2.8 }),
  enrichCoin({ id: 'YGG', symbol: 'YGGUSDT', name: 'Yield Guild Games', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/ygg@2x.png', currentPrice: 0.92, change24h: 4.1 }),
  enrichCoin({ id: 'GMT', symbol: 'GMTUSDT', name: 'STEPN', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/gmt@2x.png', currentPrice: 0.28, change24h: -2.1 }),
  enrichCoin({ id: 'ALICE', symbol: 'ALICEUSDT', name: 'MyNeighborAlice', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/alice@2x.png', currentPrice: 1.4, change24h: 1.8 }),
  enrichCoin({ id: 'TLM', symbol: 'TLMUSDT', name: 'Alien Worlds', category: 'Metaverse', logo: 'https://assets.coincap.io/assets/icons/tlm@2x.png', currentPrice: 0.015, change24h: 0.5 }),
];
