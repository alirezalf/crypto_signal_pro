
import React, { useState, useEffect } from 'react';
import { Coin } from '../../types';
import CoinTrendSparkline from '../ui/CoinTrendSparkline';
import { Star } from 'lucide-react';

interface Props {
    coin: Coin;
    onSelectCoin: (coin: Coin) => void;
    isFavorite: boolean;
    onToggleFavorite: (e: React.MouseEvent, id: string) => void;
}

// Robust Icon Component
const CoinIcon = ({ src, alt, symbol }: { src: string, alt: string, symbol: string }) => {
    const [error, setError] = useState(false);

    // Reset error state if src prop changes
    useEffect(() => { setError(false); }, [src]);

    if (error || !src) {
        // Fallback: Blue Gradient Circle with Symbol Text
        return (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-[10px] font-bold text-white shrink-0 border border-blue-400/50 shadow-lg select-none">
                {symbol.substring(0, 3)}
            </div>
        );
    }

    return (
        <img 
            src={src} 
            alt={alt} 
            className="w-8 h-8 rounded-full shrink-0 object-cover bg-gray-800" 
            onError={() => setError(true)} 
        />
    );
};

const CoinListItem: React.FC<Props> = ({ coin, onSelectCoin, isFavorite, onToggleFavorite }) => {
    const hasLivePrice = coin.priceSource === 'live' &&
        Number.isFinite(coin.currentPrice) &&
        coin.currentPrice > 0;
    const isFresh = hasLivePrice &&
        Number.isFinite(coin.priceUpdatedAt) &&
        Date.now() - (coin.priceUpdatedAt ?? 0) <= 120_000;

    return (
        <div 
            onClick={() => onSelectCoin(coin)}
            className="flex items-center justify-between px-3 py-3 border-b border-gray-800 hover:bg-gray-800 cursor-pointer transition-colors group relative"
        >
            {/* Left Side: Logo & Name */}
            <div className="flex items-center gap-3 min-w-0">
                <div className="relative">
                    <CoinIcon src={coin.logo} alt={coin.name} symbol={coin.symbol.replace('USDT', '')} />
                    
                    {/* Status Indicator */}
                    <div
                        className="absolute -bottom-0.5 -right-0.5 bg-gray-900 rounded-full p-[2px]"
                        title={isFresh
                            ? `قیمت زنده و به‌روز از ${coin.marketDataProvider ?? 'منبع عمومی'} دریافت شده`
                            : hasLivePrice
                                ? 'قیمت زنده موجود است؛ آخرین به‌روزرسانی قدیمی است'
                                : 'قیمت زنده در دسترس نیست'}
                        aria-label={isFresh ? 'قیمت زنده و به‌روز' : 'قیمت زنده به‌روز نیست'}
                    >
                        <div className={`w-2 h-2 rounded-full border border-gray-900 ${
                            isFresh ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.6)]' : 'bg-gray-500'
                        }`}></div>
                    </div>
                </div>
                
                <div className="flex flex-col min-w-0">
                    <div className="font-bold text-gray-200 text-xs flex items-center gap-1 truncate">
                        {coin.symbol}
                    </div>
                    <div className="text-[9px] text-gray-500 truncate">{coin.category}</div>
                </div>
            </div>

            {/* Middle: Favorite Star (Visible on Hover or if Active) */}
            <div className="flex-1 flex justify-center">
                <button 
                    onClick={(e) => onToggleFavorite(e, coin.id)}
                    className={`p-1.5 rounded-full transition-all hover:bg-gray-700 ${
                        isFavorite 
                        ? 'text-yellow-500 opacity-100' 
                        : 'text-gray-500 opacity-0 group-hover:opacity-100'
                    }`}
                >
                    <Star size={14} fill={isFavorite ? "currentColor" : "none"} />
                </button>
            </div>

            {/* Right Side: Price & Sparkline */}
            <div className="flex items-center gap-3 shrink-0 text-right">
                <div className="flex flex-col items-end">
                    <div className="text-xs font-mono text-gray-200">${coin.currentPrice < 1 ? coin.currentPrice : coin.currentPrice.toLocaleString()}</div>
                    <CoinTrendSparkline coin={coin} width={48} height={16} className="opacity-70" />
                </div>
            </div>
        </div>
    );
};

export default CoinListItem;
