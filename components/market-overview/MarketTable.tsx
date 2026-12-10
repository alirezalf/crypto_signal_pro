
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Candle, Coin, StrategyConfig, StrategyType, StrategyWeights } from '../../types';
import { ArrowUp, ArrowDown, Filter, ChevronDown, ChevronUp, Sparkles, HelpCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { MARKET_TABLE_COLUMNS } from '../../constants/tableConfig';
import CoinTrendSparkline from '../ui/CoinTrendSparkline';
import { calculateMarketOverviewMetrics, MarketOverviewMetrics } from '../../services/marketOverviewMetrics';

interface Props {
    coins: Coin[];
    strategy: StrategyType;
    config: StrategyConfig;
    strategyWeights?: StrategyWeights;
    onSelectCoin: (coin: Coin) => void;
    onOpenGuide?: (term: string) => void;
}

type SortKey = keyof Coin;
type SortDirection = 'asc' | 'desc';

interface StoredMetrics {
    key: string;
    values: MarketOverviewMetrics;
}

const CANDLE_METRIC_KEYS: (keyof MarketOverviewMetrics)[] = [
    'change7d',
    'trend',
    'technicalRating',
    'realizedVolatility30d',
    'nextSupport',
    'nextResistance'
];

const parseCompactNumber = (value: string | undefined): number | undefined => {
    if (!value) return undefined;
    const match = value.trim().replace(/[$,]/g, '').match(/^(-?[\d.]+)\s*([KMBT]?)$/i);
    if (!match) return undefined;
    const amount = Number(match[1]);
    if (!Number.isFinite(amount)) return undefined;
    const multiplier = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[match[2].toUpperCase() as 'K' | 'M' | 'B' | 'T'] ?? 1;
    return amount * multiplier;
};

const getSortValue = (coin: Coin, key: SortKey, metrics?: MarketOverviewMetrics): number | string | undefined => {
    const value = CANDLE_METRIC_KEYS.includes(key as keyof MarketOverviewMetrics)
        ? metrics?.[key as keyof MarketOverviewMetrics]
        : coin[key];
    if (value === undefined || value === null || value === 'N/A') return undefined;
    if (key === 'marketCap' || key === 'vol24h') {
        return parseCompactNumber(typeof value === 'string' ? value : undefined);
    }
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string') return value.toLocaleLowerCase();
    return undefined;
};

// --- SUB-COMPONENTS ---

const CoinIcon = ({ src, alt, symbol }: { src: string, alt: string, symbol: string }) => {
    const [error, setError] = useState(false);

    // Reset error if src changes
    useEffect(() => { setError(false); }, [src]);

    if (error || !src) {
        // Fallback: Colored Circle with Abbreviation
        return (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-[10px] font-bold text-white shrink-0 border border-blue-400/50 shadow-lg">
                {symbol.substring(0, 3)}
            </div>
        );
    }

    return (
        <img 
            src={src} 
            alt={alt} 
            className="w-8 h-8 rounded-full shadow-lg object-cover bg-gray-800" 
            onError={() => setError(true)} 
        />
    );
};

// --- MAIN COMPONENT ---

const MarketTable: React.FC<Props> = ({
    coins,
    strategy,
    config,
    strategyWeights,
    onSelectCoin,
    onOpenGuide
}) => {
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'marketCap', direction: 'desc' });
    const [metricsByCoin, setMetricsByCoin] = useState<Map<string, StoredMetrics>>(() => new Map());
    const [filterCategory, setFilterCategory] = useState<string>('All');
    const [rowsPerPage, setRowsPerPage] = useState<number>(10);
    const [currentPage, setCurrentPage] = useState<number>(1);
    
    const [isRecommendedExpanded, setIsRecommendedExpanded] = useState(
        () => typeof window === 'undefined' || window.innerWidth > 768
    );
    const [isMobile, setIsMobile] = useState(
        () => typeof window !== 'undefined' && window.innerWidth < 768
    );

    const tableContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (!mobile) setIsRecommendedExpanded(true);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const categories = ['All', 'Major', 'Layer1', 'DeFi', 'AI', 'Meme', 'Metaverse'];

    const liveCoins = useMemo(() => coins.filter(coin =>
        coin.priceSource === 'live'
        && Number.isFinite(coin.currentPrice)
        && coin.currentPrice > 0
        && Number.isFinite(coin.change24h)
    ), [coins]);

    const metricKey = useMemo(
        () => JSON.stringify([strategy, config, strategyWeights ?? null]),
        [strategy, config, strategyWeights]
    );
    const coinById = useMemo(() => new Map(coins.map(coin => [coin.id, coin])), [coins]);
    const handleCandlesLoaded = useCallback((coinId: string, candles: Candle[]) => {
        const coin = coinById.get(coinId);
        if (!coin) return;
        const values = calculateMarketOverviewMetrics(
            candles,
            coin.currentPrice,
            coin.id,
            coin.symbol,
            strategy,
            config,
            strategyWeights
        );
        setMetricsByCoin(previous => {
            const existing = previous.get(coinId);
            if (
                existing?.key === metricKey &&
                Object.keys(values).every(key =>
                    existing.values[key as keyof MarketOverviewMetrics] ===
                    values[key as keyof MarketOverviewMetrics]
                ) &&
                Object.keys(existing.values).every(key =>
                    values[key as keyof MarketOverviewMetrics] ===
                    existing.values[key as keyof MarketOverviewMetrics]
                )
            ) return previous;
            const updated = new Map(previous);
            updated.set(coinId, { key: metricKey, values });
            return updated;
        });
    }, [coinById, strategy, config, strategyWeights, metricKey]);

    const processedCoins = useMemo(() => {
        let data = [...liveCoins];
        if (filterCategory !== 'All') data = data.filter(c => c.category === filterCategory);
        data.sort((a, b) => {
            const aMetrics = metricsByCoin.get(a.id);
            const bMetrics = metricsByCoin.get(b.id);
            const aValue = getSortValue(a, sortConfig.key, aMetrics?.key === metricKey ? aMetrics.values : undefined);
            const bValue = getSortValue(b, sortConfig.key, bMetrics?.key === metricKey ? bMetrics.values : undefined);
            if (aValue === undefined) return bValue === undefined ? 0 : 1;
            if (bValue === undefined) return -1;
            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
        return data;
    }, [liveCoins, filterCategory, sortConfig, metricsByCoin, metricKey]);

    const recommendedCoins = useMemo(() => {
        return [...liveCoins]
            .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
            .slice(0, 3);
    }, [liveCoins]);

    const totalPages = Math.max(1, Math.ceil(processedCoins.length / rowsPerPage));
    const paginatedCoins = processedCoins.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    useEffect(() => {
        setCurrentPage(page => Math.min(page, totalPages));
    }, [totalPages]);

    const handleSort = (key: string) => {
        let direction: SortDirection = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') direction = 'asc';
        setSortConfig({ key: key as SortKey, direction });
    };

    const formatPrice = (val?: number) => {
        if (val === undefined || !Number.isFinite(val)) return '—';
        if (val === 0) return '0.00';
        if (val < 0.0001) return val.toFixed(8);
        if (val < 1) return val.toFixed(5);
        return val.toLocaleString();
    };

    const scrollTable = (direction: 'left' | 'right') => {
        if (tableContainerRef.current) {
            const amount = 300;
            tableContainerRef.current.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-950">
            {/* Recommended Section */}
            <div className="bg-gray-900 border-b border-gray-800 p-4 shrink-0 transition-all relative z-30">
                <div 
                    className="flex items-center justify-between cursor-pointer md:cursor-default" 
                    onClick={() => isMobile && setIsRecommendedExpanded(!isRecommendedExpanded)}
                >
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <Sparkles size={16} className="text-yellow-400" />
                        <span>Top 24h Movers (market data, not recommendations)</span>
                    </div>
                    {isMobile && (
                        <div className="text-gray-400">
                            {isRecommendedExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                    )}
                </div>
                
                {isRecommendedExpanded && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 animate-fade-in">
                        {recommendedCoins.map(coin => (
                            <div key={coin.id} onClick={() => onSelectCoin(coin)} className="bg-gray-800 border border-gray-700 rounded-lg p-3 cursor-pointer hover:border-blue-500 transition-all group">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <CoinIcon src={coin.logo} alt={coin.name} symbol={coin.symbol.replace('USDT','')} />
                                        <div>
                                            <div className="font-bold text-white text-sm">{coin.name}</div>
                                            <div className="text-xs text-gray-500">{coin.symbol}</div>
                                        </div>
                                    </div>
                                    <div className={`text-xs font-bold px-2 py-1 rounded ${coin.change24h >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                        {coin.change24h >= 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
                                    </div>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div className="text-xs text-gray-400" title="Provider-reported 24-hour quote volume">
                                        Vol 24h: <span className="text-white font-bold">{coin.vol24h ?? '—'}</span>
                                    </div>
                                    <CoinTrendSparkline coin={coin} width={80} height={24} />
                                </div>
                            </div>
                        ))}
                        {recommendedCoins.length === 0 && (
                            <div className="md:col-span-3 py-3 text-center text-xs text-gray-500" role="status">
                                Live market data is unavailable; sample values are hidden.
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Toolbar - HIGH Z-INDEX */}
            <div className="bg-gray-900 border-b border-gray-800 p-3 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 relative z-50">
                <div className="w-full md:w-auto flex items-center gap-2">
                    <Filter size={14} className="text-gray-500" />
                    {/* Compact width for mobile */}
                    <select 
                        value={filterCategory} 
                        onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
                        onClick={(e) => e.stopPropagation()} // Prevent panel closing
                        className="w-32 md:w-40 bg-[#111827] text-white border border-gray-700 rounded-lg px-3 py-2 text-xs focus:border-blue-500 outline-none"
                        style={{ backgroundColor: '#111827' }}
                    >
                        {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-0.5 border border-gray-700">
                        <button onClick={() => scrollTable('left')} className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Scroll Left">
                            <ChevronLeft size={14}/>
                        </button>
                        <div className="w-px h-3 bg-gray-700"></div>
                        <button onClick={() => scrollTable('right')} className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white" title="Scroll Right">
                            <ChevronRight size={14}/>
                        </button>
                    </div>

                    <span className="text-xs text-gray-500 hidden md:inline">Rows:</span>
                    <div className="relative group">
                        <button className="flex items-center gap-1 bg-gray-800 text-gray-300 text-xs px-3 py-1.5 rounded hover:bg-gray-700">{rowsPerPage} <ChevronDown size={12}/></button>
                        {/* Dropdown with high Z-Index to overlap sticky header */}
                        <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded shadow-xl hidden group-hover:block z-[60]">
                            {[10, 20, 50, 100].map(n => (<button key={n} onClick={() => { setRowsPerPage(n); setCurrentPage(1); }} className="block w-full text-left px-4 py-2 text-xs text-gray-300 hover:bg-gray-700">{n}</button>))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto relative z-0" ref={tableContainerRef}>
                <table className="w-full border-collapse text-left min-w-[1400px]">
                    <thead className="bg-gray-900 sticky top-0 z-40 shadow-md">
                        <tr>
                            {MARKET_TABLE_COLUMNS.map((col: any, idx: number) => (
                                <th 
                                    key={idx} 
                                    onClick={() => col.sortable && handleSort(col.key)} 
                                    className={`p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-800 ${col.width} 
                                    ${col.sortable ? 'cursor-pointer hover:text-white' : ''} 
                                    ${col.sticky ? 'sticky left-0 z-50 bg-gray-900 shadow-[2px_0_5px_rgba(0,0,0,0.3)]' : ''}`}
                                >
                                    <div className="flex items-center gap-1">
                                        {col.header}
                                        {col.helpTerm && (
                                            <HelpCircle 
                                                size={12} 
                                                className="text-gray-600 hover:text-blue-400 cursor-help" 
                                                onClick={(e) => { e.stopPropagation(); onOpenGuide && onOpenGuide(col.helpTerm); }} 
                                            />
                                        )}
                                        {col.sortable && sortConfig.key === col.key && (sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-blue-500"/> : <ChevronDown size={12} className="text-blue-500"/>)}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/50">
                        {paginatedCoins.length === 0 && (
                            <tr>
                                <td colSpan={MARKET_TABLE_COLUMNS.length} className="p-8 text-center text-sm text-gray-500" role="status">
                                    Live market data is unavailable; sample values are hidden.
                                </td>
                            </tr>
                        )}
                        {paginatedCoins.map((coin, index) => {
                            const storedMetrics = metricsByCoin.get(coin.id);
                            const metrics = storedMetrics?.key === metricKey ? storedMetrics.values : undefined;
                            const isUp = coin.change24h >= 0;
                            const prediction1d = metrics?.prediction1d;
                            const prediction1w = metrics?.prediction1w;
                            const p1dColor = prediction1d === undefined
                                ? 'text-gray-500'
                                : prediction1d > coin.currentPrice ? 'text-green-400' : 'text-red-400';
                            const p1wColor = prediction1w === undefined
                                ? 'text-gray-500'
                                : prediction1w > coin.currentPrice ? 'text-green-400' : 'text-red-400';
                            const athDistance = coin.athDistance;
                            const hasAthDistance = typeof athDistance === 'number' && Number.isFinite(athDistance);
                            const unknownTitle = 'Unavailable until validated, completed daily candles are loaded.';
                            const forecastTitle = prediction1d === undefined
                                ? unknownTitle
                                : 'Local model estimate from the latest completed daily close; not a guaranteed price.';
                            const marketCapToFdv = coin.marketCapToFdv;
                            const tradeCount = coin.tradeCount24h;
                            return (
                                <tr key={coin.id} onClick={() => onSelectCoin(coin)} className="hover:bg-gray-800 cursor-pointer transition-colors group animate-fade-in" style={{ animationDelay: `${index * 20}ms` }}>
                                    {/* Sticky First Column - Solid Background to prevent overlap */}
                                    <td className="p-3 sticky left-0 z-30 bg-gray-950 group-hover:bg-gray-800 shadow-[2px_0_5px_rgba(0,0,0,0.3)] transition-colors">
                                        <div className="flex items-center gap-3">
                                            <span className="text-gray-500 font-mono w-4 text-[10px]">{processedCoins.indexOf(coin) + 1}</span>
                                            {/* Robust Icon Component */}
                                            <CoinIcon src={coin.logo} alt={coin.name} symbol={coin.symbol.replace('USDT','')} />
                                            <div className="flex flex-col">
                                                <span className="font-bold text-white text-sm group-hover:text-blue-400">{coin.name}</span>
                                                <span className="text-xs text-gray-400 font-mono">{coin.symbol}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-3 font-mono text-sm text-gray-200">${formatPrice(coin.currentPrice)}</td>
                                    {/* Predictions Columns */}
                                    <td className={`p-3 font-mono text-xs ${p1dColor}`} title={forecastTitle}>{prediction1d === undefined ? '—' : `$${formatPrice(prediction1d)}`}</td>
                                    <td className={`p-3 font-mono text-xs ${p1wColor}`} title={prediction1w === undefined
                                        ? unknownTitle
                                        : 'Local model estimate for seven days after the latest completed daily close; not a guaranteed price.'}>
                                        {prediction1w === undefined ? '—' : `$${formatPrice(prediction1w)}`}
                                    </td>
                                    
                                    <td className="p-3"><div className={`flex items-center gap-1 font-bold text-xs ${isUp ? 'text-green-400' : 'text-red-400'}`}>{isUp ? <ArrowUp size={12}/> : <ArrowDown size={12}/>}{Math.abs(coin.change24h).toFixed(2)}%</div></td>
                                    <td className="p-3"><CoinTrendSparkline coin={coin} width={100} height={30} candleLimit={220} onCandlesLoaded={handleCandlesLoaded} /></td>
                                    <td className="p-3" title={unknownTitle}><span className="px-2 py-1 rounded text-[10px] font-bold border bg-gray-700/20 text-gray-400 border-gray-600">{metrics?.technicalRating ?? '—'}</span></td>
                                    <td className="p-3 text-xs text-gray-400" title="Close-to-close change over seven completed daily intervals">{metrics?.change7d === undefined ? '—' : `${metrics.change7d.toFixed(2)}%`}</td>
                                    <td className="p-3 text-xs text-gray-400" title={unknownTitle}>{metrics?.trend ?? '—'}</td>
                                    <td className="p-3 text-xs text-gray-400" title={`Exchange-reported 24-hour trade count${coin.marketDataProvider ? ` from ${coin.marketDataProvider}` : ''}; unavailable from providers that do not report it`}>{tradeCount === undefined ? '—' : Math.floor(tradeCount).toLocaleString()}</td>
                                    <td className="p-3 text-xs font-mono text-gray-300" title={coin.marketDataProvider ? `24-hour quote volume from ${coin.marketDataProvider}` : '24-hour quote volume from the configured market data provider'}>{coin.vol24h ?? '—'}</td>
                                    <td className="p-3 text-xs font-mono text-gray-300" title={coin.marketCapProvider ? `Market capitalization from ${coin.marketCapProvider}` : 'Market capitalization unavailable from the configured provider'}>{coin.marketCap ?? '—'}</td>
                                    <td className="p-3 text-xs font-mono text-gray-400" title={`Market capitalization divided by fully diluted valuation${coin.marketCapProvider ? `; source: ${coin.marketCapProvider}` : ''}`}>{marketCapToFdv === undefined ? '—' : `${marketCapToFdv.toFixed(1)}%`}</td>
                                    <td className="p-3 text-xs text-gray-400" title="Annualized sample standard deviation of the last 30 daily log returns">{metrics?.realizedVolatility30d === undefined ? '—' : `${metrics.realizedVolatility30d.toFixed(1)}%`}</td>
                                    <td className="p-3 text-[10px] font-mono text-gray-400" title="Nearest classic daily pivot below current price, calculated from the previous completed candle">{formatPrice(metrics?.nextSupport)}</td>
                                    <td className="p-3 text-[10px] font-mono text-gray-400" title="Nearest classic daily pivot above current price, calculated from the previous completed candle">{formatPrice(metrics?.nextResistance)}</td>
                                    <td className="p-3 text-xs font-mono text-gray-400" title={coin.athProvider ? `All-time high source: ${coin.athProvider}` : 'All-time high unavailable from the data source'}>{hasAthDistance ? `${athDistance.toFixed(1)}%` : '—'}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="bg-gray-900 border-t border-gray-800 p-2 flex justify-between items-center text-xs text-gray-400">
                 <div>Showing {processedCoins.length === 0 ? 0 : ((currentPage-1)*rowsPerPage)+1} to {Math.min(currentPage*rowsPerPage, processedCoins.length)} of {processedCoins.length} assets</div>
                 <div className="flex gap-1">
                     <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1} className="px-3 py-1 bg-gray-800 rounded hover:bg-gray-700 disabled:opacity-50">Previous</button>
                     <span className="px-3 py-1">{currentPage} / {totalPages}</span>
                     <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages} className="px-3 py-1 bg-gray-800 rounded hover:bg-gray-700 disabled:opacity-50">Next</button>
                 </div>
            </div>
        </div>
    );
};

export default MarketTable;
