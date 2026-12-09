
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Coin } from '../../types';
import { ArrowUp, ArrowDown, Filter, ChevronDown, ChevronUp, Sparkles, HelpCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { MARKET_TABLE_COLUMNS } from '../../constants/tableConfig';
import CoinTrendSparkline from '../ui/CoinTrendSparkline';

interface Props {
    coins: Coin[];
    onSelectCoin: (coin: Coin) => void;
    onOpenGuide?: (term: string) => void;
}

type SortKey = keyof Coin | 'technicalRating' | 'marketCapValue';
type SortDirection = 'asc' | 'desc';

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

const MarketTable: React.FC<Props> = ({ coins, onSelectCoin, onOpenGuide }) => {
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'marketCap', direction: 'desc' });
    const [filterCategory, setFilterCategory] = useState<string>('All');
    const [rowsPerPage, setRowsPerPage] = useState<number>(10);
    const [currentPage, setCurrentPage] = useState<number>(1);
    
    const [isRecommendedExpanded, setIsRecommendedExpanded] = useState(window.innerWidth > 768);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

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

    const processedCoins = useMemo(() => {
        let data = [...coins];
        if (filterCategory !== 'All') data = data.filter(c => c.category === filterCategory);
        data.sort((a: any, b: any) => {
            let aValue = a[sortConfig.key];
            let bValue = b[sortConfig.key];
            if (sortConfig.key === 'marketCap' || sortConfig.key === 'vol24h') {
                aValue = parseFloat(aValue.toString().replace(/[BMK]/g, ''));
                bValue = parseFloat(bValue.toString().replace(/[BMK]/g, ''));
            }
            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
        return data;
    }, [coins, filterCategory, sortConfig]);

    const recommendedCoins = useMemo(() => {
        return coins
            .filter(c => (c.technicalRating && c.technicalRating.includes('Strong Buy')) || (c.change24h > 0 && c.fundamentalScore > 75))
            .sort((a,b) => (b.fundamentalScore || 0) - (a.fundamentalScore || 0))
            .slice(0, 3);
    }, [coins]);

    const totalPages = Math.ceil(processedCoins.length / rowsPerPage);
    const paginatedCoins = processedCoins.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    const handleSort = (key: string) => {
        let direction: SortDirection = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') direction = 'asc';
        setSortConfig({ key: key as SortKey, direction });
    };

    const formatPrice = (val: number) => {
        if (!val) return '0.00';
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
                        <span>Recommended Opportunities (Fundamental & AI Picks)</span>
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
                                    <div className="text-xs text-gray-400" title="Fundamental Score">
                                        Fund. Score: <span className="text-white font-bold">{coin.fundamentalScore.toFixed(0)}</span>
                                    </div>
                                    <CoinTrendSparkline coin={coin} width={80} height={24} />
                                </div>
                            </div>
                        ))}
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
                        {paginatedCoins.map((coin, index) => {
                            const isUp = coin.change24h >= 0;
                            const p1dColor = coin.prediction1d > coin.currentPrice ? 'text-green-400' : 'text-red-400';
                            const p1wColor = coin.prediction1w > coin.currentPrice ? 'text-green-400' : 'text-red-400';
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
                                    <td className={`p-3 font-mono text-xs ${p1dColor}`}>${formatPrice(coin.prediction1d)}</td>
                                    <td className={`p-3 font-mono text-xs ${p1wColor}`}>${formatPrice(coin.prediction1w)}</td>
                                    
                                    <td className="p-3"><div className={`flex items-center gap-1 font-bold text-xs ${isUp ? 'text-green-400' : 'text-red-400'}`}>{isUp ? <ArrowUp size={12}/> : <ArrowDown size={12}/>}{Math.abs(coin.change24h).toFixed(2)}%</div></td>
                                    <td className="p-3"><CoinTrendSparkline coin={coin} width={100} height={30} /></td>
                                    <td className="p-3"><span className={`px-2 py-1 rounded text-[10px] font-bold border ${coin.technicalRating && coin.technicalRating.includes('Buy') ? 'bg-green-500/10 text-green-400 border-green-500/20' : coin.technicalRating && coin.technicalRating.includes('Sell') ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-gray-700/20 text-gray-400 border-gray-600'}`}>{coin.technicalRating || 'N/A'}</span></td>
                                    <td className="p-3"><div className="flex items-center gap-1 text-xs"><span className={coin.sentiment === 'Bullish' ? 'text-green-400' : coin.sentiment === 'Bearish' ? 'text-red-400' : 'text-gray-400'}>{coin.sentiment}</span></div></td>
                                    <td className="p-3 text-xs text-gray-300">{coin.trend}</td>
                                    <td className="p-3 text-xs text-blue-400">{coin.whaleActivity}</td>
                                    <td className="p-3 text-xs font-mono text-gray-300">{coin.vol24h}</td>
                                    <td className="p-3 text-xs font-mono text-gray-300">{coin.marketCap}</td>
                                    <td className="p-3"><div className="flex items-center gap-2" title="Fund. Score: Project Quality"><div className="w-8 h-1 bg-gray-700 rounded-full overflow-hidden"><div className={`h-full ${coin.fundamentalScore > 80 ? 'bg-green-500' : coin.fundamentalScore > 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{width: `${coin.fundamentalScore || 0}%`}}></div></div><span className="text-xs font-mono">{(coin.fundamentalScore || 0).toFixed(0)}</span></div></td>
                                    <td className="p-3"><span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 bg-purple-500/10 px-1 rounded">{coin.suitability}</span></td>
                                    <td className="p-3 text-[10px] font-mono text-green-500">{formatPrice(coin.nextSupport)}</td>
                                    <td className="p-3 text-[10px] font-mono text-red-500">{formatPrice(coin.nextResistance)}</td>
                                    <td className="p-3 text-xs font-mono text-red-400">{(coin.athDistance || 0).toFixed(1)}%</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="bg-gray-900 border-t border-gray-800 p-2 flex justify-between items-center text-xs text-gray-400">
                 <div>Showing {((currentPage-1)*rowsPerPage)+1} to {Math.min(currentPage*rowsPerPage, processedCoins.length)} of {processedCoins.length} assets</div>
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
